from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework_simplejwt.views import TokenObtainPairView
from django.shortcuts import get_object_or_404
from ..models import Store

from ..mixins import OwnerStoreMixin
from ..models import Order, Product
from ..permissions import IsStoreOwner
from ..serializers.owner_serializers import (
    OwnerOrderSerializer,
    OwnerOrderStatusSerializer,
    OwnerTokenObtainPairSerializer,
    ProductSerializer,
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


class OwnerProductListView(OwnerStoreMixin, APIView):
    permission_classes = [IsAuthenticated, IsStoreOwner]

    def get(self, request):
        store = self.get_store(request.user)
        products = Product.objects.filter(store=store).order_by('-id')
        serializer = ProductSerializer(products, many=True, context={'request': request})
        return Response(serializer.data)

    def post(self, request):
        store = self.get_store(request.user)
        serializer = ProductSerializer(data=request.data, context={'request': request})
        if serializer.is_valid():
            serializer.save(store=store)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class OwnerProductDetailView(OwnerStoreMixin, APIView):
    permission_classes = [IsAuthenticated, IsStoreOwner]

    def get(self, request, pk):
        product = self.get_product(request.user, pk)
        return Response(ProductSerializer(product, context={'request': request}).data)

    def put(self, request, pk):
        product = self.get_product(request.user, pk)
        serializer = ProductSerializer(product, data=request.data, partial=False, context={'request': request})
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def patch(self, request, pk):
        product = self.get_product(request.user, pk)
        serializer = ProductSerializer(product, data=request.data, partial=True, context={'request': request})
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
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

        return Response(OwnerOrderSerializer(orders, many=True).data)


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


class PublicProductListView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        store_id = request.query_params.get('store')
        if not store_id:
            return Response(
                {'detail': 'Parámetro "store" requerido (id de la tienda).'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        products = Product.objects.filter(store_id=store_id)
        return Response(ProductSerializer(products, many=True, context={'request': request}).data)
    
