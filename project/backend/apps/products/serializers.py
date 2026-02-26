from rest_framework import serializers
from .models import Category, Product, Inventory


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ['id', 'name', 'slug', 'image', 'description', 'sort_order']


class InventorySerializer(serializers.ModelSerializer):
    available_quantity = serializers.ReadOnlyField()
    is_low_stock = serializers.ReadOnlyField()

    class Meta:
        model = Inventory
        fields = ['quantity', 'available_quantity', 'reserved_quantity', 'is_low_stock', 'low_stock_threshold']


class ProductListSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)
    discount_percentage = serializers.ReadOnlyField()
    is_in_stock = serializers.ReadOnlyField()
    current_stock = serializers.ReadOnlyField()

    class Meta:
        model = Product
        fields = [
            'id', 'name', 'slug', 'image', 'price', 'mrp', 'unit',
            'brand', 'category', 'category_name', 'discount_percentage',
            'is_in_stock', 'current_stock', 'is_featured'
        ]


class ProductDetailSerializer(serializers.ModelSerializer):
    category = CategorySerializer(read_only=True)
    inventory = InventorySerializer(read_only=True)
    discount_percentage = serializers.ReadOnlyField()
    is_in_stock = serializers.ReadOnlyField()

    class Meta:
        model = Product
        fields = '__all__'


class ProductCreateUpdateSerializer(serializers.ModelSerializer):
    stock_quantity = serializers.IntegerField(write_only=True, required=False, default=0)

    class Meta:
        model = Product
        fields = [
            'name', 'slug', 'category', 'description', 'image',
            'price', 'mrp', 'unit', 'brand', 'tags',
            'is_active', 'is_featured', 'stock_quantity'
        ]

    def create(self, validated_data):
        stock_quantity = validated_data.pop('stock_quantity', 0)
        product = super().create(validated_data)
        Inventory.objects.create(product=product, quantity=stock_quantity)
        return product

    def update(self, instance, validated_data):
        stock_quantity = validated_data.pop('stock_quantity', None)
        product = super().update(instance, validated_data)
        if stock_quantity is not None:
            inventory, _ = Inventory.objects.get_or_create(product=product)
            inventory.quantity = stock_quantity
            inventory.save()
        return product
