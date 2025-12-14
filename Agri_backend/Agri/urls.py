from django.contrib import admin
from django.urls import path, include
from app import views
from django.conf import settings
from django.conf.urls.static import static

from rest_framework.routers import DefaultRouter
from app.views import ProductViewSet, OrderViewSet, PaymentViewSet

router = DefaultRouter()
router.register(r'products', ProductViewSet, basename="products")
router.register(r'orders', OrderViewSet, basename='orders')
router.register(r'payment', PaymentViewSet, basename='payment')

urlpatterns = [
    path('admin/', admin.site.urls),

    # main API router
    path('api/', include(router.urls)),

    # signup & login
    path('signup/', views.signup),
    path('login/', views.login),

    # Contact
    path('contact/', views.save_contact_query),
    path("save-query/", views.save_contact_query),
    path("get-all-queries/", views.get_all_queries),

    # User management
    path("api/users/", views.get_all_users),
    path('api/users/<int:id>/', views.delete_user),
    path("user/<int:id>/", views.get_user_details),
    path("api/update-profile/<int:id>/", views.update_profile),

    # ML Model
    path("predict/", views.predict_api),

    # Crops
    path("save-crop/", views.save_crop),
    path("crops/all/", views.get_all_crop_data),
    path("crops/filtered/", views.get_filtered_crop_data),
    path("crops/<int:crop_id>/update-status/", views.update_crop_status),

    # Image upload
    path("api/upload-images/", views.upload_images),

    # Marketplace products list (custom)
    path(
        'api/marketplace/crops/',
        ProductViewSet.as_view({'get': 'marketplace_products'}),
        name='marketplace-products'
    ),
]

urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
