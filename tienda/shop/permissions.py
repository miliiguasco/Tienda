from rest_framework.permissions import BasePermission

from .models import Owner


class IsStoreOwner(BasePermission):
    message = 'Solo los dueños de tienda pueden acceder a este recurso.'

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        return Owner.objects.filter(user=request.user).exists()


class IsCustomer(BasePermission):
    message = 'Solo los compradores registrados pueden acceder a este recurso.'

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        return hasattr(request.user, 'customer_profile')
