from django.urls import path
from .views import IncidentListCreateView, IncidentDetailView

urlpatterns = [
    path("", IncidentListCreateView.as_view(), name="incidents-list-create"),
    path("<int:id>/", IncidentDetailView.as_view(), name="incidents-detail"),
]
