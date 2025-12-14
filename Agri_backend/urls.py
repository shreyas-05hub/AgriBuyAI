from django.contrib import admin
from django.urls import path, include
from app import views
from django.conf import settings
from django.conf.urls.static import static

# === DRF ROUTER IMPORTS ===
from rest_framework.routers import DefaultRouter
from app.views import ProductViewSet

# Register router
router = DefaultRouter()
router.register(r'products', ProductViewSet, basename="products")

urlpatterns = [
    # Authentication URLs
    path('admin/', admin.site.urls),
    path('signup/', views.signup, name='signup'),
    path('login/', views.login, name='login'),

    # Contact Query URLs
    path('contact/', views.save_contact_query, name='save_contact'),
    path("save-query/", views.save_contact_query),
    path("get-all-queries/", views.get_all_queries),

    # User Management URLs
    path("api/users/", views.get_all_users),
    path('api/users/<int:id>/', views.delete_user),
    path("user/<int:id>/", views.get_user_details),
    path("api/update-profile/<int:id>/", views.update_profile, name="update-profile"),

    # DL Route
    path("predict/", views.predict_api, name="predict"),

    # Crop Entry
    path("save-crop/", views.save_crop, name="save-crop"),
    path("crops/all/", views.get_all_crop_data, name="get-all-crops"),
    path("crops/filtered/", views.get_filtered_crop_data, name="get-filtered-crops"),
    
    # === NEW: Crop Status Update Endpoint ===
    path("crops/<int:crop_id>/update-status/", views.update_crop_status, name="update-crop-status"),

    # === Image Upload Endpoint ===
    path("api/upload-images/", views.upload_images, name="upload-images"),

    # === Marketplace / Products URLs ===
    path('api/marketplace/', include(router.urls)),

    # Custom endpoint for marketplace crop list
    path(
        'api/marketplace/crops/',
        ProductViewSet.as_view({'get': 'marketplace_products'}),
        name='marketplace-products'
    ),
]

urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)