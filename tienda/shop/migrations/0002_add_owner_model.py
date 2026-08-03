import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


def migrate_store_owners_to_owner_model(apps, schema_editor):
    Store = apps.get_model('shop', 'Store')
    Owner = apps.get_model('shop', 'Owner')
    User = apps.get_model('auth', 'User')

    for store in Store.objects.all():
        user_id = store.owner_user_id
        if not user_id:
            continue
        user = User.objects.filter(pk=user_id).first()
        if not user:
            continue
        owner, _ = Owner.objects.get_or_create(user_id=user.id)
        store.owner_new_id = owner.id
        store.save(update_fields=['owner_new_id'])


def reverse_migrate_store_owners(apps, schema_editor):
    Store = apps.get_model('shop', 'Store')
    Owner = apps.get_model('shop', 'Owner')

    for store in Store.objects.select_related('owner_new').all():
        if store.owner_new_id:
            owner = Owner.objects.filter(pk=store.owner_new_id).first()
            if owner:
                store.owner_user_id = owner.user_id
                store.save(update_fields=['owner_user_id'])


class Migration(migrations.Migration):

    dependencies = [
        ('shop', '0001_initial'),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.AlterField(
            model_name='customer',
            name='user',
            field=models.OneToOneField(
                on_delete=django.db.models.deletion.CASCADE,
                related_name='customer_profile',
                to=settings.AUTH_USER_MODEL,
            ),
        ),
        migrations.CreateModel(
            name='Owner',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('phone', models.CharField(blank=True, max_length=20)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                (
                    'user',
                    models.OneToOneField(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name='owner_profile',
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
        ),
        migrations.RenameField(
            model_name='store',
            old_name='owner',
            new_name='owner_user',
        ),
        migrations.AddField(
            model_name='store',
            name='owner_new',
            field=models.ForeignKey(
                null=True,
                on_delete=django.db.models.deletion.CASCADE,
                related_name='stores',
                to='shop.owner',
            ),
        ),
        migrations.RunPython(migrate_store_owners_to_owner_model, reverse_migrate_store_owners),
        migrations.RemoveField(
            model_name='store',
            name='owner_user',
        ),
        migrations.RenameField(
            model_name='store',
            old_name='owner_new',
            new_name='owner',
        ),
        migrations.AlterField(
            model_name='store',
            name='owner',
            field=models.ForeignKey(
                on_delete=django.db.models.deletion.CASCADE,
                related_name='stores',
                to='shop.owner',
            ),
        ),
    ]
