from django.shortcuts import render, redirect
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_POST
import os
from django.conf import settings
from django.core.files.storage import default_storage
from django.core.files.base import ContentFile
import uuid

def home(request):
    """Homepage view"""
    return render(request, 'home.html')

def result(request):
    """Result page view"""
    processed_image_url = request.GET.get('image')
    if not processed_image_url:
        return redirect('main:home')

    return render(request, 'result.html', {
        'processed_image_url': processed_image_url
    })

@csrf_exempt
@require_POST
def upload_image(request):
    """Handle image upload and background removal"""
    if 'image' not in request.FILES:
        return JsonResponse({'error': 'No image file provided'}, status=400)

    image_file = request.FILES['image']

    # Validate file type
    allowed_types = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
    if image_file.content_type not in allowed_types:
        return JsonResponse({'error': 'Invalid file type. Please upload a JPEG, PNG, or WebP image.'}, status=400)

    # Validate file size (max 10MB)
    if image_file.size > 10 * 1024 * 1024:
        return JsonResponse({'error': 'File too large. Maximum size is 10MB.'}, status=400)

    try:
        # Generate unique filename
        file_extension = os.path.splitext(image_file.name)[1]
        unique_filename = f"{uuid.uuid4()}{file_extension}"

        # Save original image
        file_path = os.path.join('uploads', unique_filename)
        saved_path = default_storage.save(file_path, ContentFile(image_file.read()))

        # For now, return the same image (in a real implementation, you'd process it here)
        # This is a placeholder - in production you'd integrate with a background removal API
        processed_image_url = default_storage.url(saved_path)

        # Return the URL for redirect
        return JsonResponse({
            'success': True,
            'redirect_url': f'/result/?image={processed_image_url}',
            'message': 'Image uploaded successfully. Background removal processing would happen here.'
        })

    except Exception as e:
        return JsonResponse({'error': f'Upload failed: {str(e)}'}, status=500)
