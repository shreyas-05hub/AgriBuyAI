from django.contrib import admin
from .models import (
    User,
    ContactQuery,
    Product,
    CropEntry,
    CropImage
)
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from django import forms

# ============================
#   USER ADMIN
# ============================
# ============================
#   CUSTOM USER ADMIN FORM
# ============================
class CustomUserAdminForm(forms.ModelForm):
    class Meta:
        model = User
        fields = '__all__'


# ============================
#   CUSTOM USER ADMIN
# ============================
@admin.register(User)
class UserAdmin(BaseUserAdmin):
    add_form = CustomUserAdminForm
    form = CustomUserAdminForm
    model = User

    # Fields shown in admin user list
    list_display = (
        'username',
        'email',
        'role',
        'mobile_no',
        'is_staff',
        'is_active',
        'date_joined'
    )

    list_filter = ('role', 'is_staff', 'is_active')

    # Enable search by username & email
    search_fields = ('username', 'email')
    ordering = ('date_joined',)

    # ============================
    #   CUSTOM FIELD GROUPS
    # ============================
    fieldsets = (
        ('Login Details', {
            'fields': ('username', 'email', 'password')
        }),
        ('Personal Info', {
            'fields': ('mobile_no', 'address', 'profile_picture')
        }),
        ('Role & Permissions', {
            'fields': ('role', 'is_active', 'is_staff', 'is_superuser', 'groups', 'user_permissions')
        }),
        ('Important Dates', {
            'fields': ('last_login', 'date_joined')
        }),
    )

    add_fieldsets = (
        (None, {
            'classes': ('wide',),
            'fields': (
                'username',
                'email',
                'password1',
                'password2',
                'role',
                'mobile_no',
                'is_active',
                'is_staff'
            )
        }),
    )


# ============================
#   CONTACT QUERY ADMIN
# ============================
@admin.register(ContactQuery)
class ContactQueryAdmin(admin.ModelAdmin):
    list_display = ("name", "email", "subject", "created_at")
    search_fields = ("name", "email", "subject", "message")


# ============================
#   PRODUCT ADMIN
# ============================
@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ['name', 'category', 'price', 'stock', 'organic', 'is_active', 'created_at']
    list_filter = ['category', 'organic', 'is_active', 'created_at']
    search_fields = ['name', 'description', 'location']
    list_editable = ['price', 'stock', 'is_active']
    actions = ['activate_products', 'deactivate_products']
    
    def activate_products(self, request, queryset):
        queryset.update(is_active=True)
    activate_products.short_description = "Activate selected products"
    
    def deactivate_products(self, request, queryset):
        queryset.update(is_active=False)
    deactivate_products.short_description = "Deactivate selected products"


# ============================
#   CROP ENTRY ADMIN
# ============================
@admin.register(CropEntry)
class CropEntryAdmin(admin.ModelAdmin):
    list_display = ["cropName", "location", "quantity", "priceByAI", "grade", "finalAmount", "status", "created_at"]
    list_filter = ["status", "location", "grade", "created_at"]
    search_fields = ["cropName", "location"]
    list_editable = ["status"]


# ============================
#   CROP IMAGE ADMIN
# ============================
@admin.register(CropImage)
class CropImageAdmin(admin.ModelAdmin):
    list_display = ["crop", "image"]
    search_fields = ["crop__cropName"]
