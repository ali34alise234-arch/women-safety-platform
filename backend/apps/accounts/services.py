import logging
from django.db import transaction
from django.contrib.auth import authenticate
from .models import User

logger = logging.getLogger(__name__)

class AccountService:
    @staticmethod
    def register_user(validated_data):
        with transaction.atomic():
            user = User.objects.create_user(**validated_data)
            user.is_verified = True
            user.save()
        return user

    @staticmethod
    def authenticate_user(email, password):
        user = authenticate(email=email, password=password)
        return user
