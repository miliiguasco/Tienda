from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView

from .customer_views import (
    CustomerLoginView,
    CustomerMeView,
    CustomerPasswordResetConfirmView,
    CustomerPasswordResetRequestView,
    CustomerRegisterView,
)
from .owner_auth_views import OwnerPasswordResetConfirmView, OwnerPasswordResetRequestView
from .platform_views import PlatformAdminLoginView, PlatformStoreListCreateView
from .views import (
    OwnerCategoryListCreateView,
    OwnerCategoryDetailView,
    OwnerDashboardView,
    OwnerLoginView,
    OwnerOrderDetailView,
    OwnerOrderListView,
    OwnerProductDetailView,
    OwnerProductImageDeleteView,
    OwnerProductListView,
    OwnerStoreView,
    PublicCategoryListView,
    PublicCheckoutView,
    PublicMercadoPagoCheckoutView,
    PublicOrderStatusView,
    PublicProductDetailView,
    PublicProductListView,
    PublicStoreBySlugView,
    PublicStoreDetailView,
    MercadoPagoWebhookView,
)

urlpatterns = [
    path('api/platform/auth/login/', PlatformAdminLoginView.as_view(), name='platform-login'),
    path('api/platform/stores/', PlatformStoreListCreateView.as_view(), name='platform-stores'),
    path('api/customer/auth/register/', CustomerRegisterView.as_view(), name='customer-register'),
    path('api/customer/auth/login/', CustomerLoginView.as_view(), name='customer-login'),
    path(
        'api/customer/auth/password-reset/',
        CustomerPasswordResetRequestView.as_view(),
        name='customer-password-reset',
    ),
    path(
        'api/customer/auth/password-reset/confirm/',
        CustomerPasswordResetConfirmView.as_view(),
        name='customer-password-reset-confirm',
    ),
    path('api/customer/auth/refresh/', TokenRefreshView.as_view(), name='customer-refresh'),
    path('api/customer/me/', CustomerMeView.as_view(), name='customer-me'),
    path('api/owner/auth/login/', OwnerLoginView.as_view(), name='owner-login'),
    path(
        'api/owner/auth/password-reset/',
        OwnerPasswordResetRequestView.as_view(),
        name='owner-password-reset',
    ),
    path(
        'api/owner/auth/password-reset/confirm/',
        OwnerPasswordResetConfirmView.as_view(),
        name='owner-password-reset-confirm',
    ),
    path('api/owner/auth/refresh/', TokenRefreshView.as_view(), name='owner-refresh'),
    path('api/owner/dashboard/', OwnerDashboardView.as_view(), name='owner-dashboard'),
    path('api/owner/store/', OwnerStoreView.as_view(), name='owner-store'),
    path('api/owner/categories/', OwnerCategoryListCreateView.as_view(), name='owner-categories'),
    path('api/owner/categories/<int:pk>/', OwnerCategoryDetailView.as_view(), name='owner-category-detail'),
    path('api/owner/products/', OwnerProductListView.as_view(), name='owner-products'),
    path('api/owner/products/<int:pk>/', OwnerProductDetailView.as_view(), name='owner-product-detail'),
    path(
        'api/owner/products/<int:pk>/images/<int:image_id>/',
        OwnerProductImageDeleteView.as_view(),
        name='owner-product-image-delete',
    ),
    path('api/owner/orders/', OwnerOrderListView.as_view(), name='owner-orders'),
    path('api/owner/orders/<int:pk>/', OwnerOrderDetailView.as_view(), name='owner-order-detail'),
    path('api/stores/<int:pk>/', PublicStoreDetailView.as_view(), name='public-store-detail'),
    path('api/stores/slug/<slug:slug>/', PublicStoreBySlugView.as_view(), name='public-store-by-slug'),
    path('api/checkout/', PublicCheckoutView.as_view(), name='public-checkout'),
    path('api/checkout/mercadopago/', PublicMercadoPagoCheckoutView.as_view(), name='public-checkout-mercadopago'),
    path('api/orders/<int:pk>/status/', PublicOrderStatusView.as_view(), name='public-order-status'),
    path('api/webhooks/mercadopago/', MercadoPagoWebhookView.as_view(), name='mercadopago-webhook'),
    path('api/categories/', PublicCategoryListView.as_view(), name='public-categories'),
    path('api/products/', PublicProductListView.as_view(), name='public-products'),
    path('api/products/<int:pk>/', PublicProductDetailView.as_view(), name='public-product-detail'),
]
