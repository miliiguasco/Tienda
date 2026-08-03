from django.db import migrations, models
from django.utils.text import slugify


def populate_store_slugs(apps, schema_editor):
    Store = apps.get_model('shop', 'Store')
    used = set()
    for store in Store.objects.all().order_by('id'):
        base = slugify(store.name) or f'tienda-{store.id}'
        candidate = base
        n = 1
        while candidate in used:
            candidate = f'{base}-{n}'
            n += 1
        used.add(candidate)
        store.slug = candidate
        store.save(update_fields=['slug'])


class Migration(migrations.Migration):

    dependencies = [
        ('shop', '0005_remove_product_slug_remove_store_slug'),
    ]

    operations = [
        migrations.AddField(
            model_name='store',
            name='slug',
            field=models.SlugField(blank=True, max_length=120, null=True),
        ),
        migrations.RunPython(populate_store_slugs, migrations.RunPython.noop),
        migrations.AlterField(
            model_name='store',
            name='slug',
            field=models.SlugField(max_length=120, unique=True),
        ),
    ]
