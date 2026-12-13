import pytest


def url(event_id):
    return f"/api/events/{event_id}/add-seats"


@pytest.mark.django_db
class TestAddSeats:
    def test_admin_adds_seats(self, admin_client, make_event):
        event = make_event(seats_available=10)

        response = admin_client.post(url(event.pk), {"seats": 50}, format="json")

        assert response.status_code == 200
        assert response.data["seats_available"] == 60
        event.refresh_from_db()
        assert event.seats_available == 60

    def test_adding_seats_revives_a_sold_out_event(self, admin_client, make_event):
        event = make_event(seats_available=0)

        response = admin_client.post(url(event.pk), {"seats": 5}, format="json")

        assert response.data["is_sold_out"] is False

    def test_regular_user_is_forbidden(self, user_client, make_event):
        event = make_event(seats_available=10)

        assert user_client.post(url(event.pk), {"seats": 5}, format="json").status_code == 403
        event.refresh_from_db()
        assert event.seats_available == 10

    def test_anonymous_user_is_unauthorised(self, api_client, make_event):
        event = make_event()

        assert api_client.post(url(event.pk), {"seats": 5}, format="json").status_code == 401

    @pytest.mark.parametrize("bad_value", [0, -3, 2.5, "many", None])
    def test_rejects_invalid_seat_counts_and_leaves_seats_unchanged(self, admin_client, make_event, bad_value):
        event = make_event(seats_available=10)

        response = admin_client.post(url(event.pk), {"seats": bad_value}, format="json")

        assert response.status_code == 400
        event.refresh_from_db()
        assert event.seats_available == 10

    def test_missing_seats_field_is_rejected(self, admin_client, make_event):
        event = make_event()

        assert admin_client.post(url(event.pk), {}, format="json").status_code == 400

    def test_unknown_event_returns_404(self, admin_client):
        assert admin_client.post(url(9999), {"seats": 5}, format="json").status_code == 404
