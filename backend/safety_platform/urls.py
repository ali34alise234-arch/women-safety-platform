from django.contrib import admin
from django.urls import path, include
from apps.accounts.views import RegisterView
from apps.alerts.views import SyncView, OfflineAlertsView, MeshSignalingView
from common.views import health_check

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/signup/", RegisterView.as_view(), name="api-signup"),
    path("api/auth/", include("apps.accounts.urls")),
    path("api/contacts/", include("apps.contacts.urls")),
    path("api/alerts/", include("apps.alerts.urls")),
    path("api/sync/", SyncView.as_view(), name="api-sync"),
    path("api/offline-alerts/", OfflineAlertsView.as_view(), name="api-offline-alerts"),
    path("api/mesh/", MeshSignalingView.as_view(), name="api-mesh"),
    path("api/incidents/", include("apps.incidents.urls")),
    path("api/admin/", include("apps.admin_panel.urls")),
    path("api/assistant/", include("apps.assistant.urls")),
    path("api/health/", health_check, name="api-health"),
]
