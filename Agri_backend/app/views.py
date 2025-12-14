from django.views.decorators.csrf import csrf_exempt
from django.http import JsonResponse
from django.contrib.auth.hashers import make_password, check_password
from django.contrib.auth import get_user_model
from django.utils.decorators import method_decorator
import json

from .models import User, ContactQuery

User = get_user_model()


# ==========================================
# SIGNUP API
# ==========================================
@csrf_exempt
def signup(request):

    # CORS Preflight
    if request.method == "OPTIONS":
        response = JsonResponse({"message": "Allowed"})
        response["Access-Control-Allow-Origin"] = "*"
        response["Access-Control-Allow-Methods"] = "POST, OPTIONS"
        response["Access-Control-Allow-Headers"] = "Content-Type"
        return response

    if request.method != "POST":
        return JsonResponse({"error": "POST request required"}, status=400)

    data = json.loads(request.body.decode("utf-8"))

    # Email Check
    if User.objects.filter(email=data["email"]).exists():
        return JsonResponse({"error": "Email already exists"}, status=400)

    # Mobile Check
    if User.objects.filter(mobile_no=data["mobile_no"]).exists():
        return JsonResponse({"error": "Mobile number already exists"}, status=400)

    # Auto-generate username
    username = data["email"].split("@")[0]
    counter = 1
    base_username = username

    while User.objects.filter(username=username).exists():
        username = f"{base_username}{counter}"
        counter += 1

    # Create user
    user = User.objects.create(
        username=username,
        first_name=data.get("first_name", ""),
        last_name=data.get("last_name", ""),
        mobile_no=data["mobile_no"],
        email=data["email"],
        role=data.get("role", "enduser"),
        password=make_password(data["password"]),
    )

    return JsonResponse({"message": "Signup successful"}, status=201)


# ==========================================
# LOGIN API
# ==========================================
@csrf_exempt
def login(request):

    if request.method != 'POST':
        return JsonResponse({"error": "Invalid method"}, status=405)

    data = json.loads(request.body)
    email = data.get("email")
    password = data.get("password")

    try:
        user = User.objects.get(email=email)
    except User.DoesNotExist:
        return JsonResponse({"error": "Invalid email"}, status=400)

    if not check_password(password, user.password):
        return JsonResponse({"error": "Invalid password"}, status=400)

    return JsonResponse({
        "id": user.id,
        "username": user.username,
        "email": user.email,
        "role": user.role,
    })


# ==========================================
# SAVE CONTACT QUERY (with user relation)
# ==========================================
@csrf_exempt
def save_contact(request):

    # CORS Preflight
    if request.method == "OPTIONS":
        response = JsonResponse({"message": "Allowed"})
        response["Access-Control-Allow-Origin"] = "*"
        response["Access-Control-Allow-Methods"] = "POST, OPTIONS"
        response["Access-Control-Allow-Headers"] = "Content-Type"
        return response

    if request.method != "POST":
        return JsonResponse({"error": "POST request required"}, status=400)

    try:
        data = json.loads(request.body.decode("utf-8"))
    except:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    name = data.get("name")
    email = data.get("email")
    subject = data.get("subject")
    message = data.get("message")
    user_id = data.get("user_id")
    role = data.get("role")

    if not all([name, email, subject, message]):
        return JsonResponse({"error": "All fields are required"}, status=400)

    try:
        ContactQuery.objects.create(
            user_id=user_id,
            role=role,
            name=name,
            email=email,
            subject=subject,
            message=message,
        )
    except Exception as e:
        return JsonResponse({"error": str(e)}, status=500)

    return JsonResponse({"message": "Query submitted successfully"}, status=201)


# ==========================================
# FETCH ALL QUERIES
# ==========================================
@csrf_exempt
def get_all_queries(request):

    if request.method == "OPTIONS":
        response = JsonResponse({"message": "Allowed"})
        response["Access-Control-Allow-Origin"] = "*"
        response["Access-Control-Allow-Methods"] = "GET, OPTIONS"
        response["Access-Control-Allow-Headers"] = "Content-Type"
        return response

    if request.method != "GET":
        return JsonResponse({"error": "GET method required"}, status=400)

    queries = ContactQuery.objects.all().order_by("-created_at")

    data = [
        {
            "id": q.id,
            "name": q.name,
            "email": q.email,
            "subject": q.subject,
            "message": q.message,
            "user_id": q.user_id,
            "role": q.role,
            "created_at": q.created_at.strftime("%Y-%m-%d %H:%M:%S"),
        }
        for q in queries
    ]

    return JsonResponse({"queries": data}, status=200)


@csrf_exempt
def save_contact_query(request):
    if request.method != "POST":
        return JsonResponse({"error": "POST required"}, status=405)

    data = json.loads(request.body.decode("utf-8"))

    user_id = data.get("user_id")

    if not user_id:
        return JsonResponse({"error": "User must be logged in"}, status=401)

    from django.contrib.auth import get_user_model
    User = get_user_model()

    try:
        user = User.objects.get(id=user_id)
    except User.DoesNotExist:
        return JsonResponse({"error": "Invalid user"}, status=401)

    ContactQuery.objects.create(
        user_id=user.id,   # ✅ FIXED
        role=user.role if hasattr(user, "role") else None,
        name=data["name"],
        email=data["email"],
        subject=data["subject"],
        message=data["message"]
    )

    return JsonResponse({"message": "Query saved successfully"}, status=201)


# ==========================================
# FETCH ALL USERS
# ==========================================
@csrf_exempt
def get_all_users(request):

    if request.method != "GET":
        return JsonResponse({"error": "GET request required"}, status=400)

    users = User.objects.all().order_by('-id')

    data = [
        {
            "id": u.id,
            "username": u.username,
            "email": u.email,
            "role": u.role,
            "mobile_no": u.mobile_no,
            "first_name": u.first_name,
            "last_name": u.last_name,
            "address": getattr(u, "address", ""),
        }
        for u in users
    ]

    return JsonResponse(data, safe=False)


# ==========================================
# DELETE USER
# ==========================================
@csrf_exempt
def delete_user(request, id):

    if request.method != "DELETE":
        return JsonResponse({"error": "DELETE method required"}, status=400)

    try:
        user = User.objects.get(id=id)
        user.delete()
        return JsonResponse({"message": "User deleted successfully"}, status=200)

    except User.DoesNotExist:
        return JsonResponse({"error": "User not found"}, status=404)


# ==========================================
# GET SINGLE USER BY ID (NEW FOR USER PROFILE)
# ==========================================
@csrf_exempt
def get_user_details(request, id):

    if request.method != "GET":
        return JsonResponse({"error": "GET request required"}, status=400)

    try:
        user = User.objects.get(id=id)
    except User.DoesNotExist:
        return JsonResponse({"error": "User not found"}, status=404)

    return JsonResponse({
        "id": user.id,
        "username": user.username,
        "email": user.email,
        "first_name": user.first_name,
        "last_name": user.last_name,
        "mobile_no": user.mobile_no,
        "role": user.role,
        "address": user.address,
        "is_active": user.is_active,
        "is_staff": user.is_staff,
        "is_superuser": user.is_superuser,
        "date_joined": user.date_joined.strftime("%Y-%m-%d %H:%M:%S"),
        "last_login": user.last_login.strftime("%Y-%m-%d %H:%M:%S") if user.last_login else None,
        "profile_picture": user.profile_picture.url if user.profile_picture else None,
    }, status=200)


# ==========================================
# EDIT ALL BUTTON WHICH UPDATES THE USER DB
# ==========================================
from django.db import IntegrityError
@csrf_exempt
def update_profile(request, id):
    try:
        user = User.objects.get(id=id)
    except User.DoesNotExist:
        return JsonResponse({"error": "User not found"}, status=404)

    if request.method == "POST":
        # Normal text fields
        user.first_name = request.POST.get("first_name", user.first_name)
        user.last_name = request.POST.get("last_name", user.last_name)
        user.email = request.POST.get("email", user.email)
        user.mobile_no = request.POST.get("mobile_no", user.mobile_no)
        user.address = request.POST.get("address", user.address)

        # IMPORTANT FIX: Only update image if a new file is uploaded
        if "profile_picture" in request.FILES:
            user.profile_picture = request.FILES["profile_picture"]

        try:
            user.save()
        except IntegrityError:
            return JsonResponse(
                {"error": "Mobile no must be unique"},
                status=400
            )

        return JsonResponse({
            "message": "Profile updated successfully",
            "profile_picture": user.profile_picture.url if user.profile_picture else None
        })

    return JsonResponse({"error": "Invalid method"}, status=405)

# ==========================================
# CROP GRADE PREDICTION API (lazy-load ML dependencies)
# ==========================================
import os
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.conf import settings

# Lazy-loaded ML resources
_ML = {
    "model": None,
    "price_df": None,
    "inv_map": None,
}


def _load_ml():
    """Load ML model and resources on first use."""
    if _ML["model"] is not None:
        return

    # Import heavy packages here
    import numpy as np
    import pandas as pd
    import imagehash
    from PIL import Image
    from tensorflow.keras.models import load_model
    from tensorflow.keras.preprocessing.image import load_img, img_to_array

    MODEL_PATH = os.path.join(settings.BASE_DIR, "grade_modell.keras")
    PRICE_CSV_PATH = os.path.join(settings.BASE_DIR, "price.csv")

    model = load_model(MODEL_PATH)
    price_df = pd.read_csv(PRICE_CSV_PATH)

    class_names = [
        "Grade_A_banana","Grade_A_brinjal","Grade_A_carrot","Grade_A_mango","Grade_A_marigold",
        "Grade_A_potato","Grade_A_sweatcorn","Grade_A_tomato",
        "Grade_B_banana","Grade_B_brinjal","Grade_B_carrot","Grade_B_mango","Grade_B_marigold",
        "Grade_B_potato","Grade_B_sweatcorn","Grade_B_tomato",
        "Grade_C_banana","Grade_C_brinjal","Grade_C_carrot","Grade_C_mango","Grade_C_marigold",
        "Grade_C_potato","Grade_C_sweatcorn","Grade_C_tomato"
    ]

    inv_map = {i: cls for i, cls in enumerate(class_names)}

    _ML["model"] = model
    _ML["price_df"] = price_df
    _ML["inv_map"] = inv_map
    _ML["np"] = np
    _ML["imagehash"] = imagehash
    _ML["Image"] = Image
    _ML["load_img"] = load_img
    _ML["img_to_array"] = img_to_array


def _predict_image(path):
    load_img = _ML["load_img"]
    img_to_array = _ML["img_to_array"]
    model = _ML["model"]
    np = _ML["np"]
    inv_map = _ML["inv_map"]

    img = load_img(path, target_size=(224, 224))
    arr = img_to_array(img) / 255.0
    arr = np.expand_dims(arr, 0)

    preds = model.predict(arr)[0]
    idx = int(np.argmax(preds))
    conf = float(np.max(preds))
    label = inv_map[idx]
    return label, conf


def _parse_label(label):
    parts = label.split("_")
    grade = parts[1]
    crop = parts[2]
    return crop, grade


def _is_duplicate(p1, p2, threshold=6):
    imagehash = _ML["imagehash"]
    Image = _ML["Image"]
    h1 = imagehash.phash(Image.open(p1))
    h2 = imagehash.phash(Image.open(p2))
    return abs(h1 - h2) <= threshold


@csrf_exempt
def predict_api(request):
    if request.method != "POST":
        return JsonResponse({"error": "POST method required"}, status=405)

    # Ensure ML resources are loaded lazily
    _load_ml()

    cropName = request.POST.get("cropName")
    location = request.POST.get("location")
    quantity = request.POST.get("quantity")
    price = request.POST.get("price")
    description = request.POST.get("description")

    if "files" not in request.FILES:
        return JsonResponse({"error": "Upload images using 'files' field"}, status=400)

    images = request.FILES.getlist("files")
    if len(images) == 0 or len(images) > 5:
        return JsonResponse({"error": "Upload between 1 and 5 images"}, status=400)

    # Save temp files
    paths = []
    for i, img in enumerate(images):
        p = f"temp_{i}.jpg"
        with open(p, "wb+") as f:
            for chunk in img.chunks():
                f.write(chunk)
        paths.append(p)

    # Check duplicates
    for i in range(len(paths)):
        for j in range(i + 1, len(paths)):
            if _is_duplicate(paths[i], paths[j]):
                for p in paths:
                    os.remove(p)
                return JsonResponse({"error": "Upload DIFFERENT images"}, status=400)

    # Predictions
    labels = []
    confidences = []
    UNKNOWN_THRESHOLD = 0.40

    for p in paths:
        lbl, conf = _predict_image(p)
        labels.append(lbl)
        confidences.append(conf)

    unknown_count = sum(1 for c in confidences if c < UNKNOWN_THRESHOLD)
    if unknown_count >= 2:
        for p in paths:
            os.remove(p)
        return JsonResponse({"error": "Unknown crop. Please upload better images"}, status=400)

    final_label = max(set(labels), key=labels.count)
    crop, grade = _parse_label(final_label)

    # Price lookup
    price_df = _ML["price_df"]
    row = price_df[(price_df["crop"] == crop) & (price_df["grade"] == grade)]
    ai_price = int(row["price"].values[0])

    # Delete temp files
    for p in paths:
        os.remove(p)

    return JsonResponse({
        "submitted_cropName": cropName,
        "submitted_location": location,
        "submitted_quantity": quantity,
        "submitted_price": price,
        "submitted_description": description,
        "crop": crop,
        "grade": grade,
        "price": ai_price,
    })

from rest_framework.decorators import api_view, parser_classes
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.response import Response
from rest_framework import status

from .models import CropEntry, CropImage
from .serializers import CropEntrySerializer

# @api_view(["POST"])
# @parser_classes([MultiPartParser, FormParser])
# def save_crop(request):
#     try:
#         cropName = request.data.get("cropName")
#         location = request.data.get("location")
#         quantity = request.data.get("quantity")

#         priceByAI = request.data.get("priceByAI")
#         grade = request.data.get("grade")
#         finalAmount = request.data.get("finalAmount")

#         # Save main crop entry
#         crop = CropEntry.objects.create(
#             cropName=cropName,
#             location=location,
#             quantity=quantity,
#             priceByAI=priceByAI,
#             grade=grade,
#             finalAmount=finalAmount,
#         )

#         # Save images
#         images = request.FILES.getlist("images")
#         for img in images[:5]:  # Max 5
#             CropImage.objects.create(crop=crop, image=img)

#         return Response({"message": "Crop saved successfully"}, status=status.HTTP_201_CREATED)

#     except Exception as e:
#         return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)



@api_view(["POST"])
@parser_classes([MultiPartParser, FormParser])
def save_crop(request):
    try:
        cropName = request.data.get("cropName")
        location = request.data.get("location")
        quantity = request.data.get("quantity")

        priceByAI = request.data.get("priceByAI")
        grade = request.data.get("grade")
        finalAmount = request.data.get("finalAmount")

        # Save main crop entry
        crop = CropEntry.objects.create(
            cropName=cropName,
            location=location,
            quantity=quantity,
            priceByAI=priceByAI,
            grade=grade,
            finalAmount=finalAmount,
        )

        # Save images
        images = request.FILES.getlist("images")

    except Exception as e:
        return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)


from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.filters import SearchFilter, OrderingFilter
from .models import Product
from .serializers import ProductSerializer

class ProductViewSet(viewsets.ModelViewSet):
    queryset = Product.objects.filter(is_active=True)
    serializer_class = ProductSerializer
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['category', 'organic', 'is_active']
    search_fields = ['name', 'description', 'location']
    ordering_fields = ['price', 'rating', 'discount', 'created_at']
    ordering = ['-created_at']
    
    def get_queryset(self):
        queryset = Product.objects.all()
        # For marketplace, only show active products
        if self.action in ['list', 'retrieve']:
            queryset = queryset.filter(is_active=True)
        return queryset
    
    @action(detail=False, methods=['get'])
    def marketplace_products(self, request):
        """Endpoint specifically for marketplace with all active products"""
        products = Product.objects.filter(is_active=True)
        serializer = self.get_serializer(products, many=True)
        return Response(serializer.data)
    
    @action(detail=True, methods=['post'])
    def toggle_active(self, request, pk=None):
        """Toggle product active status"""
        product = self.get_object()
        product.is_active = not product.is_active
        product.save()
        return Response({'status': 'success', 'is_active': product.is_active})

from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods  # Add this import
from .models import CropEntry, CropImage
import json

# Option 1: Simple function-based view (Recommended for beginners)
@csrf_exempt
@require_http_methods(["GET"])
def get_all_crop_data(request):
    """
    Get all crop entries with their associated images
    """
    try:
        # Get all crop entries ordered by latest first
        crop_entries = CropEntry.objects.all().order_by('-created_at')
        
        # Prepare response data
        crop_data = []
        
        for crop in crop_entries:
            # Get all images for this crop
            crop_images = crop.images.all()
            
            # Build crop entry data
            crop_entry_data = {
                'id': crop.id,
                'cropName': crop.cropName,
                'location': crop.location,
                'quantity': crop.quantity,
                'priceByAI': float(crop.priceByAI),
                'grade': crop.grade,
                'finalAmount': float(crop.finalAmount),
                'status': crop.status,
                'status_display': crop.get_status_display(),
                'created_at': crop.created_at.isoformat(),
                'images': []
            }
            
            # Add image data
            for image in crop_images:
                image_data = {
                    'id': image.id,
                    'image_name': str(image.image)
                }
                
                # Add full image URL if available
                if image.image:
                    try:
                        image_data['image_url'] = request.build_absolute_uri(image.image.url)
                    except:
                        image_data['image_url'] = None
                
                crop_entry_data['images'].append(image_data)
            
            crop_data.append(crop_entry_data)
        
        return JsonResponse({
            'success': True,
            'count': len(crop_data),
            'crops': crop_data
        }, status=200)
        
    except Exception as e:
        return JsonResponse({
            'success': False,
            'error': str(e)
        }, status=500)

# Option 2: Filtered data view
@csrf_exempt
@require_http_methods(["GET"])
def get_filtered_crop_data(request):
    """
    Get crop data with optional filters via query parameters
    Example: /api/crops/filtered/?status=AdminApproved&crop_name=Wheat
    """
    try:
        # Get query parameters
        status_filter = request.GET.get('status')
        crop_name = request.GET.get('crop_name')
        location = request.GET.get('location')
        
        # Start with all entries
        crop_entries = CropEntry.objects.all().order_by('-created_at')
        
        # Apply filters if provided
        if status_filter:
            crop_entries = crop_entries.filter(status=status_filter)
        if crop_name:
            crop_entries = crop_entries.filter(cropName__icontains=crop_name)
        if location:
            crop_entries = crop_entries.filter(location__icontains=location)
        
        # Prepare response data (same as above)
        crop_data = []
        
        for crop in crop_entries:
            crop_images = crop.images.all()
            
            crop_entry_data = {
                'id': crop.id,
                'cropName': crop.cropName,
                'location': crop.location,
                'quantity': crop.quantity,
                'priceByAI': float(crop.priceByAI),
                'grade': crop.grade,
                'finalAmount': float(crop.finalAmount),
                'status': crop.status,
                'status_display': crop.get_status_display(),
                'created_at': crop.created_at.isoformat(),
                'images': []
            }
            
            for image in crop_images:
                image_data = {
                    'id': image.id,
                    'image_name': str(image.image)
                }
                
                if image.image:
                    try:
                        image_data['image_url'] = request.build_absolute_uri(image.image.url)
                    except:
                        image_data['image_url'] = None
                
                crop_entry_data['images'].append(image_data)
            
            crop_data.append(crop_entry_data)
        
        response_data = {
            'success': True,
            'count': len(crop_data),
            'crops': crop_data
        }
        
        # Add applied filters to response
        applied_filters = {}
        if status_filter:
            applied_filters['status'] = status_filter
        if crop_name:
            applied_filters['crop_name'] = crop_name
        if location:
            applied_filters['location'] = location
            
        if applied_filters:
            response_data['applied_filters'] = applied_filters
        
        return JsonResponse(response_data, status=200)
        
    except Exception as e:
        return JsonResponse({
            'success': False,
            'error': str(e)
        }, status=500)


from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
import json
from .models import CropEntry

@csrf_exempt
@require_http_methods(["PATCH", "POST"])
def update_crop_status(request, crop_id):
    try:
        # Get the crop entry
        crop = CropEntry.objects.get(id=crop_id)
        
        # Parse request body
        data = json.loads(request.body)
        new_status = data.get('status')
        
        # Validate status
        valid_statuses = [choice[0] for choice in CropEntry.STATUS_CHOICES]
        if new_status not in valid_statuses:
            return JsonResponse({
                'error': f'Invalid status. Must be one of: {", ".join(valid_statuses)}'
            }, status=400)
        
        # Update status
        crop.status = new_status
        crop.save()
        
        return JsonResponse({
            'message': f'Crop status updated to {new_status}',
            'crop': {
                'id': crop.id,
                'cropName': crop.cropName,
                'status': crop.status,
                'status_display': crop.get_status_display()
            }
        })
        
    except CropEntry.DoesNotExist:
        return JsonResponse({'error': 'Crop not found'}, status=404)
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON'}, status=400)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)



from django.core.files.storage import FileSystemStorage
import os
from django.conf import settings

@csrf_exempt
def upload_images(request):
    if request.method == 'POST' and request.FILES:
        uploaded_urls = []
        fs = FileSystemStorage(location=os.path.join(settings.MEDIA_ROOT, 'crop_images'))
        
        for key in request.FILES:
            image_file = request.FILES[key]
            # Generate unique filename
            filename = fs.save(image_file.name, image_file)
            uploaded_url = f'/media/crop_images/{filename}'
            uploaded_urls.append(uploaded_url)
        
        return JsonResponse({'image_urls': uploaded_urls})
    
    return JsonResponse({'error': 'No files uploaded'}, status=400)

# Update your save_crop function to handle images properly
@api_view(["POST"])
@parser_classes([MultiPartParser, FormParser])
def save_crop(request):
    try:
        cropName = request.data.get("cropName")
        location = request.data.get("location")
        quantity = request.data.get("quantity")
        priceByAI = request.data.get("priceByAI")
        grade = request.data.get("grade")
        finalAmount = request.data.get("finalAmount")

        # Save main crop entry
        crop = CropEntry.objects.create(
            cropName=cropName,
            location=location,
            quantity=quantity,
            priceByAI=priceByAI,
            grade=grade,
            finalAmount=finalAmount,
        )

        # Save images
        images = request.FILES.getlist("images")
        for img in images[:5]:  # Max 5
            CropImage.objects.create(crop=crop, image=img)

        return Response({"message": "Crop saved successfully"}, status=status.HTTP_201_CREATED)

    except Exception as e:
        return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)



from django.core.files.storage import FileSystemStorage
import os
from django.conf import settings
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt

@csrf_exempt
def upload_images(request):
    """
    Handle image uploads for marketplace products
    """
    if request.method == 'POST' and request.FILES:
        try:
            uploaded_urls = []
            
            # Ensure the crop_images directory exists
            upload_dir = os.path.join(settings.MEDIA_ROOT, 'crop_images')
            os.makedirs(upload_dir, exist_ok=True)
            
            fs = FileSystemStorage(location=upload_dir)
            
            # Handle multiple files
            files = request.FILES.getlist('images')  # Changed from iterating through keys
            
            if not files:
                return JsonResponse({'error': 'No files uploaded'}, status=400)
                
            for image_file in files:
                if image_file:
                    # Generate unique filename
                    import uuid
                    file_extension = os.path.splitext(image_file.name)[1]
                    unique_filename = f"{uuid.uuid4().hex}{file_extension}"
                    
                    # Save file
                    filename = fs.save(unique_filename, image_file)
                    uploaded_url = f"/media/crop_images/{filename}"
                    uploaded_urls.append(uploaded_url)
            
            return JsonResponse({
                'success': True,
                'message': f'Successfully uploaded {len(uploaded_urls)} images',
                'image_urls': uploaded_urls
            })
            
        except Exception as e:
            return JsonResponse({
                'success': False,
                'error': str(e)
            }, status=500)
    
    return JsonResponse({
        'success': False,
        'error': 'No files uploaded or invalid method'
    }, status=400)        


from django.contrib.auth import get_user_model
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.conf import settings
from django.utils import timezone
import uuid
import razorpay

from .models import Order, OrderItem
from .serializers import OrderSerializer

User = get_user_model()

razorpay_client = razorpay.Client(auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET))


class OrderViewSet(viewsets.ModelViewSet):
    serializer_class = OrderSerializer
    permission_classes = [IsAuthenticated]

    def get_permissions(self):
        """Allow order creation without auth (guest checkout)."""
        if self.action == 'create':
            return []
        return [IsAuthenticated()]

    def get_queryset(self):
        if self.request.user.is_authenticated:
            return Order.objects.filter(user=self.request.user)
        return Order.objects.none()

    def create(self, request, *args, **kwargs):
        """
        Creates a backend order FIRST.
        Items → stored
        Totals → stored
        Address → stored
        Payment pending until Razorpay verification
        """

        user_id = request.data.get("user_id")
        if not user_id and request.user.is_authenticated:
            user_id = request.user.id

        if not user_id:
            return Response({"error": "User ID required"}, status=400)

        try:
            user = User.objects.get(id=user_id)
        except User.DoesNotExist:
            return Response({"error": "User does not exist"}, status=404)

        # Generate Backend Order ID
        order_id = f"ORD-{timezone.now().strftime('%Y%m%d')}-{uuid.uuid4().hex[:8].upper()}"

        order = Order.objects.create(
            user=user,
            order_id=order_id,
            status="pending",
            payment_method=request.data.get("payment_method", "Online"),
            shipping_address=request.data.get("shipping_address", {}),
            subtotal=request.data.get("total_amount", 0),
            tax_amount=0,
            shipping_charge=0,
            discount_amount=request.data.get("discount_amount", 0),
            total_amount=request.data.get("total_amount", 0),
            payment_status="pending",
        )

        # Save order items
        for item in request.data.get("items", []):
            OrderItem.objects.create(
                order=order,
                product_id=item.get("product_id"),
                product_name=item.get("name"),
                quantity=item.get("quantity"),
                unit_price=item.get("price"),
                discount=item.get("discount", 0),
                total_price=item.get("price") * item.get("quantity"),
                image_url=item.get("image"),
            )

        return Response({"order_id": order.order_id, "id": order.id}, status=201)

    @action(detail=True, methods=['patch'])
    def update_status(self, request, pk=None):
        """Update order status (COD = pending/confirmed)."""
        order = self.get_object()
        new_status = request.data.get("status")

        if new_status not in dict(Order.STATUS_CHOICES):
            return Response({"error": "Invalid status"}, status=400)

        order.status = new_status
        order.save()
        return Response({"message": "Status updated"})

    @action(detail=True, methods=['post'])
    def verify_payment(self, request, pk=None):
        """
        Razorpay → After successful payment
        Update order status + payment info
        """
        order = self.get_object()

        payment_id = request.data.get("razorpay_payment_id")
        razorpay_order_id = request.data.get("razorpay_order_id")

        order.payment_status = "completed"
        order.status = "confirmed"
        order.payment_id = payment_id
        order.razorpay_order_id = razorpay_order_id
        order.save()

        return Response({"success": True, "order_id": order.order_id})


class PaymentViewSet(viewsets.ViewSet):
    permission_classes = []   # Allow unauth access (because checkout runs before login session refresh)

    @action(detail=False, methods=['post'])
    def create_order(self, request):
        """
        Create Razorpay order.
        amount is passed in RUPEES → convert to paise
        """
        order_amount_rupees = request.data.get("amount")
        backend_order_id = request.data.get("order_id")

        amount_paise = int(float(order_amount_rupees) * 100)

        razorpay_order = razorpay_client.order.create({
            "amount": amount_paise,
            "currency": "INR",
            "payment_capture": 1,
            "notes": {"backend_order_id": backend_order_id},
        })

        return Response({
            "id": razorpay_order["id"],
            "amount": razorpay_order["amount"],
            "currency": "INR"
        })

    @action(detail=False, methods=['post'])
    def verify(self, request):
        """
        Verify Razorpay payment signature
        """
        data = request.data

        params_dict = {
            "razorpay_order_id": data.get("razorpay_order_id"),
            "razorpay_payment_id": data.get("razorpay_payment_id"),
            "razorpay_signature": data.get("razorpay_signature"),
        }

        try:
            razorpay_client.utility.verify_payment_signature(params_dict)

            order_id = data.get("order_id")
            try:
                order = Order.objects.get(order_id=order_id)
                order.status = "confirmed"
                order.payment_status = "completed"
                order.payment_id = data.get("razorpay_payment_id")
                order.save()
            except Order.DoesNotExist:
                pass

            return Response({"success": True})

        except Exception as e:
            return Response({"success": False, "message": str(e)}, status=400)
