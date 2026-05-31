from django.contrib import admin
from .models import Alert, EventLog

@admin.register(Alert)
class AlertAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "status", "created_at")
    search_fields = ("user__email", "location", "message")
    list_filter = ("status",)

@admin.register(EventLog)
class EventLogAdmin(admin.ModelAdmin):
    list_display = ("event_type", "user", "timestamp")
    search_fields = ("detail", "user__email")
    list_filter = ("event_type",)
