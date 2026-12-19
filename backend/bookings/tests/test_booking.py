from datetime import timedelta
from decimal import Decimal

import pytest
from django.utils import timezone

from bookings.models import Booking


def book_url(event_id):
    return f"/api/events/{event_id}/book"


@pytest.mark.django_db
class TestBookTickets:
    def test_booking_decreases_available_seats(self, user_client, make_event):
        event = make_event(seats_available=10)

        response = user_client.post(book_url(event.pk), {"tickets": 3}, format="json")

        assert response.status_code == 201
        event.refresh_from_db()
        assert event.seats_available == 7

    def test_booking_record_is_stored_with_all_required_data(self, user_client, user, make_event):
        event = make_event(ticket_price=Decimal("250.50"))

        response = user_client.post(book_url(event.pk), {"tickets": 2}, format="json")

        booking = Booking.objects.get()
        assert booking.user == user
        assert booking.event == event
        assert booking.tickets == 2
        assert booking.total_price == Decimal("501.00")
        assert booking.booked_at is not None
        assert booking.status == "confirmed"
        assert response.data["status"] == "confirmed"
        assert Decimal(response.data["total_price"]) == Decimal("501.00")

    def test_total_price_is_frozen_at_booking_time(self, user_client, make_event):
        event = make_event(ticket_price=Decimal("100.00"))
        user_client.post(book_url(event.pk), {"tickets": 2}, format="json")

        event.ticket_price = Decimal("999.00")
        event.save()

        assert Booking.objects.get().total_price == Decimal("200.00")

    def test_can_book_exactly_all_remaining_seats(self, user_client, make_event):
        event = make_event(seats_available=4)

        assert user_client.post(book_url(event.pk), {"tickets": 4}, format="json").status_code == 201
        event.refresh_from_db()
        assert event.seats_available == 0

    @pytest.mark.parametrize("bad_value", [0, -1, 1.5, "two", None, True, [], ""])
    def test_rejects_invalid_ticket_counts_without_changing_seats(self, user_client, make_event, bad_value):
        event = make_event(seats_available=10)

        response = user_client.post(book_url(event.pk), {"tickets": bad_value}, format="json")

        assert response.status_code == 400
        event.refresh_from_db()
        assert event.seats_available == 10
        assert Booking.objects.count() == 0

    def test_missing_tickets_field_is_rejected(self, user_client, make_event):
        event = make_event()

        assert user_client.post(book_url(event.pk), {}, format="json").status_code == 400

    def test_rejects_more_tickets_than_seats_with_clear_message(self, user_client, make_event):
        event = make_event(seats_available=3)

        response = user_client.post(book_url(event.pk), {"tickets": 4}, format="json")

        assert response.status_code == 400
        assert "Only 3 seat(s) available" in response.data["detail"]
        event.refresh_from_db()
        assert event.seats_available == 3
        assert Booking.objects.count() == 0

    def test_sold_out_event_cannot_be_booked(self, user_client, make_event):
        event = make_event(seats_available=0)

        response = user_client.post(book_url(event.pk), {"tickets": 1}, format="json")

        assert response.status_code == 400
        assert "sold out" in response.data["detail"]

    def test_past_event_cannot_be_booked(self, user_client, make_event):
        event = make_event(starts_at=timezone.now() - timedelta(minutes=1), seats_available=10)

        response = user_client.post(book_url(event.pk), {"tickets": 1}, format="json")

        assert response.status_code == 400
        assert "already started" in response.data["detail"]
        event.refresh_from_db()
        assert event.seats_available == 10

    def test_unknown_event_returns_404(self, user_client):
        assert user_client.post(book_url(9999), {"tickets": 1}, format="json").status_code == 404

    def test_requires_authentication(self, api_client, make_event):
        event = make_event()

        assert api_client.post(book_url(event.pk), {"tickets": 1}, format="json").status_code == 401

    def test_two_bookings_are_tracked_separately(self, user_client, make_event):
        event = make_event(seats_available=10)
        user_client.post(book_url(event.pk), {"tickets": 2}, format="json")
        user_client.post(book_url(event.pk), {"tickets": 3}, format="json")

        event.refresh_from_db()
        assert event.seats_available == 5
        assert Booking.objects.count() == 2
