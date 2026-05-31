from .models import Incident

class IncidentService:
    @staticmethod
    def list_incidents(user):
        return Incident.objects.filter(user=user)

    @staticmethod
    def create_incident(user, validated_data):
        return Incident.objects.create(user=user, **validated_data)

    @staticmethod
    def update_incident(incident, validated_data):
        for key, value in validated_data.items():
            setattr(incident, key, value)
        incident.save()
        return incident
