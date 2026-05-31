from django.urls import re_path

from apps.alerts.consumers import MeshSignalingConsumer

websocket_urlpatterns = [
    re_path(r"ws/mesh/?$", MeshSignalingConsumer.as_asgi()),
]
