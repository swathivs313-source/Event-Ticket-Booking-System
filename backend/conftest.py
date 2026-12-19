"""Shared pytest fixtures."""
import itertools
from datetime import timedelta
from decimal import Decimal

import pytest
from django.core.cache import cache
from django.utils import timezone
from rest_framework.test import APIClient

from events.models import Event

PASSWORD = "Str0ngPass!234"


@pytest.fixture(autouse=True)
def _reset_throttle_counters():
    """Rate-limit counters live in the cache; start every test with a clean slate."""
    cache.clear()


@pytest.fixture
def api_client():
    return APIClient()


@pytest.fixture
def user(django_user_model):
    return django_user_model.objects.create_user("alice", "alice@example.com", PASSWORD)


@pytest.fixture
def other_user(django_user_model):
    return django_user_model.objects.create_user("bob", "bob@example.com", PASSWORD)


@pytest.fixture
def admin_user(django_user_model):
    return django_user_model.objects.create_user("boss", "boss@example.com", PASSWORD, is_staff=True)


def _client_for(account):
    client = APIClient()
    client.force_authenticate(user=account)
    return client


@pytest.fixture
def user_client(user):
    return _client_for(user)


@pytest.fixture
def other_client(other_user):
    return _client_for(other_user)


@pytest.fixture
def admin_client(admin_user):
    return _client_for(admin_user)


@pytest.fixture
def make_event(db):
    """Factory: make_event(seats_available=5, starts_at=...) with sensible defaults."""
    counter = itertools.count(1)

    def _make(**overrides):
        n = next(counter)
        values = {
            "code": f"EVT{n:03d}",
            "name": f"Event {n}",
            "venue": "Main Hall",
            "category": "concert",
            "starts_at": timezone.now() + timedelta(days=7),
            "ticket_price": Decimal("500.00"),
            "seats_available": 100,
        }
        values.update(overrides)
        return Event.objects.create(**values)

    return _make


@pytest.fixture
def event_payload():
    """A valid body for POST /api/events."""
    return {
        "code": "NEW001",
        "name": "Launch Party",
        "venue": "Rooftop Bar",
        "category": "concert",
        "starts_at": (timezone.now() + timedelta(days=10)).isoformat(),
        "ticket_price": "750.00",
        "seats_available": 60,
    }
