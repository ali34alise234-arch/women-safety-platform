from rest_framework import views, response, permissions
from .services import AnalyticsService
from .serializers import UserSummarySerializer, AlertSummarySerializer, EventLogSerializer

class AdminAnalyticsView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user_summary = AnalyticsService.get_user_summary()
        alert_summary = AnalyticsService.get_alert_summary()
        daily_alerts = list(AnalyticsService.get_daily_alerts())
        return response.Response(
            {
                "users": user_summary,
                "alerts": alert_summary,
                "daily_alerts": daily_alerts,
            }
        )

class AdminLogsView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        logs = AnalyticsService.get_recent_logs()
        serialized = [
            {
                "id": log.id,
                "event_type": log.event_type,
                "detail": log.detail,
                "timestamp": log.timestamp,
                "user": log.user.email if log.user else None,
            }
            for log in logs
        ]
        return response.Response({"logs": serialized})
