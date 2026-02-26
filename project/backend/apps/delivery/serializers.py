from rest_framework import serializers
from .models import DeliveryPartner, DeliveryAssignment
from apps.users.serializers import UserSerializer


class DeliveryPartnerSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)

    class Meta:
        model = DeliveryPartner
        fields = [
            'id', 'user', 'vehicle_type', 'vehicle_number', 'is_available',
            'is_active', 'current_latitude', 'current_longitude',
            'total_deliveries', 'rating', 'created_at'
        ]
        read_only_fields = ['user', 'total_deliveries', 'rating']


class DeliveryAssignmentSerializer(serializers.ModelSerializer):
    delivery_partner = DeliveryPartnerSerializer(read_only=True)
    order_number = serializers.CharField(source='order.order_number', read_only=True)
    order_total = serializers.DecimalField(source='order.total', max_digits=10, decimal_places=2, read_only=True)
    delivery_address = serializers.SerializerMethodField()
    status_display = serializers.CharField(source='get_status_display', read_only=True)

    class Meta:
        model = DeliveryAssignment
        fields = [
            'id', 'order', 'order_number', 'order_total', 'delivery_partner',
            'status', 'status_display', 'delivery_address',
            'assigned_at', 'accepted_at', 'picked_up_at', 'delivered_at',
            'estimated_delivery', 'partner_notes'
        ]

    def get_delivery_address(self, obj):
        addr = obj.order.delivery_address
        if addr:
            return f"{addr.street}, {addr.city}, {addr.pincode}"
        return ""
