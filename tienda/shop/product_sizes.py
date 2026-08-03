import json

from django.db.models import Sum

from .models import ProductSize
from .size_constants import SIZE_PRESETS, SIZE_TYPE_ONE_SIZE


def parse_sizes_payload(raw):
    if raw is None:
        return None
    if isinstance(raw, str):
        text = raw.strip()
        if not text:
            return []
        return json.loads(text)
    if isinstance(raw, list):
        return raw
    return None


def default_sizes_for_type(size_type):
    labels = SIZE_PRESETS.get(size_type, SIZE_PRESETS[SIZE_TYPE_ONE_SIZE])
    return [{'label': label, 'stock': 0} for label in labels]


def sync_product_stock(product):
    total = product.sizes.aggregate(total=Sum('stock'))['total'] or 0
    if product.stock != total:
        product.stock = total
        product.save(update_fields=['stock'])


def apply_product_sizes(product, sizes_data):
    """Reemplaza talles del producto. sizes_data: [{label, stock}, ...]"""
    cleaned = []
    for row in sizes_data or []:
        label = str(row.get('label', '')).strip()
        if not label:
            continue
        stock = int(row.get('stock', 0) or 0)
        if stock < 0:
            stock = 0
        cleaned.append({'label': label, 'stock': stock})

    product.sizes.all().delete()
    for index, row in enumerate(cleaned):
        ProductSize.objects.create(
            product=product,
            label=row['label'],
            stock=row['stock'],
            position=index,
        )
    sync_product_stock(product)


def get_size_stock(product, size_label):
    if not size_label:
        return product.stock
    row = product.sizes.filter(label=size_label).first()
    return row.stock if row else 0


def decrement_size_stock(product, size_label, quantity):
    row = product.sizes.filter(label=size_label).select_for_update().first()
    if not row:
        raise ValueError(f'Talle "{size_label}" no disponible para {product.name}.')
    if quantity > row.stock:
        raise ValueError(f'Stock insuficiente en talle {size_label} para "{product.name}".')
    row.stock -= quantity
    row.save(update_fields=['stock'])
    sync_product_stock(product)


def increment_size_stock(product, size_label, quantity):
    row = product.sizes.filter(label=size_label).select_for_update().first()
    if row:
        row.stock += quantity
        row.save(update_fields=['stock'])
    sync_product_stock(product)
