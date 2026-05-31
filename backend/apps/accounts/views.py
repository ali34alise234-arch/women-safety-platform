import logging
from django.db import IntegrityError
from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework_simplejwt.tokens import RefreshToken
from .serializers import (
    UserRegistrationSerializer,
    LoginSerializer,
    UserSerializer,
    ThemeSerializer,
)
from .services import AccountService

logger = logging.getLogger(__name__)


def flatten_serializer_errors(errors):
    if isinstance(errors, dict):
        messages = []
        for field, detail in errors.items():
            if isinstance(detail, list):
                messages.extend(str(item) for item in detail)
            else:
                messages.append(str(detail))
        return " ".join(messages)
    if isinstance(errors, list):
        return " ".join(str(item) for item in errors)
    return str(errors)


class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        safe_payload = {k: v for k, v in request.data.items() if k != "password"}
        logger.debug("Signup request data: %s", safe_payload)
        serializer = UserRegistrationSerializer(data=request.data)
        if not serializer.is_valid():
            message = flatten_serializer_errors(serializer.errors)
            logger.warning("Signup validation failed: %s | payload=%s", message, safe_payload)
            return Response({"success": False, "message": message}, status=status.HTTP_400_BAD_REQUEST)

        try:
            user = AccountService.register_user(serializer.validated_data)
        except IntegrityError as exc:
            logger.warning("Signup failed with integrity error: %s | payload=%s", exc, safe_payload, exc_info=True)
            if "unique" in str(exc).lower() or "email" in str(exc).lower():
                return Response({"success": False, "message": "Email already exists"}, status=status.HTTP_400_BAD_REQUEST)
            return Response({"success": False, "message": "Unable to create account"}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as exc:
            logger.exception("Signup failed unexpectedly: %s | payload=%s", exc, safe_payload)
            return Response(
                {"success": False, "message": "An unexpected error occurred. Please try again later."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        return Response({"success": True, "message": "Account created successfully"}, status=status.HTTP_201_CREATED)

class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data["user"]
        refresh = RefreshToken.for_user(user)
        return Response({
            "access": str(refresh.access_token),
            "refresh": str(refresh),
            "user": UserSerializer(user).data,
        })

class CurrentUserView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(UserSerializer(request.user).data)

class ThemeUpdateView(APIView):
    permission_classes = [IsAuthenticated]

    def patch(self, request):
        serializer = ThemeSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        request.user.theme = serializer.validated_data["theme"]
        request.user.save(update_fields=["theme"])
        return Response({"theme": request.user.theme})
