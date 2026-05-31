from django.db.models import Count, Q
from django.utils import timezone
from apps.accounts.models import User
from apps.alerts.models import Alert, EventLog

class AnalyticsService:
    @staticmethod
    def get_user_summary():
        total = User.objects.count()
        verified = User.objects.filter(is_verified=True).count()
        return {"total_users": total, "verified_users": verified}

    @staticmethod
    def get_alert_summary():
        return {
            "total_alerts": Alert.objects.count(),
            "successful_alerts": Alert.objects.filter(status="sent").count(),
            "failed_alerts": Alert.objects.filter(status="failed").count(),
        }

    @staticmethod
    def get_recent_logs(limit=50):
        return EventLog.objects.select_related("user").order_by("-timestamp")[:limit]

    @staticmethod
    def get_daily_alerts():
        now = timezone.now()
        last_week = now - timezone.timedelta(days=7)
        return (
            Alert.objects.filter(created_at__gte=last_week)
            .extra(select={"day": "date( created_at )"})
            .values("day")
            .annotate(count=Count("id"))
            .order_by("day")
        )
