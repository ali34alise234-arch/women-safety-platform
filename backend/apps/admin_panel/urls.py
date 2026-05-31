from django.urls import path
from .views import AdminAnalyticsView, AdminLogsView

urlpatterns = [
    path("analytics/", AdminAnalyticsView.as_view(), name="admin-analytics"),
    path("logs/", AdminLogsView.as_view(), name="admin-logs"),
]
