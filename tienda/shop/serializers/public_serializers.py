from rest_framework import serializers

from ..models import Store, Product


class PublicStoreSerializer(serializers.ModelSerializer):
    logo_url = serializers.SerializerMethodField()
    banner_url = serializers.SerializerMethodField()

    class Meta:
        model = Store
        fields = [
            'id',
            'name',
            'slug',
            'logo_url',
            'banner_url',
            'description',
            'contact_email',
            'phone',
            'address',
        ]

    def get_logo_url(self, obj):
        if not obj.logo:
            return None

        request = self.context.get('request')

        if request:
            return request.build_absolute_uri(obj.logo.url)

        return obj.logo.url

    def get_banner_url(self, obj):
        if not obj.banner:
            return None

        request = self.context.get('request')

        if request:
            return request.build_absolute_uri(obj.banner.url)

        return obj.banner.url


class PublicProductSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = [
            'id',
            'name',
            'description',
            'price',
            'stock',
            'image_url',
        ]

    def get_image_url(self, obj):
        if not obj.image:
            return None

        request = self.context.get('request')

        if request:
            return request.build_absolute_uri(obj.image.url)

        return obj.image.url