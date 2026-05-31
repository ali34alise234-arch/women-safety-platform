from rest_framework import generics, permissions
from .models import Incident
from .serializers import IncidentSerializer
from .services import IncidentService

class IncidentListCreateView(generics.ListCreateAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = IncidentSerializer

    def get_queryset(self):
        return IncidentService.list_incidents(self.request.user)

    def perform_create(self, serializer):
        IncidentService.create_incident(self.request.user, serializer.validated_data)

class IncidentDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = IncidentSerializer
    lookup_field = "id"

    def get_queryset(self):
        return Incident.objects.filter(user=self.request.user)

    def perform_update(self, serializer):
        IncidentService.update_incident(self.get_object(), serializer.validated_data)
