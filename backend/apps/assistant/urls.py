from django.urls import path
from .views import ChatView, ClearView

urlpatterns = [
    path("chat/", ChatView.as_view(), name="assistant-chat"),
    path("clear/", ClearView.as_view(), name="assistant-clear"),
]
