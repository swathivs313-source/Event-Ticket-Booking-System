"""
Booking business rules.

Both operations run inside a database transaction and lock the rows they
change (select_for_update) so two simultaneous requests cannot oversell seats
or return the same seats twice. (SQLite ignores row locks but serialises
writes; PostgreSQL enforces them.)
"""
from django.db import transaction
from django.utils import timezone

from config.exceptions import DomainError
from events.models import Event
from events.services import EventNotFound

from .models import Booking


class InvalidTicketCount(DomainError):
    default_message = "Number of tickets must be a whole number of at least 1."


class NotEnoughSeats(DomainError):
    pass


class EventAlreadyStarted(DomainError):
    default_message = "This event has already started."


class BookingNotFound(DomainError):
    status_code = 404
    default_message = "Booking not found."


class NotBookingOwner(DomainError):
    status_code = 403
    default_message = "You can only cancel your own bookings."


class BookingAlreadyCancelled(DomainError):
    status_code = 409
    default_message = "This booking has already been cancelled."


def book_tickets(user, event_id: int, tickets) -> Booking:
    """Reserve `tickets` seats for `user`; seats available drop by that amount."""
    if isinstance(tickets, bool) or not isinstance(tickets, int) or tickets < 1:
        raise InvalidTicketCount()

    with transaction.atomic():
        event = Event.objects.select_for_update().filter(pk=event_id).first()
        if event is None:
            raise EventNotFound()
        if event.has_started:
            raise EventAlreadyStarted("This event has already started and can no longer be booked.")
        if event.seats_available == 0:
            raise NotEnoughSeats("This event is sold out.")
        if tickets > event.seats_available:
            raise NotEnoughSeats(
                f"Only {event.seats_available} seat(s) available; you asked for {tickets}."
            )

        event.seats_available -= tickets
        event.save(update_fields=["seats_available"])
        return Booking.objects.create(
            user=user,
            event=event,
            tickets=tickets,
            total_price=event.ticket_price * tickets,  # price frozen at booking time
        )


def cancel_booking(user, booking_id: int) -> Booking:
    """Cancel `user`'s booking before the event starts and release its seats."""
    with transaction.atomic():
        booking = Booking.objects.select_for_update().filter(pk=booking_id).first()
        if booking is None:
            raise BookingNotFound()
        if booking.user_id != user.id:
            raise NotBookingOwner()
        if booking.status == Booking.Status.CANCELLED:
            raise BookingAlreadyCancelled()

        event = Event.objects.select_for_update().get(pk=booking.event_id)
        if event.has_started:
            raise EventAlreadyStarted("This event has already started; the booking can no longer be cancelled.")

        event.seats_available += booking.tickets
        event.save(update_fields=["seats_available"])
        booking.status = Booking.Status.CANCELLED
        booking.cancelled_at = timezone.now()
        booking.save(update_fields=["status", "cancelled_at"])
        booking.event = event
        return booking
