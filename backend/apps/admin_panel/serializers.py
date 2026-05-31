from rest_framework import serializers

class UserSummarySerializer(serializers.Serializer):
    total_users = serializers.IntegerField()
    verified_users = serializers.IntegerField()

class AlertSummarySerializer(serializers.Serializer):
    total_alerts = serializers.IntegerField()
    successful_alerts = serializers.IntegerField()
    failed_alerts = serializers.IntegerField()

class EventLogSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    event_type = serializers.CharField()
    detail = serializers.CharField()
    timestamp = serializers.DateTimeField()
    user = serializers.CharField(allow_null=True)
