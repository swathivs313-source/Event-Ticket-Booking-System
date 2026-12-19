from datetime import timedelta

import pytest
from django.utils import timezone

from bookings.models import Booking

URL = "/api/bookings/me"


@pytest.mark.django_db
class TestMyBookings:
    def test_requires_authentication(self, api_client):
        assert api_client.get(URL).status_code == 401

    def test_returns_only_my_bookings(self, user_client, user, other_user, make_event):
        event = make_event()
        mine = Booking.objects.create(user=user, event=event, tickets=1, total_price=500)
        Booking.objects.create(user=other_user, event=event, tickets=2, total_price=1000)

        response = user_client.get(URL)

        assert [b["id"] for b in response.data] == [mine.id]

    def test_includes_event_details_and_booking_fields(self, user_client, user, make_event):
        event = make_event(name="Gig", venue="Hall X")
        Booking.objects.create(user=user, event=event, tickets=2, total_price=1000)

        booking = user_client.get(URL).data[0]

        assert booking["event"]["name"] == "Gig"
        assert booking["event"]["venue"] == "Hall X"
        assert booking["tickets"] == 2
        assert booking["status"] == "confirmed"
        assert "booked_at" in booking and "total_price" in booking

    def test_newest_booking_comes_first(self, user_client, user, make_event):
        event = make_event()
        first = Booking.objects.create(user=user, event=event, tickets=1, total_price=500)
        second = Booking.objects.create(user=user, event=event, tickets=1, total_price=500)

        assert [b["id"] for b in user_client.get(URL).data] == [second.id, first.id]

    def test_can_cancel_flag_reflects_status_and_event_time(self, user_client, user, make_event):
        future = make_event()
        started = make_event(starts_at=timezone.now() - timedelta(hours=1))
        cancellable = Booking.objects.create(user=user, event=future, tickets=1, total_price=1)
        cancelled = Booking.objects.create(user=user, event=future, tickets=1, total_price=1, status="cancelled")
        too_late = Booking.objects.create(user=user, event=started, tickets=1, total_price=1)

        flags = {b["id"]: b["can_cancel"] for b in user_client.get(URL).data}

        assert flags == {cancellable.id: True, cancelled.id: False, too_late.id: False}

    def test_empty_list_when_no_bookings(self, user_client):
        assert user_client.get(URL).data == []
