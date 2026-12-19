from datetime import timedelta

import pytest
from django.utils import timezone

from events.models import Event

LIST_URL = "/api/events"


def detail_url(event):
    return f"/api/events/{event.pk}"


@pytest.mark.django_db
class TestListEvents:
    def test_requires_authentication(self, api_client):
        assert api_client.get(LIST_URL).status_code == 401

    def test_lists_only_upcoming_events(self, user_client, make_event):
        upcoming = make_event(name="Future")
        make_event(name="Past", starts_at=timezone.now() - timedelta(hours=1))

        response = user_client.get(LIST_URL)

        assert [e["id"] for e in response.data] == [upcoming.id]

    def test_events_are_ordered_by_date(self, user_client, make_event):
        later = make_event(starts_at=timezone.now() + timedelta(days=9))
        sooner = make_event(starts_at=timezone.now() + timedelta(days=2))

        ids = [e["id"] for e in user_client.get(LIST_URL).data]

        assert ids == [sooner.id, later.id]

    def test_event_exposes_required_fields(self, user_client, make_event):
        make_event()
        event = user_client.get(LIST_URL).data[0]

        for field in ("id", "code", "name", "venue", "category", "starts_at", "ticket_price",
                      "seats_available", "has_started", "is_sold_out"):
            assert field in event

    def test_sold_out_flag(self, user_client, make_event):
        make_event(seats_available=0)

        assert user_client.get(LIST_URL).data[0]["is_sold_out"] is True

    def test_admin_can_include_past_events(self, admin_client, make_event):
        make_event(starts_at=timezone.now() - timedelta(days=1))

        assert len(admin_client.get(LIST_URL + "?include_past=true").data) == 1

    def test_regular_user_cannot_include_past_events(self, user_client, make_event):
        make_event(starts_at=timezone.now() - timedelta(days=1))

        assert user_client.get(LIST_URL + "?include_past=true").data == []


@pytest.mark.django_db
class TestCreateEvent:
    def test_admin_can_create_event(self, admin_client, event_payload):
        response = admin_client.post(LIST_URL, event_payload, format="json")

        assert response.status_code == 201
        assert Event.objects.filter(code="NEW001").exists()

    def test_regular_user_is_forbidden(self, user_client, event_payload):
        assert user_client.post(LIST_URL, event_payload, format="json").status_code == 403

    def test_anonymous_user_is_unauthorised(self, api_client, event_payload):
        assert api_client.post(LIST_URL, event_payload, format="json").status_code == 401

    def test_rejects_duplicate_event_code_with_clear_error(self, admin_client, make_event, event_payload):
        make_event(code="NEW001")

        response = admin_client.post(LIST_URL, event_payload, format="json")

        assert response.status_code == 400
        assert "already exists" in str(response.data["code"][0])
        assert Event.objects.count() == 1

    def test_event_code_uniqueness_ignores_case(self, admin_client, make_event, event_payload):
        make_event(code="NEW001")
        event_payload["code"] = "new001"

        assert admin_client.post(LIST_URL, event_payload, format="json").status_code == 400

    def test_code_is_normalised_to_uppercase(self, admin_client, event_payload):
        event_payload["code"] = "  abc-1 "
        response = admin_client.post(LIST_URL, event_payload, format="json")

        assert response.data["code"] == "ABC-1"

    def test_rejects_event_in_the_past(self, admin_client, event_payload):
        event_payload["starts_at"] = (timezone.now() - timedelta(days=1)).isoformat()

        assert admin_client.post(LIST_URL, event_payload, format="json").status_code == 400

    def test_rejects_negative_price(self, admin_client, event_payload):
        event_payload["ticket_price"] = "-5"

        assert admin_client.post(LIST_URL, event_payload, format="json").status_code == 400

    def test_rejects_negative_seats(self, admin_client, event_payload):
        event_payload["seats_available"] = -1

        assert admin_client.post(LIST_URL, event_payload, format="json").status_code == 400

    def test_rejects_unknown_category(self, admin_client, event_payload):
        event_payload["category"] = "circus"

        assert admin_client.post(LIST_URL, event_payload, format="json").status_code == 400

    def test_rejects_missing_required_fields(self, admin_client):
        response = admin_client.post(LIST_URL, {}, format="json")

        assert response.status_code == 400
        assert {"code", "name", "venue", "category", "starts_at", "ticket_price", "seats_available"} <= set(response.data)


@pytest.mark.django_db
class TestRetrieveUpdateDelete:
    def test_any_user_can_view_one_event(self, user_client, make_event):
        event = make_event()

        assert user_client.get(detail_url(event)).data["code"] == event.code

    def test_admin_can_update_event(self, admin_client, make_event, event_payload):
        event = make_event(code="OLD001")
        event_payload["code"] = "OLD001"
        event_payload["name"] = "Renamed"

        response = admin_client.put(detail_url(event), event_payload, format="json")

        assert response.status_code == 200
        event.refresh_from_db()
        assert event.name == "Renamed"

    def test_admin_can_partially_update_event(self, admin_client, make_event):
        event = make_event()

        response = admin_client.patch(detail_url(event), {"venue": "Arena"}, format="json")

        assert response.status_code == 200
        event.refresh_from_db()
        assert event.venue == "Arena"

    def test_update_rejects_code_used_by_another_event(self, admin_client, make_event):
        make_event(code="TAKEN")
        event = make_event(code="MINE")

        response = admin_client.patch(detail_url(event), {"code": "taken"}, format="json")

        assert response.status_code == 400
        assert "already exists" in str(response.data["code"][0])

    def test_update_may_keep_its_own_code(self, admin_client, make_event):
        event = make_event(code="MINE")

        assert admin_client.patch(detail_url(event), {"code": "MINE"}, format="json").status_code == 200

    def test_started_event_can_still_be_edited(self, admin_client, make_event):
        event = make_event(starts_at=timezone.now() - timedelta(hours=2))

        assert admin_client.patch(detail_url(event), {"venue": "New Hall"}, format="json").status_code == 200

    def test_regular_user_cannot_update(self, user_client, make_event):
        event = make_event()

        assert user_client.patch(detail_url(event), {"name": "Hacked"}, format="json").status_code == 403

    def test_admin_can_delete_event(self, admin_client, make_event):
        event = make_event()

        assert admin_client.delete(detail_url(event)).status_code == 204
        assert not Event.objects.filter(pk=event.pk).exists()

    def test_regular_user_cannot_delete(self, user_client, make_event):
        event = make_event()

        assert user_client.delete(detail_url(event)).status_code == 403
        assert Event.objects.filter(pk=event.pk).exists()

    def test_unknown_event_returns_404(self, admin_client):
        assert admin_client.delete("/api/events/9999").status_code == 404
