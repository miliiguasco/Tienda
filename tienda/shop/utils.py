from django.utils.text import slugify

from .models import Store


def ensure_unique_store_slug(name, slug=None, exclude_store_id=None):
    base = slugify(slug or name) or 'tienda'
    candidate = base
    counter = 1
    qs = Store.objects.all()
    if exclude_store_id:
        qs = qs.exclude(pk=exclude_store_id)
    while qs.filter(slug=candidate).exists():
        candidate = f'{base}-{counter}'
        counter += 1
    return candidate
