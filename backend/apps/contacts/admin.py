from django.contrib import admin
from .models import EmergencyContact

@admin.register(EmergencyContact)
class EmergencyContactAdmin(admin.ModelAdmin):
    list_display = ("name", "phone", "email", "whatsapp", "user", "created_at")
    search_fields = ("name", "phone", "email", "user__email")
