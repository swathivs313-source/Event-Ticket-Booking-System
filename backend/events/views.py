"""Event endpoints."""
from django.utils import timezone
from rest_framework import generics
from rest_framework.permissions import IsAdminUser, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .filters import EventFilter
from .models import Event
from .permissions import IsAdminOrReadOnly
from .serializers import AddSeatsSerializer, EventSerializer
from .services import add_seats


def visible_events(request):
    """
    Upcoming events for everyone. Admins may pass ?include_past=true to also
    see events that already started (used by the admin management screen).
    """
    queryset = Event.objects.all()
    wants_past = request.query_params.get("include_past", "").lower() == "true"
    if wants_past and request.user.is_staff:
        return queryset
    return queryset.filter(starts_at__gt=timezone.now())


class EventListCreateView(generics.ListCreateAPIView):
    """GET: upcoming events (filterable). POST: create an event (admin only)."""

    serializer_class = EventSerializer
    permission_classes = [IsAdminOrReadOnly]
    filterset_class = EventFilter

    def get_queryset(self):
        return visible_events(self.request)


class EventSearchView(generics.ListAPIView):
    """GET /events/search - same filters as the list, as a dedicated endpoint."""

    serializer_class = EventSerializer
    permission_classes = [IsAuthenticated]
    filterset_class = EventFilter

    def get_queryset(self):
        return visible_events(self.request)


class EventDetailView(generics.RetrieveUpdateDestroyAPIView):
    """GET: any user. PUT/PATCH/DELETE: admin only."""

    queryset = Event.objects.all()
    serializer_class = EventSerializer
    permission_classes = [IsAdminOrReadOnly]


class AddSeatsView(APIView):
    """POST /events/:id/add-seats  {"seats": 50}  (admin only)."""

    permission_classes = [IsAdminUser]

    def post(self, request, pk):
        serializer = AddSeatsSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        event = add_seats(event_id=pk, seats=serializer.validated_data["seats"])
        return Response(EventSerializer(event).data)
