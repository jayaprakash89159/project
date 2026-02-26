"""
Admin-specific product management views with full CRUD + image upload.
"""
from rest_framework import status, generics
from rest_framework.decorators import api_view, permission_classes, parser_classes
from rest_framework.permissions import IsAdminUser
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework.response import Response
from .models import Category, Product, Inventory
from .serializers import CategorySerializer, ProductDetailSerializer, ProductCreateUpdateSerializer, InventorySerializer


@api_view(['GET'])
@permission_classes([IsAdminUser])
def admin_all_products(request):
    """Get all products (including inactive) for admin."""
    products = Product.objects.all().select_related('category', 'inventory').order_by('-created_at')
    return Response(ProductDetailSerializer(products, many=True, context={'request': request}).data)


@api_view(['POST'])
@permission_classes([IsAdminUser])
@parser_classes([MultiPartParser, FormParser, JSONParser])
def admin_create_product(request):
    """Create product with image upload."""
    serializer = ProductCreateUpdateSerializer(data=request.data)
    if serializer.is_valid():
        product = serializer.save()
        return Response(ProductDetailSerializer(product, context={'request': request}).data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET', 'PUT', 'PATCH', 'DELETE'])
@permission_classes([IsAdminUser])
@parser_classes([MultiPartParser, FormParser, JSONParser])
def admin_product_detail(request, product_id):
    """Admin product detail/update/delete."""
    try:
        product = Product.objects.get(id=product_id)
    except Product.DoesNotExist:
        return Response({'error': 'Product not found'}, status=status.HTTP_404_NOT_FOUND)

    if request.method == 'GET':
        return Response(ProductDetailSerializer(product, context={'request': request}).data)
    elif request.method in ['PUT', 'PATCH']:
        partial = request.method == 'PATCH'
        serializer = ProductCreateUpdateSerializer(product, data=request.data, partial=partial)
        if serializer.is_valid():
            product = serializer.save()
            return Response(ProductDetailSerializer(product, context={'request': request}).data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    elif request.method == 'DELETE':
        product.is_active = False
        product.save()
        return Response({'message': 'Product deactivated'})


@api_view(['GET', 'POST', 'PUT', 'DELETE'])
@permission_classes([IsAdminUser])
def admin_categories(request, category_id=None):
    """Admin category management."""
    if request.method == 'GET' and category_id is None:
        cats = Category.objects.all().order_by('sort_order', 'name')
        return Response(CategorySerializer(cats, many=True, context={'request': request}).data)
    elif request.method == 'POST':
        serializer = CategorySerializer(data=request.data)
        if serializer.is_valid():
            cat = serializer.save()
            return Response(CategorySerializer(cat, context={'request': request}).data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    elif category_id:
        try:
            cat = Category.objects.get(id=category_id)
        except Category.DoesNotExist:
            return Response({'error': 'Not found'}, status=status.HTTP_404_NOT_FOUND)
        if request.method == 'PUT':
            serializer = CategorySerializer(cat, data=request.data, partial=True)
            if serializer.is_valid():
                cat = serializer.save()
                return Response(CategorySerializer(cat, context={'request': request}).data)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        elif request.method == 'DELETE':
            cat.is_active = False
            cat.save()
            return Response({'message': 'Category deactivated'})


@api_view(['GET'])
@permission_classes([IsAdminUser])
def admin_inventory_list(request):
    """Get all inventory with low stock alerts."""
    inventories = Inventory.objects.all().select_related('product')
    data = []
    for inv in inventories:
        data.append({
            'product_id': inv.product.id,
            'product_name': inv.product.name,
            'product_image': request.build_absolute_uri(inv.product.image.url) if inv.product.image else None,
            'quantity': inv.quantity,
            'reserved_quantity': inv.reserved_quantity,
            'available_quantity': inv.available_quantity,
            'low_stock_threshold': inv.low_stock_threshold,
            'is_low_stock': inv.is_low_stock,
        })
    return Response(data)


@api_view(['PATCH'])
@permission_classes([IsAdminUser])
def admin_update_inventory(request, product_id):
    """Update product inventory."""
    try:
        inv = Inventory.objects.get(product_id=product_id)
    except Inventory.DoesNotExist:
        return Response({'error': 'Inventory not found'}, status=status.HTTP_404_NOT_FOUND)

    if 'quantity' in request.data:
        inv.quantity = int(request.data['quantity'])
    if 'low_stock_threshold' in request.data:
        inv.low_stock_threshold = int(request.data['low_stock_threshold'])
    inv.save()
    return Response(InventorySerializer(inv).data)
