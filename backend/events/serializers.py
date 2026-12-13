"""Serializers for events."""
from django.utils import timezone
from rest_framework import serializers

from .models import Event


class EventSerializer(serializers.ModelSerializer):
    # `code` is declared explicitly so uniqueness can be checked case-insensitively.
    code = serializers.CharField(max_length=30)
    has_started = serializers.BooleanField(read_only=True)
    is_sold_out = serializers.BooleanField(read_only=True)

    class Meta:
        model = Event
        fields = (
            "id", "code", "name", "venue", "category", "description",
            "starts_at", "ticket_price", "seats_available",
            "has_started", "is_sold_out",
        )
        read_only_fields = ("id",)

    def validate_code(self, value):
        """Normalise the code and reject duplicates (also on update, excluding self)."""
        code = value.strip().upper()
        if not code:
            raise serializers.ValidationError("Event code cannot be blank.")
        clash = Event.objects.filter(code__iexact=code)
        if self.instance is not None:
            clash = clash.exclude(pk=self.instance.pk)
        if clash.exists():
            raise serializers.ValidationError("An event with this code already exists.")
        return code

    def validate_starts_at(self, value):
        """New events must be in the future (existing ones may be edited later)."""
        if self.instance is None and value <= timezone.now():
            raise serializers.ValidationError("Event date and time must be in the future.")
        return value


class AddSeatsSerializer(serializers.Serializer):
    seats = serializers.IntegerField(
        min_value=1,
        error_messages={
            "required": "Please provide the number of seats to add.",
            "invalid": "Seats must be a whole number.",
            "min_value": "Seats to add must be at least 1.",
        },
    )
