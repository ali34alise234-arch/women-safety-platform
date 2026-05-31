import os
from django.conf import settings
from django.http import JsonResponse
from django.views.decorators.http import require_GET


@require_GET
def health_check(request):
    return JsonResponse(
        {
            "status": "ok",
            "service": "women-safety-platform",
            "environment": os.getenv("DJANGO_ENV", "production"),
            "debug": settings.DEBUG,
        },
        status=200,
    )
