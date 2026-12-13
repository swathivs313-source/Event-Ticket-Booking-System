"""Create a demo admin, a demo user and sample events: `python manage.py seed_demo`."""
from datetime import timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.utils import timezone

from events.models import Event

SAMPLES = [
    ("CON-001", "Midnight Echoes Live", "Palace Grounds, Bengaluru", "concert", 6, 20, "1499.00", 250,
     "An open-air night of indie rock and electronic sets."),
    ("CON-002", "Sufi Nights with Rehana Khan", "Phoenix Marketcity Arena, Bengaluru", "concert", 12, 19, "999.00", 180,
     "An evening of qawwali and contemporary sufi fusion."),
    ("CNF-001", "DevSummit India 2027", "BIEC, Bengaluru", "conference", 21, 9, "3499.00", 400,
     "Two tracks on cloud, AI and developer tooling."),
    ("CNF-002", "Design Systems Day", "The Leela Convention Centre, Bengaluru", "conference", 35, 10, "2499.00", 120,
     "A one-day conference on building and scaling design systems."),
    ("SPT-001", "Bengaluru Derby: FC vs United", "Sree Kanteerava Stadium, Bengaluru", "sports", 9, 19, "799.00", 2000,
     "The season's biggest football fixture."),
    ("SPT-002", "Sunrise Half Marathon", "Cubbon Park, Bengaluru", "sports", 28, 5, "599.00", 800,
     "21 km through the city's greenest route."),
    ("THR-001", "The Last Train to Malgudi", "Ranga Shankara, Bengaluru", "theatre", 4, 19, "450.00", 40,
     "A new stage adaptation, 90 minutes without interval."),
    ("THR-002", "Improv Comedy Showcase", "Jagriti Theatre, Bengaluru", "theatre", 16, 20, "350.00", 3,
     "Four troupes, one stage, nothing scripted."),
]


class Command(BaseCommand):
    help = "Seed demo users and events (safe to run repeatedly)."

    def handle(self, *args, **options):
        User = get_user_model()
        if not User.objects.filter(username="admin").exists():
            User.objects.create_superuser("admin", "admin@example.com", "Admin@12345")
        if not User.objects.filter(username="demo").exists():
            User.objects.create_user("demo", "demo@example.com", "Demo@12345")

        base = timezone.now().replace(minute=0, second=0, microsecond=0)
        created = 0
        for code, name, venue, category, days, hour, price, seats, desc in SAMPLES:
            starts = (base + timedelta(days=days)).replace(hour=hour)
            _, was_created = Event.objects.get_or_create(
                code=code,
                defaults=dict(
                    name=name, venue=venue, category=category, description=desc,
                    starts_at=starts, ticket_price=Decimal(price), seats_available=seats,
                ),
            )
            created += was_created
        self.stdout.write(self.style.SUCCESS(
            f"Seeded {created} new event(s). Admin: admin / Admin@12345 - User: demo / Demo@12345"
        ))
