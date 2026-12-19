"""Custom user model.

Defined up-front (Django's recommendation) so we can enforce real-world account
rules at the database level: one account per email address and one per username,
both compared case-insensitively ("Swathi@Gmail.com" == "swathi@gmail.com").
"""
from django.contrib.auth.models import AbstractUser
from django.db import models
from django.db.models.functions import Lower


class User(AbstractUser):
    # AbstractUser makes email optional; every real account needs one.
    email = models.EmailField("email address")

    class Meta(AbstractUser.Meta):
        constraints = [
            models.UniqueConstraint(Lower("email"), name="accounts_user_email_ci_unique"),
            models.UniqueConstraint(Lower("username"), name="accounts_user_username_ci_unique"),
        ]

    def save(self, *args, **kwargs):
        # Store emails in one canonical form so lookups and uniqueness are reliable.
        self.email = (self.email or "").strip().lower()
        super().save(*args, **kwargs)

    @property
    def display_name(self) -> str:
        """Full name when the person gave one, otherwise the username."""
        return self.get_full_name().strip() or self.username
