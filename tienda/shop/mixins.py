from django.shortcuts import get_object_or_404

from .models import Product, Store


class OwnerStoreMixin:
    def get_store(self, user):
        return Store.objects.filter(owner__user=user).select_related('owner').first()

    def get_store_or_404(self, user):
        store = self.get_store(user)
        if not store:
            return None
        return store

    def get_product(self, user, pk):
        store = self.get_store(user)
        return get_object_or_404(
            Product.objects.select_related('category').prefetch_related('images', 'sizes'),
            pk=pk,
            store=store,
        )
