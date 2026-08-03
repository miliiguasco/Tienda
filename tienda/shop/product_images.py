from .models import Product, ProductImage


def build_image_absolute_url(request, image_field):
    if not image_field:
        return None
    if request:
        return request.build_absolute_uri(image_field.url)
    return image_field.url


def sync_product_primary_image(product):
    first = product.images.order_by('position', 'id').first()
    product.image = first.image if first else None
    product.save(update_fields=['image'])


def attach_product_images(product, files):
    """Crea ProductImage por cada archivo subido."""
    if not files:
        return
    start = product.images.count()
    for idx, uploaded in enumerate(files):
        if not uploaded:
            continue
        ProductImage.objects.create(product=product, image=uploaded, position=start + idx)
    sync_product_primary_image(product)
