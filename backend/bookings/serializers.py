"""Serializers for bookings."""
from rest_framework import serializers

from events.models import Event

from .models import Booking


class BookRequestSerializer(serializers.Serializer):
    """Validates the body of POST /events/:id/book -> {"tickets": 2}."""

    tickets = serializers.IntegerField(
        min_value=1,
        error_messages={
            "required": "Please provide the number of tickets.",
            "invalid": "Number of tickets must be a whole number.",
            "min_value": "Number of tickets must be at least 1.",
        },
    )


class EventSummarySerializer(serializers.ModelSerializer):
    class Meta:
        model = Event
        fields = ("id", "code", "name", "venue", "category", "starts_at")


class BookingSerializer(serializers.ModelSerializer):
    event = EventSummarySerializer(read_only=True)
    can_cancel = serializers.BooleanField(source="can_be_cancelled", read_only=True)

    class Meta:
        model = Booking
        fields = ("id", "event", "tickets", "total_price", "status", "booked_at", "cancelled_at", "can_cancel")
