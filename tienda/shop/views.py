from django.db import transaction
from django.db.models import Count, Q
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework_simplejwt.views import TokenObtainPairView

from .mixins import OwnerStoreMixin
from .checkout_service import (
    create_store_order,
    merge_checkout_items,
    resolve_checkout_customer,
    resolve_store_from_checkout_data,
    validate_line_items,
)
from .mercadopago import (
    MercadoPagoError,
    build_checkout_urls,
    build_notification_url,
    create_checkout_preference,
    get_store_mercado_pago_token,
    store_has_mercado_pago,
)
from .mercadopago_webhook import process_mercadopago_notification
from .models import Category, Order, OrderItem, Product, ProductImage, Store
from .pagination import AdminPagination, PublicProductPagination
from .permissions import IsStoreOwner
from .product_images import attach_product_images, sync_product_primary_image
from .serializers import (
    CategorySerializer,
    OwnerOrderSerializer,
    OwnerOrderStatusSerializer,
    OwnerTokenObtainPairSerializer,
    ProductSerializer,
    PublicCheckoutSerializer,
    PublicStoreSerializer,
    StoreSerializer,
)


class OwnerLoginView(TokenObtainPairView):
    permission_classes = [AllowAny]
    serializer_class = OwnerTokenObtainPairSerializer


class OwnerDashboardView(OwnerStoreMixin, APIView):
    permission_classes = [IsAuthenticated, IsStoreOwner]

    def get(self, request):
        store = self.get_store(request.user)
        if not store:
            return Response({'detail': 'No tenés una tienda asignada.'}, status=status.HTTP_404_NOT_FOUND)

        products = Product.objects.filter(store=store)
        orders = Order.objects.filter(items__product__store=store).distinct()

        return Response({
            'store': StoreSerializer(store).data,
            'stats': {
                'products_count': products.count(),
                'orders_count': orders.count(),
                'pending_orders': orders.filter(status='pending').count(),
                'low_stock_count': products.filter(stock__lte=5).count(),
            },
        })


class OwnerStoreView(OwnerStoreMixin, APIView):
    permission_classes = [IsAuthenticated, IsStoreOwner]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get(self, request):
        store = self.get_store(request.user)
        if not store:
            return Response({'detail': 'No tenés una tienda asignada.'}, status=status.HTTP_404_NOT_FOUND)
        return Response(StoreSerializer(store).data)

    def patch(self, request):
        store = self.get_store(request.user)
        if not store:
            return Response({'detail': 'No tenés una tienda asignada.'}, status=status.HTTP_404_NOT_FOUND)
        serializer = StoreSerializer(store, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class OwnerCategoryListCreateView(OwnerStoreMixin, APIView):
    permission_classes = [IsAuthenticated, IsStoreOwner]

    def get(self, request):
        store = self.get_store(request.user)
        categories = (
            Category.objects.filter(store=store)
            .annotate(products_count=Count('products'))
            .order_by('name')
        )
        paginator = AdminPagination()
        page = paginator.paginate_queryset(categories, request)
        serializer = CategorySerializer(page, many=True)
        return paginator.get_paginated_response(serializer.data)

    def post(self, request):
        store = self.get_store(request.user)
        serializer = CategorySerializer(data=request.data, context={'store': store})
        if serializer.is_valid():
            category = serializer.save(store=store)
            return Response(CategorySerializer(category).data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class OwnerCategoryDetailView(OwnerStoreMixin, APIView):
    permission_classes = [IsAuthenticated, IsStoreOwner]

    def delete(self, request, pk):
        store = self.get_store(request.user)
        category = get_object_or_404(Category, pk=pk, store=store)
        category.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class OwnerProductListView(OwnerStoreMixin, APIView):
    permission_classes = [IsAuthenticated, IsStoreOwner]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get(self, request):
        store = self.get_store(request.user)
        products = (
            Product.objects.filter(store=store)
            .select_related('category')
            .prefetch_related('images', 'sizes')
            .order_by('-id')
        )
        paginator = AdminPagination()
        page = paginator.paginate_queryset(products, request)
        serializer = ProductSerializer(page, many=True, context={'request': request, 'store': store})
        return paginator.get_paginated_response(serializer.data)

    def post(self, request):
        store = self.get_store(request.user)
        serializer = ProductSerializer(data=request.data, context={'request': request, 'store': store})
        if serializer.is_valid():
            product = serializer.save(store=store)
            files = list(request.FILES.getlist('images'))
            if request.FILES.get('image'):
                files.append(request.FILES['image'])
            attach_product_images(product, files)
            product = (
                Product.objects.select_related('category')
                .prefetch_related('images', 'sizes')
                .get(pk=product.pk)
            )
            return Response(
                ProductSerializer(product, context={'request': request, 'store': store}).data,
                status=status.HTTP_201_CREATED,
            )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class OwnerProductDetailView(OwnerStoreMixin, APIView):
    permission_classes = [IsAuthenticated, IsStoreOwner]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get(self, request, pk):
        store = self.get_store(request.user)
        product = self.get_product(request.user, pk)
        return Response(ProductSerializer(product, context={'request': request, 'store': store}).data)

    def put(self, request, pk):
        store = self.get_store(request.user)
        product = self.get_product(request.user, pk)
        serializer = ProductSerializer(
            product,
            data=request.data,
            partial=False,
            context={'request': request, 'store': store},
        )
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def patch(self, request, pk):
        store = self.get_store(request.user)
        product = self.get_product(request.user, pk)
        serializer = ProductSerializer(
            product,
            data=request.data,
            partial=True,
            context={'request': request, 'store': store},
        )
        if serializer.is_valid():
            product = serializer.save()
            files = list(request.FILES.getlist('images'))
            if request.FILES.get('image'):
                files.append(request.FILES['image'])
            attach_product_images(product, files)
            product = (
                Product.objects.select_related('category')
                .prefetch_related('images', 'sizes')
                .get(pk=product.pk)
            )
            return Response(ProductSerializer(product, context={'request': request, 'store': store}).data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        product = self.get_product(request.user, pk)
        product.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class OwnerOrderListView(OwnerStoreMixin, APIView):
    permission_classes = [IsAuthenticated, IsStoreOwner]

    def get(self, request):
        store = self.get_store(request.user)
        status_filter = request.query_params.get('status')

        orders = (
            Order.objects.filter(items__product__store=store)
            .distinct()
            .select_related('customer__user')
            .prefetch_related('items', 'items__product')
            .order_by('-created_at')
        )
        if status_filter:
            orders = orders.filter(status=status_filter)

        paginator = AdminPagination()
        page = paginator.paginate_queryset(orders, request)
        serializer = OwnerOrderSerializer(page, many=True)
        return paginator.get_paginated_response(serializer.data)


class OwnerOrderDetailView(OwnerStoreMixin, APIView):
    permission_classes = [IsAuthenticated, IsStoreOwner]

    def _get_order(self, user, pk):
        store = self.get_store(user)
        return Order.objects.filter(
            pk=pk,
            items__product__store=store,
        ).distinct().select_related('customer__user').prefetch_related('items', 'items__product').first()

    def get(self, request, pk):
        order = self._get_order(request.user, pk)
        if not order:
            return Response({'detail': 'Pedido no encontrado.'}, status=status.HTTP_404_NOT_FOUND)
        return Response(OwnerOrderSerializer(order).data)

    def patch(self, request, pk):
        order = self._get_order(request.user, pk)
        if not order:
            return Response({'detail': 'Pedido no encontrado.'}, status=status.HTTP_404_NOT_FOUND)
        serializer = OwnerOrderStatusSerializer(order, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(OwnerOrderSerializer(order).data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class PublicStoreDetailView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request, pk):
        store = get_object_or_404(Store, pk=pk)
        return Response(PublicStoreSerializer(store, context={'request': request}).data)


class PublicStoreBySlugView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request, slug):
        store = get_object_or_404(Store, slug=slug)
        return Response(PublicStoreSerializer(store, context={'request': request}).data)


class PublicCategoryListView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        store_slug = request.query_params.get('slug')
        store_id = request.query_params.get('store')
        if store_slug:
            store = get_object_or_404(Store, slug=store_slug)
        elif store_id:
            store = get_object_or_404(Store, pk=store_id)
        else:
            return Response(
                {'detail': 'Parámetro "store" (id) o "slug" requerido.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        categories = Category.objects.filter(store=store).order_by('name')
        paginator = AdminPagination()
        page = paginator.paginate_queryset(categories, request)
        serializer = CategorySerializer(page, many=True)
        return paginator.get_paginated_response(serializer.data)


class PublicProductListView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        store_id = request.query_params.get('store')
        store_slug = request.query_params.get('slug')

        if store_slug:
            store = get_object_or_404(Store, slug=store_slug)
            store_id = store.id
        if not store_id:
            return Response(
                {'detail': 'Parámetro "store" (id) o "slug" requerido.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        products = (
            Product.objects.filter(store_id=store_id)
            .select_related('category')
            .prefetch_related('images', 'sizes')
            .order_by('-id')
        )

        category_slug = (request.query_params.get('category') or '').strip()
        if category_slug:
            products = products.filter(category__slug=category_slug)

        search = (request.query_params.get('q') or '').strip()
        if search:
            products = products.filter(Q(name__icontains=search) | Q(description__icontains=search))

        paginator = PublicProductPagination()
        page = paginator.paginate_queryset(products, request)
        serializer = ProductSerializer(page, many=True, context={'request': request})
        return paginator.get_paginated_response(serializer.data)


class PublicProductDetailView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request, pk):
        store_id = request.query_params.get('store')
        store_slug = request.query_params.get('slug')

        product = get_object_or_404(
            Product.objects.select_related('category').prefetch_related('images', 'sizes'),
            pk=pk,
        )

        if store_slug:
            store = get_object_or_404(Store, slug=store_slug)
            if product.store_id != store.id:
                return Response({'detail': 'Producto no encontrado.'}, status=status.HTTP_404_NOT_FOUND)
        elif store_id:
            try:
                store_id_int = int(store_id)
            except (TypeError, ValueError):
                return Response({'detail': 'Parámetro store inválido.'}, status=status.HTTP_400_BAD_REQUEST)
            if product.store_id != store_id_int:
                return Response({'detail': 'Producto no encontrado.'}, status=status.HTTP_404_NOT_FOUND)
        else:
            return Response(
                {'detail': 'Parámetro "store" (id) o "slug" requerido.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(ProductSerializer(product, context={'request': request}).data)


class PublicCheckoutView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = [JWTAuthentication]

    def post(self, request):
        from django.contrib.auth import get_user_model

        User = get_user_model()
        serializer = PublicCheckoutSerializer(data=request.data, context={'request': request})
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        data = serializer.validated_data
        store = resolve_store_from_checkout_data(data)
        if not store:
            return Response({'detail': 'Tienda no encontrada.'}, status=status.HTTP_404_NOT_FOUND)

        merged = merge_checkout_items(data['items'])

        try:
            with transaction.atomic():
                line_items, error_detail = validate_line_items(store, merged)
                if error_detail:
                    return Response({'detail': error_detail}, status=status.HTTP_400_BAD_REQUEST)

                customer = resolve_checkout_customer(request, data, User)
                order = create_store_order(
                    customer,
                    line_items,
                    payment_method=Order.PAYMENT_WHATSAPP,
                    status='pending',
                    reserve_stock=True,
                )

        except ValueError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        except Exception:
            return Response({'detail': 'No se pudo procesar el pedido.'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        return Response(
            {
                'order_id': order.id,
                'total': str(order.total),
                'status': order.status,
                'payment_method': order.payment_method,
            },
            status=status.HTTP_201_CREATED,
        )


class PublicMercadoPagoCheckoutView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = [JWTAuthentication]

    def post(self, request):
        from django.contrib.auth import get_user_model

        User = get_user_model()
        serializer = PublicCheckoutSerializer(data=request.data, context={'request': request})
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        data = serializer.validated_data
        store = resolve_store_from_checkout_data(data)
        if not store:
            return Response({'detail': 'Tienda no encontrada.'}, status=status.HTTP_404_NOT_FOUND)

        if not store_has_mercado_pago(store):
            return Response(
                {'detail': 'Esta tienda no tiene Mercado Pago configurado.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        merged = merge_checkout_items(data['items'])

        try:
            with transaction.atomic():
                line_items, error_detail = validate_line_items(store, merged)
                if error_detail:
                    return Response({'detail': error_detail}, status=status.HTTP_400_BAD_REQUEST)

                customer = resolve_checkout_customer(request, data, User)
                order = create_store_order(
                    customer,
                    line_items,
                    payment_method=Order.PAYMENT_MERCADOPAGO,
                    status='awaiting_payment',
                    reserve_stock=True,
                )

                payer_email = customer.user.email
                payer_name = customer.user.first_name or data.get('customer_name', '')
                if not payer_email and data.get('customer_email'):
                    payer_email = data['customer_email']

                preference, init_point = create_checkout_preference(
                    get_store_mercado_pago_token(store),
                    order=order,
                    store=store,
                    line_items=line_items,
                    payer={'name': payer_name, 'email': payer_email},
                    back_urls=build_checkout_urls(store.slug, order.id),
                    notification_url=build_notification_url(store.id),
                )
                order.mercado_pago_preference_id = preference.get('id') or ''
                order.save(update_fields=['mercado_pago_preference_id'])

        except MercadoPagoError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        except ValueError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        except Exception:
            return Response({'detail': 'No se pudo iniciar el pago con Mercado Pago.'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        return Response(
            {
                'order_id': order.id,
                'total': str(order.total),
                'status': order.status,
                'payment_method': order.payment_method,
                'init_point': init_point,
                'mercado_pago_live_mode': preference.get('live_mode'),
            },
            status=status.HTTP_201_CREATED,
        )


class PublicOrderStatusView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request, pk):
        store_slug = (request.query_params.get('slug') or '').strip()
        store_id = request.query_params.get('store')

        order = get_object_or_404(Order.objects.prefetch_related('items__product'), pk=pk)

        if store_slug:
            store = get_object_or_404(Store, slug=store_slug)
        elif store_id:
            store = get_object_or_404(Store, pk=store_id)
        else:
            return Response(
                {'detail': 'Parámetro slug o store requerido.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        belongs = order.items.filter(product__store=store).exists()
        if not belongs:
            return Response({'detail': 'Pedido no encontrado.'}, status=status.HTTP_404_NOT_FOUND)

        return Response(
            {
                'order_id': order.id,
                'total': str(order.total),
                'status': order.status,
                'payment_method': order.payment_method,
            }
        )


class MercadoPagoWebhookView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        store_id = request.query_params.get('store_id')
        if not store_id:
            return Response({'detail': 'store_id requerido.'}, status=status.HTTP_400_BAD_REQUEST)

        store = Store.objects.filter(pk=store_id).first()
        if not store or not store_has_mercado_pago(store):
            return Response({'detail': 'Tienda inválida.'}, status=status.HTTP_404_NOT_FOUND)

        topic = (request.query_params.get('topic') or request.query_params.get('type') or '').strip()
        payment_id = request.query_params.get('id') or request.data.get('data', {}).get('id')

        if topic == 'payment' and payment_id:
            try:
                process_mercadopago_notification(get_store_mercado_pago_token(store), payment_id)
            except MercadoPagoError:
                return Response({'detail': 'No se pudo procesar la notificación.'}, status=status.HTTP_400_BAD_REQUEST)

        return Response({'ok': True})


class OwnerProductImageDeleteView(OwnerStoreMixin, APIView):
    permission_classes = [IsAuthenticated, IsStoreOwner]

    def delete(self, request, pk, image_id):
        product = self.get_product(request.user, pk)
        image = get_object_or_404(ProductImage, pk=image_id, product=product)
        image.delete()
        sync_product_primary_image(product)
        product = Product.objects.select_related('category').prefetch_related('images', 'sizes').get(pk=product.pk)
        store = self.get_store(request.user)
        return Response(ProductSerializer(product, context={'request': request, 'store': store}).data)
