"""Booking endpoints."""
from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Booking
from .serializers import BookingSerializer, BookRequestSerializer
from .services import book_tickets, cancel_booking


class BookTicketsView(APIView):
    """POST /events/:id/book  {"tickets": 2}"""

    def post(self, request, pk):
        serializer = BookRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        booking = book_tickets(
            user=request.user, event_id=pk, tickets=serializer.validated_data["tickets"]
        )
        return Response(BookingSerializer(booking).data, status=status.HTTP_201_CREATED)


class MyBookingsView(generics.ListAPIView):
    """GET /bookings/me - the logged-in user's bookings, newest first."""

    serializer_class = BookingSerializer
    filter_backends = []  # no query-string filtering here

    def get_queryset(self):
        return Booking.objects.filter(user=self.request.user).select_related("event")


class CancelBookingView(APIView):
    """POST /bookings/:id/cancel"""

    def post(self, request, pk):
        booking = cancel_booking(user=request.user, booking_id=pk)
        return Response(BookingSerializer(booking).data)
