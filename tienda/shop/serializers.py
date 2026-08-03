from django.contrib.auth import get_user_model
from django.utils.text import slugify
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from .models import Category, Customer, Order, OrderItem, Owner, Product, ProductImage, ProductSize, Store
from .mercadopago import store_has_mercado_pago, store_uses_legacy_test_credentials
from .size_constants import SIZE_TYPE_CHOICES, SIZE_TYPE_LABELS

User = get_user_model()


class CustomerTokenObtainPairSerializer(TokenObtainPairSerializer):
    email = serializers.EmailField(write_only=True)

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields.pop(self.username_field, None)

    def validate(self, attrs):
        email = attrs.get('email', '').strip().lower()
        password = attrs.get('password')

        user = User.objects.filter(email__iexact=email).first()
        if not user:
            user = User.objects.filter(username__iexact=email).first()
        if not user or not user.check_password(password):
            raise serializers.ValidationError({'detail': 'Email o contraseña incorrectos.'})

        if not Customer.objects.filter(user=user).exists():
            raise serializers.ValidationError({'detail': 'Esta cuenta no es de comprador. Registrate como cliente.'})

        refresh = self.get_token(user)
        return {
            'refresh': str(refresh),
            'access': str(refresh.access_token),
        }

    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        customer = user.customer_profile
        token['user_id'] = user.id
        token['customer_id'] = customer.id
        token['role'] = 'customer'
        return token


class CustomerRegisterSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, min_length=8)
    name = serializers.CharField(max_length=150)
    phone = serializers.CharField(required=False, allow_blank=True, default='')
    address = serializers.CharField(required=False, allow_blank=True, default='')

    def validate_email(self, value):
        email = value.strip().lower()
        if User.objects.filter(email__iexact=email).exists():
            raise serializers.ValidationError('Ya existe una cuenta con ese email.')
        if User.objects.filter(username__iexact=email).exists():
            raise serializers.ValidationError('Ya existe una cuenta con ese email.')
        return email

    def create(self, validated_data):
        email = validated_data['email']
        user = User.objects.create_user(
            username=email,
            email=email,
            password=validated_data['password'],
            first_name=validated_data['name'][:150],
        )
        return Customer.objects.create(
            user=user,
            phone=validated_data.get('phone', ''),
            address=validated_data.get('address', ''),
        )


class CustomerProfileSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(source='user.email', read_only=True)
    name = serializers.CharField(source='user.first_name', max_length=150)

    class Meta:
        model = Customer
        fields = ['id', 'email', 'name', 'phone', 'address', 'city']
        read_only_fields = ['id', 'email']

    def update(self, instance, validated_data):
        user_data = validated_data.pop('user', {})
        name = user_data.get('first_name')
        if name is not None:
            instance.user.first_name = name[:150]
            instance.user.save(update_fields=['first_name'])
        return super().update(instance, validated_data)


class OwnerPasswordResetRequestSerializer(serializers.Serializer):
    email = serializers.EmailField()


class PasswordResetConfirmSerializer(serializers.Serializer):
    uid = serializers.CharField()
    token = serializers.CharField()
    password = serializers.CharField(write_only=True, min_length=8)


class CustomerPasswordResetRequestSerializer(serializers.Serializer):
    email = serializers.EmailField()
    store_base_path = serializers.CharField(max_length=255)

    def validate_store_base_path(self, value):
        text = value.strip()
        if not text.startswith('/'):
            raise serializers.ValidationError('Ruta de tienda inválida.')
        return text


class CustomerPasswordResetConfirmSerializer(PasswordResetConfirmSerializer):
    pass


class OwnerTokenObtainPairSerializer(TokenObtainPairSerializer):
    email = serializers.EmailField(write_only=True)

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields.pop(self.username_field, None)

    def validate(self, attrs):
        email = attrs.get('email', '').strip().lower()
        password = attrs.get('password')

        user = User.objects.filter(email__iexact=email).first()
        if not user:
            user = User.objects.filter(username__iexact=email).first()
        if not user or not user.check_password(password):
            raise serializers.ValidationError({'detail': 'Email o contraseña incorrectos.'})

        if not Owner.objects.filter(user=user).exists():
            raise serializers.ValidationError({'detail': 'Este usuario no es dueño de tienda.'})

        refresh = self.get_token(user)
        return {
            'refresh': str(refresh),
            'access': str(refresh.access_token),
        }

    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        store = Store.objects.filter(owner__user=user).first()
        token['user_id'] = user.id
        token['shop_id'] = store.id if store else None
        return token


class PublicStoreSerializer(serializers.ModelSerializer):
    logo_url = serializers.SerializerMethodField()
    banner_url = serializers.SerializerMethodField()
    mercado_pago_enabled = serializers.SerializerMethodField()
    mercado_pago_test_mode = serializers.SerializerMethodField()

    class Meta:
        model = Store
        fields = [
            'id',
            'slug',
            'name',
            'description',
            'logo_url',
            'banner_url',
            'contact_email',
            'phone',
            'address',
            'mercado_pago_enabled',
            'mercado_pago_test_mode',
        ]

    def get_mercado_pago_enabled(self, obj):
        return store_has_mercado_pago(obj)

    def get_mercado_pago_test_mode(self, obj):
        return store_uses_legacy_test_credentials(obj)

    def get_logo_url(self, obj):
        if not obj.logo:
            return None
        request = self.context.get('request')
        if request:
            return request.build_absolute_uri(obj.logo.url)
        return obj.logo.url

    def get_banner_url(self, obj):
        if not obj.banner:
            return None
        request = self.context.get('request')
        if request:
            return request.build_absolute_uri(obj.banner.url)
        return obj.banner.url


class StoreSerializer(serializers.ModelSerializer):
    owner_email = serializers.EmailField(source='owner.user.email', read_only=True)
    logo_url = serializers.SerializerMethodField()
    banner_url = serializers.SerializerMethodField()
    mercado_pago_enabled = serializers.SerializerMethodField()
    mercado_pago_test_mode = serializers.SerializerMethodField()
    mercado_pago_access_token = serializers.CharField(
        write_only=True,
        required=False,
        allow_blank=True,
        trim_whitespace=True,
    )

    class Meta:
        model = Store
        fields = [
            'id',
            'slug',
            'name',
            'owner_email',
            'logo',
            'logo_url',
            'banner',
            'banner_url',
            'description',
            'contact_email',
            'phone',
            'address',
            'mercado_pago_enabled',
            'mercado_pago_test_mode',
            'mercado_pago_access_token',
        ]
        read_only_fields = ['slug', 'logo_url', 'banner_url', 'owner_email', 'mercado_pago_enabled', 'mercado_pago_test_mode']

    def get_mercado_pago_enabled(self, obj):
        return store_has_mercado_pago(obj)

    def get_mercado_pago_test_mode(self, obj):
        return store_uses_legacy_test_credentials(obj)

    def validate_mercado_pago_access_token(self, value):
        token = (value or '').strip()
        if not token:
            return ''
        if not (token.startswith('TEST-') or token.startswith('APP_USR-')):
            raise serializers.ValidationError('El token debe comenzar con TEST- o APP_USR-.')
        if len(token) < 30:
            raise serializers.ValidationError('El token parece incompleto. Copiá el Access Token completo desde Mercado Pago Developers.')
        return token

    def get_logo_url(self, obj):
        if not obj.logo:
            return None
        request = self.context.get('request')
        if request:
            return request.build_absolute_uri(obj.logo.url)
        return obj.logo.url

    def get_banner_url(self, obj):
        if not obj.banner:
            return None
        request = self.context.get('request')
        if request:
            return request.build_absolute_uri(obj.banner.url)
        return obj.banner.url

    def update(self, instance, validated_data):
        if 'mercado_pago_access_token' in validated_data:
            token = (validated_data.pop('mercado_pago_access_token') or '').strip()
            instance.mercado_pago_access_token = token
        return super().update(instance, validated_data)


class CategorySerializer(serializers.ModelSerializer):
    products_count = serializers.SerializerMethodField()

    class Meta:
        model = Category
        fields = ['id', 'name', 'slug', 'products_count']
        read_only_fields = ['id', 'slug', 'products_count']

    def get_products_count(self, obj):
        if hasattr(obj, 'products_count'):
            return obj.products_count
        return obj.products.count()

    def create(self, validated_data):
        store = self.context['store']
        name = validated_data['name'].strip()
        base = slugify(name) or 'categoria'
        slug = base
        counter = 1
        while Category.objects.filter(store=store, slug=slug).exists():
            slug = f'{base}-{counter}'
            counter += 1
        return Category.objects.create(store=store, name=name, slug=slug)


class ProductSizeSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductSize
        fields = ['id', 'label', 'stock', 'position']
        read_only_fields = ['id', 'position']


class ProductSizeWriteSerializer(serializers.Serializer):
    label = serializers.CharField(max_length=20)
    stock = serializers.IntegerField(min_value=0)


class ProductSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()
    image_urls = serializers.SerializerMethodField()
    images = serializers.SerializerMethodField()
    category_id = serializers.PrimaryKeyRelatedField(
        source='category',
        queryset=Category.objects.all(),
        allow_null=False,
        required=True,
    )
    category_name = serializers.CharField(source='category.name', read_only=True, default=None)
    category_slug = serializers.CharField(source='category.slug', read_only=True, default=None)
    size_type_label = serializers.SerializerMethodField()
    sizes = ProductSizeSerializer(many=True, read_only=True)
    stock = serializers.IntegerField(read_only=True)

    class Meta:
        model = Product
        fields = [
            'id',
            'store',
            'category_id',
            'category_name',
            'category_slug',
            'name',
            'description',
            'price',
            'size_type',
            'size_type_label',
            'stock',
            'sizes',
            'image',
            'image_url',
            'image_urls',
            'images',
        ]
        read_only_fields = [
            'store',
            'image',
            'image_url',
            'image_urls',
            'images',
            'stock',
            'sizes',
            'category_name',
            'category_slug',
            'size_type_label',
        ]

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        store = self.context.get('store')
        if store is not None:
            self.fields['category_id'].queryset = Category.objects.filter(store=store)

    def get_size_type_label(self, obj):
        return SIZE_TYPE_LABELS.get(obj.size_type, obj.size_type)

    def validate_size_type(self, value):
        valid = {choice[0] for choice in SIZE_TYPE_CHOICES}
        if value not in valid:
            raise serializers.ValidationError('Tipo de talle inválido.')
        return value

    def validate_category(self, category):
        if category is None:
            raise serializers.ValidationError('La categoría es obligatoria.')
        store = self.context.get('store')
        if store and category.store_id != store.id:
            raise serializers.ValidationError('La categoría no pertenece a tu tienda.')
        return category

    def _parse_sizes_from_initial(self):
        raw = self.initial_data.get('sizes')
        if raw is None or raw == '':
            return None
        from .product_sizes import parse_sizes_payload

        parsed = parse_sizes_payload(raw)
        if parsed is None:
            return None
        write_serializer = ProductSizeWriteSerializer(data=parsed, many=True)
        write_serializer.is_valid(raise_exception=True)
        return write_serializer.validated_data

    def create(self, validated_data):
        from .product_sizes import apply_product_sizes, default_sizes_for_type

        sizes_data = self._parse_sizes_from_initial()
        product = Product.objects.create(**validated_data)
        if sizes_data is not None:
            apply_product_sizes(product, sizes_data)
        else:
            apply_product_sizes(product, default_sizes_for_type(product.size_type))
        return product

    def update(self, instance, validated_data):
        from .product_sizes import apply_product_sizes, default_sizes_for_type

        sizes_data = self._parse_sizes_from_initial()
        old_size_type = instance.size_type
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        if sizes_data is not None:
            apply_product_sizes(instance, sizes_data)
        elif old_size_type != instance.size_type:
            apply_product_sizes(instance, default_sizes_for_type(instance.size_type))
        return instance

    def _gallery(self, obj):
        if hasattr(obj, '_prefetched_objects_cache') and 'images' in obj._prefetched_objects_cache:
            return obj.images.all()
        return obj.images.order_by('position', 'id')

    def get_images(self, obj):
        from .product_images import build_image_absolute_url

        request = self.context.get('request')
        result = []
        for item in self._gallery(obj):
            url = build_image_absolute_url(request, item.image)
            if url:
                result.append({'id': item.id, 'url': url, 'position': item.position})
        return result

    def get_image_urls(self, obj):
        return [img['url'] for img in self.get_images(obj)]

    def get_image_url(self, obj):
        urls = self.get_image_urls(obj)
        if urls:
            return urls[0]
        from .product_images import build_image_absolute_url

        request = self.context.get('request')
        return build_image_absolute_url(request, obj.image)


class PublicCheckoutItemSerializer(serializers.Serializer):
    product_id = serializers.IntegerField(min_value=1)
    quantity = serializers.IntegerField(min_value=1)
    size_label = serializers.CharField(max_length=20, required=False, allow_blank=True, default='')


class PublicCheckoutSerializer(serializers.Serializer):
    slug = serializers.SlugField(required=False, allow_blank=True)
    store_id = serializers.IntegerField(required=False, min_value=1)
    items = PublicCheckoutItemSerializer(many=True)
    customer_name = serializers.CharField(max_length=150, required=False, allow_blank=True)
    customer_email = serializers.EmailField(required=False, allow_blank=True)
    phone = serializers.CharField(required=False, allow_blank=True, default='')
    address = serializers.CharField(required=False, allow_blank=True, default='')

    def validate(self, attrs):
        slug = (attrs.get('slug') or '').strip()
        store_id = attrs.get('store_id')
        if not slug and not store_id:
            raise serializers.ValidationError({'detail': 'Indicá slug o store_id de la tienda.'})
        items = attrs.get('items') or []
        if not items:
            raise serializers.ValidationError({'items': 'El carrito está vacío.'})

        request = self.context.get('request')
        has_customer = (
            request
            and request.user.is_authenticated
            and hasattr(request.user, 'customer_profile')
        )
        if not has_customer:
            if not (attrs.get('customer_name') or '').strip():
                raise serializers.ValidationError({'customer_name': 'El nombre es obligatorio.'})
            if not (attrs.get('customer_email') or '').strip():
                raise serializers.ValidationError({'customer_email': 'El email es obligatorio.'})
        return attrs


class OrderItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True, default='—')

    class Meta:
        model = OrderItem
        fields = ['id', 'product', 'product_name', 'size_label', 'quantity', 'price']


class OwnerOrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    customer_email = serializers.EmailField(source='customer.user.email', read_only=True)
    customer_name = serializers.CharField(source='customer.user.first_name', read_only=True)
    payment_method_label = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = [
            'id',
            'customer_email',
            'customer_name',
            'total',
            'status',
            'payment_method',
            'payment_method_label',
            'created_at',
            'items',
        ]
        read_only_fields = [
            'total',
            'created_at',
            'items',
            'customer_email',
            'customer_name',
            'payment_method',
            'payment_method_label',
        ]

    def get_payment_method_label(self, obj):
        return dict(Order.PAYMENT_METHOD_CHOICES).get(obj.payment_method, obj.payment_method)


class OwnerOrderStatusSerializer(serializers.ModelSerializer):
    class Meta:
        model = Order
        fields = ['status']


class PlatformAdminTokenObtainPairSerializer(TokenObtainPairSerializer):
    """Login para super admin (usuario Django con is_staff)."""

    email = serializers.EmailField(write_only=True)

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields.pop(self.username_field, None)

    def validate(self, attrs):
        email = attrs.get('email', '').strip().lower()
        password = attrs.get('password')

        user = User.objects.filter(email__iexact=email).first()
        if not user:
            user = User.objects.filter(username__iexact=email).first()
        if not user or not user.check_password(password):
            raise serializers.ValidationError({'detail': 'Email o contraseña incorrectos.'})
        if not user.is_staff:
            raise serializers.ValidationError({'detail': 'No tenés permisos de administrador de plataforma.'})

        refresh = self.get_token(user)
        return {
            'refresh': str(refresh),
            'access': str(refresh.access_token),
        }


class PlatformCreateStoreSerializer(serializers.Serializer):
    owner_email = serializers.EmailField()
    owner_password = serializers.CharField(write_only=True, min_length=8)
    owner_phone = serializers.CharField(required=False, allow_blank=True, default='')

    name = serializers.CharField(max_length=100)
    slug = serializers.SlugField(required=False, allow_blank=True)
    description = serializers.CharField(required=False, allow_blank=True, default='')
    contact_email = serializers.EmailField(required=False, allow_blank=True, default='')
    phone = serializers.CharField(required=False, allow_blank=True, default='')
    address = serializers.CharField(required=False, allow_blank=True, default='')

    def validate_contact_email(self, value):
        if value is None:
            return ''
        text = str(value).strip()
        if not text:
            return ''
        return text.lower()

    def validate_owner_email(self, value):
        email = value.strip().lower()
        if User.objects.filter(email__iexact=email).exists():
            raise serializers.ValidationError(
                'Ya existe un dueño con ese email. Usá otro email para el dueño '
            )
        if User.objects.filter(username__iexact=email).exists():
            raise serializers.ValidationError(
                'Ya existe un dueño con ese email. Usá otro email para el dueño '
            )
        return email

    def validate_slug(self, value):
        if not value:
            return ''
        slug = value.strip().lower()
        if Store.objects.filter(slug=slug).exists():
            raise serializers.ValidationError('Ese slug ya está en uso.')
        return slug

    def create(self, validated_data):
        from .utils import ensure_unique_store_slug

        email = validated_data['owner_email']
        password = validated_data['owner_password']
        owner_phone = validated_data.get('owner_phone', '')

        user = User.objects.create_user(username=email, email=email, password=password)
        owner = Owner.objects.create(user=user, phone=owner_phone)

        slug = ensure_unique_store_slug(validated_data['name'], validated_data.get('slug') or None)
        store = Store.objects.create(
            owner=owner,
            name=validated_data['name'],
            slug=slug,
            description=validated_data.get('description', ''),
            contact_email=validated_data.get('contact_email', '') or email,
            phone=validated_data.get('phone', ''),
            address=validated_data.get('address', ''),
        )
        return store

