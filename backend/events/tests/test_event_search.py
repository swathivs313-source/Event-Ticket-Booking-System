from datetime import timedelta
from decimal import Decimal

import pytest
from django.utils import timezone

SEARCH_URL = "/api/events/search"


def codes(response):
    return sorted(e["code"] for e in response.data)


@pytest.fixture
def catalogue(make_event):
    now = timezone.now()
    make_event(code="A", name="Rock Revival", venue="Palace Grounds", category="concert",
               ticket_price=Decimal("1500"), starts_at=now + timedelta(days=3))
    make_event(code="B", name="Cloud Conf", venue="BIEC", category="conference",
               ticket_price=Decimal("3000"), starts_at=now + timedelta(days=10))
    make_event(code="C", name="City Derby", venue="Palace Stadium", category="sports",
               ticket_price=Decimal("800"), starts_at=now + timedelta(days=20))
    make_event(code="D", name="Old Show", venue="Old Hall", category="theatre",
               ticket_price=Decimal("400"), starts_at=now - timedelta(days=2))


@pytest.mark.django_db
class TestSearch:
    def test_requires_authentication(self, api_client):
        assert api_client.get(SEARCH_URL).status_code == 401

    def test_no_filters_returns_all_upcoming(self, user_client, catalogue):
        assert codes(user_client.get(SEARCH_URL)) == ["A", "B", "C"]

    def test_search_by_name_is_case_insensitive_partial(self, user_client, catalogue):
        assert codes(user_client.get(SEARCH_URL, {"name": "cloud"})) == ["B"]

    def test_search_by_venue(self, user_client, catalogue):
        assert codes(user_client.get(SEARCH_URL, {"venue": "palace"})) == ["A", "C"]

    def test_search_by_category(self, user_client, catalogue):
        assert codes(user_client.get(SEARCH_URL, {"category": "sports"})) == ["C"]

    def test_search_by_date_range(self, user_client, catalogue):
        start = (timezone.now() + timedelta(days=5)).date().isoformat()
        end = (timezone.now() + timedelta(days=15)).date().isoformat()

        assert codes(user_client.get(SEARCH_URL, {"date_from": start, "date_to": end})) == ["B"]

    def test_search_by_price_range(self, user_client, catalogue):
        assert codes(user_client.get(SEARCH_URL, {"min_price": 1000, "max_price": 2000})) == ["A"]

    def test_min_price_only(self, user_client, catalogue):
        assert codes(user_client.get(SEARCH_URL, {"min_price": 1500})) == ["A", "B"]

    def test_free_text_query_matches_name_venue_or_code(self, user_client, catalogue):
        assert codes(user_client.get(SEARCH_URL, {"q": "biec"})) == ["B"]
        assert codes(user_client.get(SEARCH_URL, {"q": "derby"})) == ["C"]

    def test_filters_combine(self, user_client, catalogue):
        response = user_client.get(SEARCH_URL, {"venue": "palace", "max_price": 1000})

        assert codes(response) == ["C"]

    def test_past_events_never_appear(self, user_client, catalogue):
        assert codes(user_client.get(SEARCH_URL, {"category": "theatre"})) == []

    def test_no_match_returns_empty_list(self, user_client, catalogue):
        response = user_client.get(SEARCH_URL, {"name": "zzz"})

        assert response.status_code == 200
        assert response.data == []

    def test_invalid_filter_value_is_a_clear_400(self, user_client, catalogue):
        assert user_client.get(SEARCH_URL, {"min_price": "cheap"}).status_code == 400
        assert user_client.get(SEARCH_URL, {"category": "circus"}).status_code == 400
        assert user_client.get(SEARCH_URL, {"date_from": "yesterday"}).status_code == 400

    def test_list_endpoint_accepts_the_same_filters(self, user_client, catalogue):
        assert codes(user_client.get("/api/events", {"category": "concert"})) == ["A"]
