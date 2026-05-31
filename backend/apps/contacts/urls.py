from django.urls import path
from .views import (
    ContactListCreateView,
    ContactRetrieveUpdateDestroyView,
    LatestContactView,
    SaveContactView,
)

urlpatterns = [
    path("", ContactListCreateView.as_view(), name="contacts-list-create"),
    path("<int:id>/", ContactRetrieveUpdateDestroyView.as_view(), name="contacts-detail"),
    path("latest/", LatestContactView.as_view(), name="contacts-latest"),
    path("save-contact/", SaveContactView.as_view(), name="contacts-save-contact"),
    path("get-contact/", LatestContactView.as_view(), name="contacts-get-contact"),
]
