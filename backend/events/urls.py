from django.urls import path

from .views import AddSeatsView, EventDetailView, EventListCreateView, EventSearchView

urlpatterns = [
    path("events", EventListCreateView.as_view(), name="event-list"),
    # "search" must come before the <int:pk> route.
    path("events/search", EventSearchView.as_view(), name="event-search"),
    path("events/<int:pk>", EventDetailView.as_view(), name="event-detail"),
    path("events/<int:pk>/add-seats", AddSeatsView.as_view(), name="event-add-seats"),
]
