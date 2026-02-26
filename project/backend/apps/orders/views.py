"""
Order management views.
Handles cart operations, order creation with inventory validation,
payment initiation, and order tracking.
"""
from django.db import transaction
from rest_framework import generics, status, viewsets
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, IsAdminUser
from rest_framework.response import Response
from .models import Cart, CartItem, Order, OrderItem, OrderTrackingLog
from .serializers import (
    CartSerializer, CartItemSerializer, OrderSerializer, CreateOrderSerializer
)
from apps.users.models import Address
from apps.delivery.models import DeliveryPartner, DeliveryAssignment
import razorpay
from django.conf import settings


# ─── Cart Views ─────────────────────────────────────────────────────────────

class CartView(generics.RetrieveAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = CartSerializer

    def get_object(self):
        cart, _ = Cart.objects.get_or_create(user=self.request.user)
        return cart


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def add_to_cart(request):
    """Add item to cart, update quantity if already exists."""
    product_id = request.data.get('product_id')
    quantity = int(request.data.get('quantity', 1))

    if quantity < 1:
        return Response({'error': 'Quantity must be at least 1'}, status=status.HTTP_400_BAD_REQUEST)

    from apps.products.models import Product
    try:
        product = Product.objects.get(id=product_id, is_active=True)
    except Product.DoesNotExist:
        return Response({'error': 'Product not found'}, status=status.HTTP_404_NOT_FOUND)

    if product.current_stock < quantity:
        return Response({'error': f'Only {product.current_stock} units available'}, status=status.HTTP_400_BAD_REQUEST)

    cart, _ = Cart.objects.get_or_create(user=request.user)
    item, created = CartItem.objects.get_or_create(cart=cart, product=product)

    if not created:
        new_quantity = item.quantity + quantity
        if product.current_stock < new_quantity:
            return Response({'error': f'Only {product.current_stock} units available'}, status=status.HTTP_400_BAD_REQUEST)
        item.quantity = new_quantity
        item.save()
    else:
        item.quantity = quantity
        item.save()

    return Response(CartSerializer(cart).data)


@api_view(['PUT'])
@permission_classes([IsAuthenticated])
def update_cart_item(request, item_id):
    """Update cart item quantity."""
    try:
        item = CartItem.objects.get(id=item_id, cart__user=request.user)
    except CartItem.DoesNotExist:
        return Response({'error': 'Item not found'}, status=status.HTTP_404_NOT_FOUND)

    quantity = int(request.data.get('quantity', 1))
    if quantity < 1:
        item.delete()
    else:
        if item.product.current_stock < quantity:
            return Response({'error': f'Only {item.product.current_stock} units available'}, status=status.HTTP_400_BAD_REQUEST)
        item.quantity = quantity
        item.save()

    cart = Cart.objects.get(user=request.user)
    return Response(CartSerializer(cart).data)


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def remove_from_cart(request, item_id):
    """Remove item from cart."""
    try:
        item = CartItem.objects.get(id=item_id, cart__user=request.user)
        item.delete()
    except CartItem.DoesNotExist:
        return Response({'error': 'Item not found'}, status=status.HTTP_404_NOT_FOUND)

    cart = Cart.objects.get(user=request.user)
    return Response(CartSerializer(cart).data)


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def clear_cart(request):
    """Clear entire cart."""
    cart, _ = Cart.objects.get_or_create(user=request.user)
    cart.items.all().delete()
    return Response({'message': 'Cart cleared'})


# ─── Order Views ─────────────────────────────────────────────────────────────

@api_view(['POST'])
@permission_classes([IsAuthenticated])
@transaction.atomic
def create_order(request):
    """
    Create order from cart.
    Validates stock availability and reserves inventory.
    """
    serializer = CreateOrderSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    try:
        address = Address.objects.get(id=serializer.validated_data['address_id'], user=request.user)
    except Address.DoesNotExist:
        return Response({'error': 'Address not found'}, status=status.HTTP_404_NOT_FOUND)

    try:
        cart = Cart.objects.prefetch_related('items__product__inventory').get(user=request.user)
    except Cart.DoesNotExist:
        return Response({'error': 'Cart is empty'}, status=status.HTTP_400_BAD_REQUEST)

    if not cart.items.exists():
        return Response({'error': 'Cart is empty'}, status=status.HTTP_400_BAD_REQUEST)

    # Validate and reserve stock for all items atomically
    items = list(cart.items.all())
    for item in items:
        try:
            item.product.inventory.reserve(item.quantity)
        except (ValueError, Exception) as e:
            # Release any previously reserved stock before raising
            raise Exception(f"Stock validation failed: {str(e)}")

    # Calculate pricing
    subtotal = cart.total_price
    delivery_fee = 0 if subtotal > 199 else 25  # Free delivery above ₹199
    total = subtotal + delivery_fee

    # Create order
    order = Order.objects.create(
        user=request.user,
        delivery_address=address,
        subtotal=subtotal,
        delivery_fee=delivery_fee,
        total=total,
        payment_method=serializer.validated_data['payment_method'],
        customer_notes=serializer.validated_data.get('customer_notes', ''),
        status=Order.PENDING,
    )

    # Create order items (snapshot of product data)
    for item in items:
        OrderItem.objects.create(
            order=order,
            product=item.product,
            product_name=item.product.name,
            product_image=str(item.product.image) if item.product.image else '',
            quantity=item.quantity,
            unit_price=item.product.price,
            total_price=item.total_price,
        )

    # Log initial tracking
    OrderTrackingLog.objects.create(
        order=order,
        status=Order.PENDING,
        message='Order placed successfully',
        created_by=request.user,
    )

    # Clear cart
    cart.items.all().delete()

    # Handle payment method
    if serializer.validated_data['payment_method'] in ['razorpay', 'upi', 'card']:
        # Return the pending order; frontend calls /payments/razorpay/create/ next
        return Response({'order': OrderSerializer(order).data})

    elif serializer.validated_data['payment_method'] == 'cod':
        # Cash on delivery - confirm immediately
        order.status = Order.CONFIRMED
        order.payment_status = 'pending'  # Pay on delivery
        order.save()
        _assign_delivery_partner(order)
        OrderTrackingLog.objects.create(
            order=order, status=Order.CONFIRMED,
            message='Order confirmed - Cash on Delivery'
        )
        return Response({'order': OrderSerializer(order).data})

    return Response({'order': OrderSerializer(order).data})


def _assign_delivery_partner(order):
    """
    Auto-assign available delivery partner based on proximity.
    In production this would use actual geo-coordinates.
    """
    available_partner = DeliveryPartner.objects.filter(
        is_available=True, is_active=True
    ).order_by('?').first()  # Random for demo; use distance in production

    if available_partner:
        assignment = DeliveryAssignment.objects.create(
            order=order,
            delivery_partner=available_partner,
            status=DeliveryAssignment.ASSIGNED,
        )
        available_partner.is_available = False
        available_partner.save()
        order.status = Order.ASSIGNED
        order.save()
        return assignment
    return None


class OrderListView(generics.ListAPIView):
    serializer_class = OrderSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Order.objects.filter(user=self.request.user).prefetch_related(
            'items', 'tracking_logs', 'delivery_address'
        )


class OrderDetailView(generics.RetrieveAPIView):
    serializer_class = OrderSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Order.objects.filter(user=self.request.user).prefetch_related(
            'items', 'tracking_logs', 'delivery_address'
        )


class AdminOrderListView(generics.ListAPIView):
    serializer_class = OrderSerializer
    permission_classes = [IsAdminUser]
    queryset = Order.objects.all().prefetch_related('items', 'tracking_logs', 'user')


@api_view(['PATCH'])
@permission_classes([IsAdminUser])
def update_order_status(request, pk):
    """Admin can manually update order status."""
    try:
        order = Order.objects.get(pk=pk)
    except Order.DoesNotExist:
        return Response({'error': 'Order not found'}, status=status.HTTP_404_NOT_FOUND)

    new_status = request.data.get('status')
    if new_status not in dict(Order.STATUS_CHOICES):
        return Response({'error': 'Invalid status'}, status=status.HTTP_400_BAD_REQUEST)

    order.status = new_status
    order.save()

    # Push WebSocket event
    from channels.layers import get_channel_layer
    from asgiref.sync import async_to_sync
    channel_layer = get_channel_layer()
    async_to_sync(channel_layer.group_send)(
        f'order_{order.id}',
        {'type': 'order_update', 'status': new_status, 'order_id': order.id}
    )

    OrderTrackingLog.objects.create(
        order=order, status=new_status,
        message=f'Status updated to {order.get_status_display()}',
        created_by=request.user
    )
    return Response(OrderSerializer(order).data)


@api_view(['GET'])
@permission_classes([IsAdminUser])
def admin_dashboard(request):
    """Dashboard metrics for admin panel."""
    from django.utils import timezone
    from datetime import timedelta

    today = timezone.now().date()
    week_ago = today - timedelta(days=7)

    total_orders = Order.objects.count()
    today_orders = Order.objects.filter(created_at__date=today).count()
    total_revenue = sum(o.total for o in Order.objects.filter(payment_status='paid'))
    pending_orders = Order.objects.filter(status=Order.PENDING).count()
    active_partners = DeliveryPartner.objects.filter(is_available=True, is_active=True).count()

    from apps.products.models import Product, Inventory
    low_stock_products = Inventory.objects.filter(
        quantity__lte=models.F('low_stock_threshold')
    ).count()

    return Response({
        'total_orders': total_orders,
        'today_orders': today_orders,
        'total_revenue': float(total_revenue),
        'pending_orders': pending_orders,
        'active_delivery_partners': active_partners,
        'low_stock_alerts': low_stock_products,
    })
