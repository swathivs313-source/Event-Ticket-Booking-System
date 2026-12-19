from datetime import timedelta

import pytest
from django.utils import timezone

from bookings.models import Booking


def cancel_url(booking_id):
    return f"/api/bookings/{booking_id}/cancel"


@pytest.fixture
def booking(user, make_event):
    """A confirmed booking of 3 tickets; the event has 7 seats left."""
    event = make_event(seats_available=7)
    return Booking.objects.create(user=user, event=event, tickets=3, total_price=1500)


@pytest.mark.django_db
class TestCancelBooking:
    def test_owner_can_cancel_and_seats_are_returned(self, user_client, booking):
        response = user_client.post(cancel_url(booking.pk))

        assert response.status_code == 200
        assert response.data["status"] == "cancelled"
        booking.refresh_from_db()
        booking.event.refresh_from_db()
        assert booking.status == "cancelled"
        assert booking.cancelled_at is not None
        assert booking.event.seats_available == 10

    def test_other_user_cannot_cancel(self, other_client, booking):
        response = other_client.post(cancel_url(booking.pk))

        assert response.status_code == 403
        booking.refresh_from_db()
        booking.event.refresh_from_db()
        assert booking.status == "confirmed"
        assert booking.event.seats_available == 7

    def test_even_admins_cannot_cancel_someone_elses_booking(self, admin_client, booking):
        assert admin_client.post(cancel_url(booking.pk)).status_code == 403

    def test_cannot_cancel_twice_and_seats_are_not_returned_twice(self, user_client, booking):
        user_client.post(cancel_url(booking.pk))

        second = user_client.post(cancel_url(booking.pk))

        assert second.status_code == 409
        assert "already been cancelled" in second.data["detail"]
        booking.event.refresh_from_db()
        assert booking.event.seats_available == 10

    def test_cannot_cancel_after_event_has_started(self, user_client, user, make_event):
        event = make_event(starts_at=timezone.now() - timedelta(minutes=5), seats_available=7)
        booking = Booking.objects.create(user=user, event=event, tickets=3, total_price=1500)

        response = user_client.post(cancel_url(booking.pk))

        assert response.status_code == 400
        booking.refresh_from_db()
        event.refresh_from_db()
        assert booking.status == "confirmed"
        assert event.seats_available == 7

    def test_unknown_booking_returns_404(self, user_client):
        assert user_client.post(cancel_url(9999)).status_code == 404

    def test_requires_authentication(self, api_client, booking):
        assert api_client.post(cancel_url(booking.pk)).status_code == 401

    def test_cancelled_seats_can_be_booked_again(self, user_client, other_client, booking):
        user_client.post(cancel_url(booking.pk))

        response = other_client.post(f"/api/events/{booking.event_id}/book", {"tickets": 10}, format="json")

        assert response.status_code == 201
