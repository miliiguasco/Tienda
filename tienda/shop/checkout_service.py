from django.db import transaction
from django.utils.crypto import get_random_string

from .models import Customer, Order, OrderItem, Product, Store
from .product_sizes import decrement_size_stock, get_size_stock, increment_size_stock


def merge_checkout_items(items_data):
    merged = {}
    for item in items_data:
        pid = item['product_id']
        size_label = (item.get('size_label') or '').strip()
        key = (pid, size_label)
        merged[key] = merged.get(key, 0) + item['quantity']
    return merged


def validate_line_items(store, merged):
    line_items = []
    for (product_id, size_label), quantity in merged.items():
        product = (
            Product.objects.select_for_update()
            .prefetch_related('sizes')
            .filter(pk=product_id, store=store)
            .first()
        )
        if not product:
            return None, f'Producto {product_id} no pertenece a esta tienda.'

        has_sizes = product.sizes.exists()
        if has_sizes and not size_label:
            return None, f'Seleccioná un talle para "{product.name}".'

        available = get_size_stock(product, size_label) if has_sizes else product.stock
        if quantity > available:
            if has_sizes:
                detail = (
                    f'Stock insuficiente en talle {size_label} para "{product.name}". '
                    f'Disponible: {available}.'
                )
            else:
                detail = f'Stock insuficiente para "{product.name}". Disponible: {available}.'
            return None, detail

        line_items.append((product, size_label, quantity))
    return line_items, None


def resolve_checkout_customer(request, data, User):
    if request.user.is_authenticated and hasattr(request.user, 'customer_profile'):
        customer = request.user.customer_profile
        if data.get('phone'):
            customer.phone = data['phone']
        if data.get('address'):
            customer.address = data['address']
        customer.save()
        return customer

    email = data['customer_email'].strip().lower()
    name = data['customer_name'].strip()
    user = User.objects.filter(email__iexact=email).first()
    if not user:
        user = User.objects.filter(username__iexact=email).first()
    if not user:
        user = User.objects.create_user(
            username=email,
            email=email,
            password=get_random_string(32),
        )
    if name and user.first_name != name:
        user.first_name = name[:150]
        user.save(update_fields=['first_name'])

    customer, _ = Customer.objects.get_or_create(
        user=user,
        defaults={
            'phone': data.get('phone', ''),
            'address': data.get('address', ''),
        },
    )
    if data.get('phone'):
        customer.phone = data['phone']
    if data.get('address'):
        customer.address = data['address']
    customer.save()
    return customer


def reserve_order_stock(line_items):
    for product, size_label, quantity in line_items:
        if product.sizes.exists():
            decrement_size_stock(product, size_label, quantity)
        else:
            product.stock -= quantity
            product.save(update_fields=['stock'])


def restore_order_stock(order):
    for item in order.items.select_related('product').all():
        product = item.product
        if not product:
            continue
        if product.sizes.exists() and item.size_label:
            increment_size_stock(product, item.size_label, item.quantity)
        else:
            product.stock += item.quantity
            product.save(update_fields=['stock'])


@transaction.atomic
def create_store_order(customer, line_items, *, payment_method, status, reserve_stock=True):
    total = sum(product.price * qty for product, _, qty in line_items)
    order = Order.objects.create(
        customer=customer,
        total=total,
        status=status,
        payment_method=payment_method,
    )
    for product, size_label, quantity in line_items:
        OrderItem.objects.create(
            order=order,
            product=product,
            size_label=size_label,
            quantity=quantity,
            price=product.price,
        )
    if reserve_stock:
        reserve_order_stock(line_items)
    return order


def resolve_store_from_checkout_data(data):
    slug = (data.get('slug') or '').strip()
    store_id = data.get('store_id')
    if slug:
        return Store.objects.filter(slug=slug).first()
    if store_id:
        return Store.objects.filter(pk=store_id).first()
    return None
