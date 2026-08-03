from rest_framework import serializers, status
from rest_framework.permissions import AllowAny, IsAdminUser, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView

from .api_errors import platform_validation_response
from .models import Store
from .pagination import AdminPagination
from .serializers import PlatformCreateStoreSerializer, PlatformAdminTokenObtainPairSerializer, PublicStoreSerializer


class PlatformAdminLoginView(TokenObtainPairView):
    permission_classes = [AllowAny]
    serializer_class = PlatformAdminTokenObtainPairSerializer


class PlatformStoreListCreateView(APIView):
    permission_classes = [IsAuthenticated, IsAdminUser]

    def get(self, request):
        stores = Store.objects.select_related('owner__user').order_by('-id')
        paginator = AdminPagination()
        page = paginator.paginate_queryset(stores, request)
        data = []
        for store in page:
            data.append({
                'id': store.id,
                'slug': store.slug,
                'name': store.name,
                'owner_email': store.owner.user.email,
                'public_path': f'/tienda/{store.slug}',
            })
        return paginator.get_paginated_response(data)

    def post(self, request):
        serializer = PlatformCreateStoreSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(
                platform_validation_response(serializer.errors),
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            store = serializer.save()
        except serializers.ValidationError as exc:
            detail = exc.detail
            if not isinstance(detail, dict):
                detail = {'non_field_errors': [str(detail)]}
            return Response(
                platform_validation_response(detail),
                status=status.HTTP_400_BAD_REQUEST,
            )
        payload = PublicStoreSerializer(store, context={'request': request}).data
        payload['owner_email'] = store.owner.user.email
        payload['public_path'] = f'/tienda/{store.slug}'
        return Response(payload, status=status.HTTP_201_CREATED)
