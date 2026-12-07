import os
from datetime import datetime, timedelta

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from apps.accounts.models import OrganizerProfile, OrganizerStatus, Role, User
from apps.events.models import Event, EventCategory, EventStatus, TicketType

DEMO_ORGANIZER_EMAIL = "organizer@eventflow.local"
DEMO_ORGANIZATION_NAME = "Addis Live"
DEFAULT_MAX_PER_PURCHASE = 10

DEMO_EVENTS = [
    {
        "title": "Addis Music Festival 2026",
        "description": (
            "An unforgettable evening of Ethiopian sounds, live performances, and the energy of a city "
            "that knows how to celebrate. Join fellow music lovers for six hours of incredible sets, "
            "good food, and great company.\n\n"
            "From soulful acoustic sessions to a high-energy headline show, discover a line-up that "
            "brings homegrown talent and fresh sounds to one stage."
        ),
        "category": EventCategory.CONCERT,
        "venue": "Millennium Hall, Bole, Addis Ababa",
        "starts_at": "2026-12-19T17:00:00+03:00",
        "ends_at": "2026-12-19T23:00:00+03:00",
        "tickets": [("General admission", 1200, 500), ("VIP experience", 2500, 120)],
    },
    {
        "title": "Jazz Under the Stars",
        "description": (
            "An intimate evening of live jazz in a warmly lit cultural space, with local musicians "
            "moving from classic standards to new Ethio-jazz arrangements.\n\n"
            "Settle in at a table close to the stage, order something from the bar, and let the music "
            "carry the night."
        ),
        "category": EventCategory.CONCERT,
        "venue": "Fendika Cultural Center, Addis Ababa",
        "starts_at": "2026-12-11T19:00:00+03:00",
        "ends_at": "2026-12-11T22:30:00+03:00",
        "tickets": [("General admission", 650, 150), ("Front row", 900, 40)],
    },
    {
        "title": "Build Africa Summit",
        "description": (
            "A full day of talks, workshops, and founder panels on building products and companies "
            "across the continent.\n\n"
            "Meet the people shaping the next wave of African technology over lunch, coffee, and the "
            "networking lounge."
        ),
        "category": EventCategory.CONFERENCE,
        "venue": "Ethiopian Skylight Hotel, Addis Ababa",
        "starts_at": "2026-12-12T09:00:00+03:00",
        "ends_at": "2026-12-12T17:00:00+03:00",
        "tickets": [("Early bird", 900, 200), ("Standard pass", 1200, 300)],
    },
]


class Command(BaseCommand):
    help = "Create a demo organizer and published events for local development. Safe to run more than once."

    def handle(self, *args, **options):
        password = os.environ.get("DEMO_ORGANIZER_PASSWORD", "")
        if len(password) < 10:
            raise CommandError("Set DEMO_ORGANIZER_PASSWORD to at least 10 characters before seeding.")

        with transaction.atomic():
            profile = self._organizer_profile(password)
            for spec in DEMO_EVENTS:
                self._seed_event(profile, spec)

        self.stdout.write(self.style.SUCCESS(f"Seeded {len(DEMO_EVENTS)} published demo events."))

    def _organizer_profile(self, password: str) -> OrganizerProfile:
        user, created = User.objects.get_or_create(email=DEMO_ORGANIZER_EMAIL, defaults={"role": Role.ORGANIZER})
        if created:
            user.set_password(password)
            user.save(update_fields=["password"])

        profile, _ = OrganizerProfile.objects.get_or_create(
            user=user,
            defaults={"organization_name": DEMO_ORGANIZATION_NAME, "status": OrganizerStatus.APPROVED},
        )
        return profile

    def _seed_event(self, profile: OrganizerProfile, spec: dict) -> None:
        starts_at = datetime.fromisoformat(spec["starts_at"])
        event, _ = Event.objects.get_or_create(
            organizer=profile,
            title=spec["title"],
            defaults={
                "description": spec["description"],
                "category": spec["category"],
                "venue": spec["venue"],
                "starts_at": starts_at,
                "ends_at": datetime.fromisoformat(spec["ends_at"]),
                "status": EventStatus.PUBLISHED,
            },
        )

        sale_start = timezone.now() - timedelta(days=30)
        for name, price_etb, quantity in spec["tickets"]:
            TicketType.objects.get_or_create(
                event=event,
                name=name,
                defaults={
                    "price_minor": price_etb * 100,
                    "quantity_total": quantity,
                    "sale_start": sale_start,
                    "sale_end": starts_at,
                    "max_per_purchase": DEFAULT_MAX_PER_PURCHASE,
                },
            )
