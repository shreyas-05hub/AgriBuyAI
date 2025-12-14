from django.db import models
from django.contrib.auth.models import AbstractUser
from django.conf import settings


# ============================
#   CUSTOM USER MODEL
# ============================
class User(AbstractUser):
    ROLE_CHOICES = (
        ('admin', 'Admin'),
        ('farmer', 'Farmer'),
        ('enduser', 'End User'),
    )

    mobile_no = models.CharField(max_length=15, null=True, blank=True)
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='enduser')
    profile_picture = models.ImageField(upload_to='profile_pics/', null=True, blank=True)
    address = models.TextField(null=True, blank=True)

    def __str__(self):
        return f"{self.username} ({self.role})"

    def save(self, *args, **kwargs):
        # Automatically force superusers to become admin role
        if self.is_superuser:
            self.role = "admin"
        super().save(*args, **kwargs)


# ============================
#   CONTACT QUERY MODEL
# ============================
class ContactQuery(models.Model):
    user_id = models.IntegerField(null=True, blank=True)
    role = models.CharField(max_length=50, null=True, blank=True)

    name = models.CharField(max_length=100)
    email = models.EmailField()
    subject = models.CharField(max_length=200)
    message = models.TextField(max_length=1000)

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.name} - {self.subject}"


# ============================
#   CROP ENTRY MODEL
# ============================
# class CropEntry(models.Model):
#     cropName = models.CharField(max_length=100)
#     location = models.CharField(max_length=100)
#     quantity = models.IntegerField()

#     priceByAI = models.FloatField()
#     grade = models.CharField(max_length=10)
#     finalAmount = models.FloatField()

#     created_at = models.DateTimeField(auto_now_add=True)

# ============================
#   CROP IMAGE MODEL
# ============================
# class CropImage(models.Model):
#     crop = models.ForeignKey(CropEntry, related_name="images", on_delete=models.CASCADE)
#     image = models.ImageField(upload_to="crop_images/")
from django.db import models

# ============================
#   CROP ENTRY MODEL
# ============================
class CropEntry(models.Model):

    STATUS_CHOICES = [
        ("ModelSuggested", "Model Suggested"),        # after ML prediction
        ("FarmerAccepted", "Farmer Accepted"),        # farmer clicked Agree
        ("PendingAdmin", "Pending Admin Approval"),    # sent to admin
        ("AdminApproved", "Admin Approved"),           # admin accepted
        ("Rejected", "Rejected"),                      # farmer/admin rejected
    ]

    cropName = models.CharField(max_length=100)
    location = models.CharField(max_length=100)
    quantity = models.IntegerField()

    # ML-generated fields
    priceByAI = models.FloatField()
    grade = models.CharField(max_length=10)
    finalAmount = models.FloatField()

    # Workflow status
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="ModelSuggested"
    )

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.cropName} ({self.status})"


# ============================
#   CROP IMAGE MODEL
# ============================
class CropImage(models.Model):
    crop = models.ForeignKey(
        CropEntry,
        related_name="images",
        on_delete=models.CASCADE
    )
    image = models.ImageField(upload_to="crop_images/")

    def __str__(self):
        return f"Image for {self.crop.cropName}"


from django.db import models

class Product(models.Model):
    CATEGORY_CHOICES = [
        ('Grains', 'Grains'),
        ('Vegetables', 'Vegetables'),
        ('Fruits', 'Fruits'),
        ('Dairy', 'Dairy'),
        ('Spices', 'Spices'),
    ]
    
    name = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    price = models.DecimalField(max_digits=10, decimal_places=2)
    original_price = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    category = models.CharField(max_length=50, choices=CATEGORY_CHOICES)
    location = models.CharField(max_length=100)
    rating = models.FloatField(default=0.0)
    reviews = models.IntegerField(default=0)
    stock = models.IntegerField(default=0)
    organic = models.BooleanField(default=False)
    discount = models.IntegerField(default=0)
    image = models.CharField(max_length=50, default='🌾')  # Emoji or image URL
    image_url = models.URLField(blank=True, null=True)  # For actual images
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'products'
    
    def save(self, *args, **kwargs):
        # Auto-calculate discount if original_price is provided
        if self.original_price and self.original_price > self.price:
            discount_percent = ((self.original_price - self.price) / self.original_price) * 100
            self.discount = round(discount_percent)
        super().save(*args, **kwargs)
    
    def __str__(self):
        return self.name
    

from django.db import models
from django.utils import timezone

class Order(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('confirmed', 'Confirmed'),
        ('processing', 'Processing'),
        ('shipped', 'Shipped'),
        ('delivered', 'Delivered'),
        ('cancelled', 'Cancelled'),
        ('refunded', 'Refunded'),
    ]
    
    PAYMENT_METHODS = [
        ('Online', 'Online Payment'),
        ('COD', 'Cash on Delivery'),
    ]
    
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='orders')
    order_id = models.CharField(max_length=50, unique=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    payment_method = models.CharField(max_length=20, choices=PAYMENT_METHODS, default='Online')
    payment_status = models.CharField(max_length=20, default='pending')
    payment_id = models.CharField(max_length=100, blank=True, null=True)
    
    # Shipping details (stored as JSON)
    shipping_address = models.JSONField()
    
    # Order amounts
    subtotal = models.DecimalField(max_digits=10, decimal_places=2)
    tax_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    shipping_charge = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    discount_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    total_amount = models.DecimalField(max_digits=10, decimal_places=2)
    
    # Dates
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    delivery_date = models.DateTimeField(null=True, blank=True)
    
    # Razorpay details
    razorpay_order_id = models.CharField(max_length=100, blank=True, null=True)
    
    def __str__(self):
        return f"Order {self.order_id} - {self.user.username}"
    
    class Meta:
        ordering = ['-created_at']

class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='items')
    product_id = models.IntegerField()
    product_name = models.CharField(max_length=200)
    quantity = models.IntegerField()
    unit_price = models.DecimalField(max_digits=10, decimal_places=2)
    discount = models.IntegerField(default=0)
    total_price = models.DecimalField(max_digits=10, decimal_places=2)
    image_url = models.URLField(blank=True)
    
    def __str__(self):
        return f"{self.quantity} x {self.product_name}"