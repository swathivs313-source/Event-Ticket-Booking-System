import pytest
from django.core.management import call_command

from events.models import Event


@pytest.mark.django_db
def test_seed_demo_is_idempotent():
    call_command("seed_demo")
    first_count = Event.objects.count()
    call_command("seed_demo")

    assert first_count == 8
    assert Event.objects.count() == first_count


@pytest.mark.django_db
def test_event_string_representation(make_event):
    event = make_event(code="X1", name="Gig")

    assert str(event) == "X1 - Gig"
