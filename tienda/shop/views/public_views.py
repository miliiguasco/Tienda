from django.shortcuts import get_object_or_404

from rest_framework.views import APIView
from rest_framework.response import Response

from ..models import Store, Product
from ..serializers.public_serializers import (
    PublicStoreSerializer,
    PublicProductSerializer,
)

class PublicStoreDetailView(APIView):

    def get(self, request, slug):
        store = get_object_or_404(
            Store,
            slug=slug
        )

        serializer = PublicStoreSerializer(
            store,
            context={'request': request}
        )

        return Response(serializer.data)


class PublicProductDetailView(APIView):

    def get(self, request, slug):
        product = get_object_or_404(
            Product,
            slug=slug
        )

        serializer = PublicProductSerializer(
            product,
            context={'request': request}
        )

        return Response(serializer.data)
    
class PublicProductListView(APIView):

    def get(self, request, slug):
        store = get_object_or_404(
            Store,
            slug=slug
        )

        products = store.products.all()

        serializer = PublicProductSerializer(
            products,
            many=True,
            context={'request': request}
        )

        return Response(serializer.data)