from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from .models import EmergencyContact
from .serializers import EmergencyContactSerializer
from .services import ContactService

class ContactListCreateView(generics.ListCreateAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = EmergencyContactSerializer

    def get_queryset(self):
        return ContactService.list_contacts(self.request.user)

    def perform_create(self, serializer):
        contact = ContactService.create_contact(self.request.user, serializer.validated_data)
        serializer.instance = contact

class ContactRetrieveUpdateDestroyView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = EmergencyContactSerializer
    lookup_field = "id"

    def get_queryset(self):
        return EmergencyContact.objects.filter(user=self.request.user)

    def perform_update(self, serializer):
        ContactService.update_contact(self.get_object(), serializer.validated_data)

    def perform_destroy(self, instance):
        ContactService.delete_contact(instance)

class LatestContactView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        contact = EmergencyContact.objects.filter(user=request.user).order_by("-updated_at", "-created_at").first()
        if not contact:
            return Response({"detail": "No emergency contact configured."}, status=status.HTTP_404_NOT_FOUND)
        return Response(EmergencyContactSerializer(contact).data, status=status.HTTP_200_OK)

class SaveContactView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = EmergencyContactSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        contact = ContactService.create_contact(request.user, serializer.validated_data)
        return Response(EmergencyContactSerializer(contact).data, status=status.HTTP_201_CREATED)
