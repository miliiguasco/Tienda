from django.contrib import admin

from .forms import OwnerAdminForm
from .models import Cart, CartItem, Customer, Order, OrderItem, Owner, Product, Store


@admin.register(Owner)
class OwnerAdmin(admin.ModelAdmin):
    form = OwnerAdminForm
    list_display = ('id', 'email', 'phone', 'created_at')
    search_fields = ('user__email', 'user__username')
    readonly_fields = ('created_at',)

    fieldsets = (
        (
            'Acceso al panel',
            {
                'fields': ('email', 'password'),
                'description': (
                    'Creá el dueño con email y contraseña. '
                    'Esas credenciales son las que el dueño usa en /owner/login.'
                ),
            },
        ),
        ('Datos extra', {'fields': ('phone', 'created_at')}),
    )

    def email(self, obj):
        return obj.user.email

    email.short_description = 'Email'


@admin.register(Store)
class StoreAdmin(admin.ModelAdmin):
    list_display = ('id', 'name', 'owner')
    list_filter = ('owner',)
    search_fields = ('name', 'owner__user__email')


admin.site.register(Product)
admin.site.register(Customer)
admin.site.register(Cart)
admin.site.register(CartItem)
admin.site.register(Order)
admin.site.register(OrderItem)
