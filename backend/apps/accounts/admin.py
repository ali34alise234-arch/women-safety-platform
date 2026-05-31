from django.contrib import admin
from .models import User

@admin.register(User)
class UserAdmin(admin.ModelAdmin):
    list_display = ("email", "name", "phone", "is_verified", "is_staff", "created_at")
    list_filter = ("is_verified", "is_staff")
    search_fields = ("email", "name", "phone")
