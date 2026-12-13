"""Booking model."""
from django.conf import settings
from django.db import models
from django.db.models import Q
from django.utils import timezone

from events.models import Event


class Booking(models.Model):
    class Status(models.TextChoices):
        CONFIRMED = "confirmed", "Confirmed"
        CANCELLED = "cancelled", "Cancelled"

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="bookings")
    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name="bookings")
    tickets = models.PositiveIntegerField()
    # Snapshot: ticket price at the time of booking x number of tickets.
    total_price = models.DecimalField(max_digits=12, decimal_places=2)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.CONFIRMED)
    booked_at = models.DateTimeField(auto_now_add=True)
    cancelled_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-booked_at", "-id"]
        constraints = [
            models.CheckConstraint(condition=Q(tickets__gte=1), name="booking_tickets_at_least_one"),
        ]

    def __str__(self):
        return f"Booking {self.pk}: {self.user} x{self.tickets} for {self.event.code}"

    @property
    def can_be_cancelled(self) -> bool:
        """Cancellable only while confirmed and before the event starts."""
        return self.status == self.Status.CONFIRMED and self.event.starts_at > timezone.now()
