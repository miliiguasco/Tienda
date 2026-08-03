from django.contrib.auth import get_user_model
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from ..models import Order, OrderItem, Owner, Product, Store

User = get_user_model()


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


class StoreSerializer(serializers.ModelSerializer):
    owner_email = serializers.EmailField(source='owner.user.email', read_only=True)
    logo_url = serializers.SerializerMethodField()
    banner_url = serializers.SerializerMethodField()

    class Meta:
        model = Store
        fields = [
            'id',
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
        ]
        read_only_fields = ['logo_url', 'banner_url', 'owner_email', 'slug']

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


class ProductSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = [
            'id',
            'store',
            'name',
            'description',
            'price',
            'stock',
            'image',
            'image_url',
        ]
        read_only_fields = ['store', 'image_url']

    def get_image_url(self, obj):
        if not obj.image:
            return None
        request = self.context.get('request')
        if request:
            return request.build_absolute_uri(obj.image.url)
        return obj.image.url


class OrderItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True, default='—')

    class Meta:
        model = OrderItem
        fields = ['id', 'product', 'product_name', 'quantity', 'price']


class OwnerOrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    customer_email = serializers.EmailField(source='customer.user.email', read_only=True)
    customer_name = serializers.CharField(source='customer.user.username', read_only=True)

    class Meta:
        model = Order
        fields = [
            'id',
            'customer_email',
            'customer_name',
            'total',
            'status',
            'created_at',
            'items',
        ]
        read_only_fields = ['total', 'created_at', 'items', 'customer_email', 'customer_name']


class OwnerOrderStatusSerializer(serializers.ModelSerializer):
    class Meta:
        model = Order
        fields = ['status']
