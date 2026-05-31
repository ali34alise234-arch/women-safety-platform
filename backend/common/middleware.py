import logging
import time
from django.http import JsonResponse
from django.utils.deprecation import MiddlewareMixin
from django.conf import settings
from django.utils import timezone

REQUEST_COUNTS = {}

class SecurityHeadersMiddleware(MiddlewareMixin):
    def process_response(self, request, response):
        response["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response["X-Content-Type-Options"] = "nosniff"
        response["X-Frame-Options"] = "DENY"
        response["X-XSS-Protection"] = "1; mode=block"
        response["Permissions-Policy"] = "geolocation=(), microphone=()"
        return response

class RequestLoggingMiddleware(MiddlewareMixin):
    def process_request(self, request):
        request._start_time = time.time()

    def process_response(self, request, response):
        duration = (time.time() - getattr(request, "_start_time", time.time())) * 1000
        method = request.method
        path = request.path
        status_code = response.status_code
        print(f"[API] {method} {path} {status_code} {duration:.2f}ms")
        return response


class APIExceptionMiddleware(MiddlewareMixin):
    def process_exception(self, request, exception):
        logger = logging.getLogger(__name__)
        logger.exception("Unhandled exception in request %s %s", request.method, request.path)
        if request.path.startswith("/api/"):
            return JsonResponse(
                {"success": False, "message": "An unexpected server error occurred."},
                status=500,
            )
        return None


class SimpleRateLimitMiddleware(MiddlewareMixin):
    window = 60
    limit = 120

    def process_request(self, request):
        client_ip = request.META.get("REMOTE_ADDR", "anonymous")
        now = int(time.time())
        window_start = now - self.window
        counts = REQUEST_COUNTS.get(client_ip, [])
        counts = [timestamp for timestamp in counts if timestamp > window_start]
        counts.append(now)
        REQUEST_COUNTS[client_ip] = counts
        if len(counts) > self.limit:
            return JsonResponse({"detail": "Rate limit exceeded"}, status=429)
