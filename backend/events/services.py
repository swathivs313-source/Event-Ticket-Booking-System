"""Business logic for events that is more than plain CRUD."""
from django.db import transaction

from config.exceptions import DomainError

from .models import Event


class EventNotFound(DomainError):
    status_code = 404
    default_message = "Event not found."


@transaction.atomic
def add_seats(event_id: int, seats: int) -> Event:
    """Increase an event's available seats. The row is locked to avoid lost updates."""
    event = Event.objects.select_for_update().filter(pk=event_id).first()
    if event is None:
        raise EventNotFound()
    event.seats_available += seats
    event.save(update_fields=["seats_available"])
    return event
