import re
from django.contrib.auth.backends import ModelBackend
from django.db.models import Q
from .models import User

PHONE_PATTERN = re.compile(r"\D+")

def normalize_phone(value):
    if value is None:
        return value
    return PHONE_PATTERN.sub("", str(value)).strip()

class EmailOrPhoneBackend(ModelBackend):
    def authenticate(self, request, username=None, password=None, **kwargs):
        identifier = username or kwargs.get("email")
        if identifier is None or password is None:
            return None
        identifier = str(identifier).strip()
        if "@" in identifier:
            lookup = Q(email__iexact=identifier.lower())
        else:
            normalized_phone = normalize_phone(identifier)
            if not normalized_phone:
                return None
            lookup = Q(phone=normalized_phone)
        try:
            user = User.objects.get(lookup)
        except User.DoesNotExist:
            return None
        if user.check_password(password) and self.user_can_authenticate(user):
            return user
        return None
