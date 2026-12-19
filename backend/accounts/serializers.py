"""Serializers for registration and login."""
import re

from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.validators import UnicodeUsernameValidator
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import IntegrityError
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

User = get_user_model()


def generate_username(email: str) -> str:
    """
    Build a unique username from the email's local part ("swathi.k@x.com" ->
    "swathi.k"; if taken, "swathi.k2", "swathi.k3", ...). People sign up with
    name + email, so they never have to invent a username.
    """
    local_part = email.split("@")[0]
    base = re.sub(r"[^\w.+-]", "", local_part)[:30] or "user"
    candidate, counter = base, 1
    while User.objects.filter(username__iexact=candidate).exists():
        counter += 1
        candidate = f"{base}{counter}"
    return candidate


class RegisterSerializer(serializers.ModelSerializer):
    """
    Creates a regular (never admin) account.

    Required: email, password. Optional: name (full name) and username - when
    no username is given one is generated from the email.
    """

    name = serializers.CharField(source="first_name", required=False, allow_blank=True, max_length=150)
    username = serializers.CharField(
        required=False, max_length=150, validators=[UnicodeUsernameValidator()]
    )
    email = serializers.EmailField(required=True, max_length=254)
    password = serializers.CharField(write_only=True, max_length=128)

    class Meta:
        model = User
        fields = ("id", "name", "username", "email", "password")

    def validate_name(self, value):
        return value.strip()

    def validate_email(self, value):
        email = value.strip().lower()
        if User.objects.filter(email__iexact=email).exists():
            raise serializers.ValidationError("An account with this email already exists. Try signing in instead.")
        return email

    def validate_username(self, value):
        username = value.strip()
        if User.objects.filter(username__iexact=username).exists():
            raise serializers.ValidationError("That username is already taken.")
        return username

    def validate(self, attrs):
        if not attrs.get("username"):
            attrs["username"] = generate_username(attrs["email"])
        # Validate the password against the person's own details too, so
        # "rahul12345" is rejected for the user "rahul12345".
        candidate = User(username=attrs["username"], email=attrs["email"], first_name=attrs.get("first_name", ""))
        try:
            validate_password(attrs["password"], user=candidate)
        except DjangoValidationError as exc:
            raise serializers.ValidationError({"password": list(exc.messages)})
        return attrs

    def create(self, validated_data):
        try:
            return User.objects.create_user(**validated_data)  # hashes the password
        except IntegrityError:
            # Two people raced for the same email/username; the DB constraint caught it.
            raise serializers.ValidationError({"email": ["That email or username was just taken. Please try again."]})


class LoginSerializer(TokenObtainPairSerializer):
    """
    JWT login. The `username` field accepts a username **or an email address**
    (case-insensitive) and the response includes user info for the frontend.
    """

    def validate(self, attrs):
        attrs[self.username_field] = self._resolve_username(attrs.get(self.username_field, ""))
        data = super().validate(attrs)
        user = self.user
        data["user"] = {
            "id": user.id,
            "username": user.username,
            "name": user.display_name,
            "email": user.email,
            "is_admin": user.is_staff,
        }
        return data

    @staticmethod
    def _resolve_username(identifier: str) -> str:
        """Map an email / differently-cased username to the stored username."""
        identifier = (identifier or "").strip()
        user = None
        if "@" in identifier:
            user = User.objects.filter(email__iexact=identifier).first()
        if user is None:
            user = User.objects.filter(username__iexact=identifier).first()
        # Unknown identifiers fall through unchanged, so the normal generic 401 is returned.
        return user.username if user else identifier
