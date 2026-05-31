from django.contrib import admin
from .models import Incident

@admin.register(Incident)
class IncidentAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "status", "created_at")
    search_fields = ("user__email", "description")
    list_filter = ("status",)
