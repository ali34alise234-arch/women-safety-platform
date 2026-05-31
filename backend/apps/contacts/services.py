from django.contrib.auth import get_user_model
from .models import EmergencyContact

User = get_user_model()

class ContactService:
    @staticmethod
    def resolve_platform_user(validated_data):
        email = validated_data.get("email")
        phone = validated_data.get("phone")

        if email:
            user = User.objects.filter(email__iexact=email).first()
            if user:
                return user
        if phone:
            user = User.objects.filter(phone=phone).first()
            if user:
                return user
        return None

    @staticmethod
    def create_contact(user, validated_data):
        contact_user = ContactService.resolve_platform_user(validated_data)
        if contact_user:
            validated_data["contact_user"] = contact_user
        return EmergencyContact.objects.create(user=user, **validated_data)

    @staticmethod
    def list_contacts(user):
        # return most recently updated/created contacts first so frontends pick latest
        return EmergencyContact.objects.filter(user=user).order_by("-updated_at", "-created_at")

    @staticmethod
    def update_contact(contact, validated_data):
        contact_user = ContactService.resolve_platform_user(validated_data)
        if contact_user:
            validated_data["contact_user"] = contact_user

        for attr, value in validated_data.items():
            setattr(contact, attr, value)
        contact.save()
        return contact

    @staticmethod
    def delete_contact(contact):
        contact.delete()
