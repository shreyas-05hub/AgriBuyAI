from rest_framework import serializers
from .models import User, CropEntry, CropImage, Product


# ============================
# User Serializer
# ============================
class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = "__all__"

from .models import CropEntry, CropImage

class CropImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = CropImage
        fields = ['image']

class CropEntrySerializer(serializers.ModelSerializer):
    images = CropImageSerializer(many=True, read_only=True)

    class Meta:
        model = CropEntry
        fields = '__all__'

class ProductSerializer(serializers.ModelSerializer):
    class Meta:
        model = Product
        fields = [
            'id', 'name', 'description', 'price', 'original_price', 
            'category', 'location', 'rating', 'reviews', 'stock',
            'organic', 'discount', 'image', 'image_url', 'is_active',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at', 'discount']


class CropImageSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()
    
    class Meta:
        model = CropImage
        fields = ['id', 'image', 'image_url']
    
    def get_image_url(self, obj):
        request = self.context.get('request')
        if obj.image and request:
            return request.build_absolute_uri(obj.image.url)
        return None

class CropEntrySerializer(serializers.ModelSerializer):
    images = CropImageSerializer(many=True, read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    
    class Meta:
        model = CropEntry
        fields = [
            'id', 'cropName', 'location', 'quantity', 
            'priceByAI', 'grade', 'finalAmount', 'status',
            'status_display', 'created_at', 'images'
        ]
        read_only_fields = ['created_at']

from rest_framework import serializers
from .models import Order, OrderItem

class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = ['id', 'product_id', 'product_name', 'quantity', 
                 'unit_price', 'discount', 'total_price', 'image_url']

class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    user_name = serializers.CharField(source='user.username', read_only=True)
    user_email = serializers.CharField(source='user.email', read_only=True)
    
    class Meta:
        model = Order
        fields = ['id', 'order_id', 'status', 'payment_method', 
                 'payment_status', 'shipping_address', 'subtotal',
                 'tax_amount', 'shipping_charge', 'discount_amount',
                 'total_amount', 'created_at', 'updated_at', 
                 'delivery_date', 'items', 'user_name', 'user_email']
        read_only_fields = ['created_at', 'updated_at']