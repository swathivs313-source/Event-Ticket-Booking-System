import pytest
from django.contrib.auth import get_user_model
from django.db import IntegrityError, transaction
from rest_framework.test import APIClient

User = get_user_model()

REGISTER_URL = "/api/auth/register"
LOGIN_URL = "/api/auth/login"
PASSWORD = "Str0ngPass!234"


def login(client, identifier, password=PASSWORD):
    return client.post(LOGIN_URL, {"username": identifier, "password": password}, format="json")


@pytest.fixture
def valid_payload():
    return {"username": "carol", "email": "carol@example.com", "password": PASSWORD}


@pytest.fixture
def signup_payload():
    """What the web form sends: name + email + password (no username)."""
    return {"name": "Swathi Kumar", "email": "Swathi.K@Example.com", "password": PASSWORD}


@pytest.mark.django_db
class TestRegister:
    def test_registers_a_new_user(self, api_client, valid_payload):
        response = api_client.post(REGISTER_URL, valid_payload, format="json")

        assert response.status_code == 201
        assert response.data["username"] == "carol"
        assert User.objects.filter(username="carol").exists()

    def test_signup_with_name_email_and_password_only(self, api_client, signup_payload):
        response = api_client.post(REGISTER_URL, signup_payload, format="json")

        assert response.status_code == 201
        user = User.objects.get(email="swathi.k@example.com")
        assert user.first_name == "Swathi Kumar"
        assert user.username == "swathi.k"  # generated from the email
        assert response.data["name"] == "Swathi Kumar"

    def test_full_name_with_spaces_is_fine_as_name(self, api_client, signup_payload):
        assert api_client.post(REGISTER_URL, signup_payload, format="json").status_code == 201

    def test_generated_usernames_are_unique(self, api_client, signup_payload):
        api_client.post(REGISTER_URL, signup_payload, format="json")
        other = {**signup_payload, "email": "swathi.k@other.org"}

        response = api_client.post(REGISTER_URL, other, format="json")

        assert response.status_code == 201
        assert response.data["username"] == "swathi.k2"

    def test_password_is_never_returned(self, api_client, valid_payload):
        response = api_client.post(REGISTER_URL, valid_payload, format="json")

        assert "password" not in response.data

    def test_password_is_hashed_in_database(self, api_client, valid_payload):
        api_client.post(REGISTER_URL, valid_payload, format="json")

        assert User.objects.get(username="carol").password != valid_payload["password"]

    def test_email_is_stored_lowercase(self, api_client, signup_payload):
        api_client.post(REGISTER_URL, signup_payload, format="json")

        assert User.objects.get().email == "swathi.k@example.com"

    def test_rejects_duplicate_username(self, api_client, valid_payload):
        api_client.post(REGISTER_URL, valid_payload, format="json")
        response = api_client.post(REGISTER_URL, valid_payload, format="json")

        assert response.status_code == 400
        assert "username" in response.data

    def test_rejects_duplicate_email_with_clear_message(self, api_client, valid_payload):
        api_client.post(REGISTER_URL, valid_payload, format="json")
        again = {**valid_payload, "username": "carol2"}

        response = api_client.post(REGISTER_URL, again, format="json")

        assert response.status_code == 400
        assert "already exists" in response.data["email"][0]
        assert User.objects.count() == 1

    def test_email_uniqueness_ignores_case(self, api_client, valid_payload):
        api_client.post(REGISTER_URL, valid_payload, format="json")
        again = {**valid_payload, "username": "carol2", "email": "CAROL@Example.COM"}

        assert api_client.post(REGISTER_URL, again, format="json").status_code == 400

    def test_username_uniqueness_ignores_case(self, api_client, valid_payload):
        api_client.post(REGISTER_URL, valid_payload, format="json")
        again = {**valid_payload, "username": "CAROL", "email": "other@example.com"}

        response = api_client.post(REGISTER_URL, again, format="json")

        assert response.status_code == 400
        assert "taken" in response.data["username"][0]

    def test_rejects_invalid_username_characters(self, api_client, valid_payload):
        valid_payload["username"] = "Carol Smith"

        response = api_client.post(REGISTER_URL, valid_payload, format="json")

        assert response.status_code == 400
        assert "username" in response.data

    def test_rejects_weak_password(self, api_client, valid_payload):
        valid_payload["password"] = "123"
        response = api_client.post(REGISTER_URL, valid_payload, format="json")

        assert response.status_code == 400
        assert "password" in response.data

    def test_rejects_password_that_matches_username(self, api_client, valid_payload):
        valid_payload["username"] = "rahul12345"
        valid_payload["password"] = "rahul12345"

        response = api_client.post(REGISTER_URL, valid_payload, format="json")

        assert response.status_code == 400
        assert "password" in response.data

    def test_rejects_password_that_matches_email(self, api_client, signup_payload):
        signup_payload["password"] = "swathi.k@example.com"

        response = api_client.post(REGISTER_URL, signup_payload, format="json")

        assert response.status_code == 400
        assert "password" in response.data

    def test_rejects_missing_email(self, api_client, valid_payload):
        del valid_payload["email"]
        response = api_client.post(REGISTER_URL, valid_payload, format="json")

        assert response.status_code == 400
        assert "email" in response.data

    def test_rejects_malformed_email(self, api_client, valid_payload):
        valid_payload["email"] = "not-an-email"

        assert api_client.post(REGISTER_URL, valid_payload, format="json").status_code == 400

    def test_new_users_are_not_admins(self, api_client, valid_payload):
        api_client.post(REGISTER_URL, valid_payload, format="json")

        assert User.objects.get(username="carol").is_staff is False

    def test_cannot_self_assign_admin_rights(self, api_client, valid_payload):
        valid_payload["is_staff"] = True
        valid_payload["is_superuser"] = True
        api_client.post(REGISTER_URL, valid_payload, format="json")
        user = User.objects.get(username="carol")

        assert user.is_staff is False
        assert user.is_superuser is False


@pytest.mark.django_db
class TestDatabaseRules:
    """The database itself must refuse duplicates, not just the serializer."""

    def test_database_rejects_emails_differing_only_by_case(self):
        User.objects.create_user("one", "same@example.com", PASSWORD)

        with pytest.raises(IntegrityError), transaction.atomic():
            User.objects.create_user("two", "SAME@example.com", PASSWORD)

    def test_database_rejects_usernames_differing_only_by_case(self):
        User.objects.create_user("Sam", "a@example.com", PASSWORD)

        with pytest.raises(IntegrityError), transaction.atomic():
            User.objects.create_user("sam", "b@example.com", PASSWORD)

    def test_display_name_prefers_full_name(self):
        named = User.objects.create_user("n1", "n1@example.com", PASSWORD, first_name="Asha Rao")
        unnamed = User.objects.create_user("n2", "n2@example.com", PASSWORD)

        assert named.display_name == "Asha Rao"
        assert unnamed.display_name == "n2"


@pytest.mark.django_db
class TestLogin:
    def test_login_returns_jwt_tokens(self, api_client, user):
        response = login(api_client, "alice")

        assert response.status_code == 200
        assert "access" in response.data
        assert "refresh" in response.data

    def test_login_with_email_address(self, api_client, user):
        assert login(api_client, "alice@example.com").status_code == 200

    def test_login_email_is_case_insensitive(self, api_client, user):
        assert login(api_client, "ALICE@Example.com").status_code == 200

    def test_login_username_is_case_insensitive(self, api_client, user):
        assert login(api_client, "Alice").status_code == 200

    def test_whole_signup_then_login_with_email_flow(self, api_client, signup_payload):
        api_client.post(REGISTER_URL, signup_payload, format="json")

        response = login(api_client, "swathi.k@example.com")

        assert response.status_code == 200
        assert response.data["user"]["name"] == "Swathi Kumar"

    def test_login_returns_user_info_with_admin_flag(self, api_client, user, admin_user):
        regular = login(api_client, "alice")
        admin = login(api_client, "boss")

        assert regular.data["user"]["username"] == "alice"
        assert regular.data["user"]["email"] == "alice@example.com"
        assert regular.data["user"]["is_admin"] is False
        assert admin.data["user"]["is_admin"] is True

    def test_wrong_password_is_rejected(self, api_client, user):
        assert login(api_client, "alice", "wrong").status_code == 401

    def test_unknown_account_gets_the_same_error_as_wrong_password(self, api_client, user):
        wrong_password = login(api_client, "alice", "wrong")
        unknown = login(api_client, "nobody@example.com", "wrong")

        assert unknown.status_code == 401
        assert unknown.data == wrong_password.data  # does not reveal which accounts exist

    def test_issued_token_grants_access_to_protected_endpoint(self, api_client, user):
        response = login(api_client, "alice")
        client = APIClient()
        client.credentials(HTTP_AUTHORIZATION=f"Bearer {response.data['access']}")

        assert client.get("/api/events").status_code == 200

    def test_refresh_token_returns_a_new_access_token(self, api_client, user):
        refresh = login(api_client, "alice").data["refresh"]

        response = api_client.post("/api/auth/refresh", {"refresh": refresh}, format="json")

        assert response.status_code == 200
        assert "access" in response.data

    def test_protected_endpoint_rejects_missing_token(self, api_client):
        assert api_client.get("/api/events").status_code == 401


@pytest.mark.django_db
class TestRateLimiting:
    def test_repeated_failed_logins_are_throttled(self, api_client, user):
        statuses = [login(api_client, "alice", "wrong").status_code for _ in range(25)]

        assert statuses[0] == 401
        assert 429 in statuses

    def test_registration_is_throttled_too(self, api_client):
        statuses = [
            api_client.post(REGISTER_URL, {"email": f"bad{i}", "password": "x"}, format="json").status_code
            for i in range(25)
        ]

        assert 429 in statuses
