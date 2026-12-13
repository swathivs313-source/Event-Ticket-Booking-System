import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

User = get_user_model()

REGISTER_URL = "/api/auth/register"
LOGIN_URL = "/api/auth/login"


@pytest.fixture
def valid_payload():
    return {"username": "carol", "email": "carol@example.com", "password": "Str0ngPass!234"}


@pytest.mark.django_db
class TestRegister:
    def test_registers_a_new_user(self, api_client, valid_payload):
        response = api_client.post(REGISTER_URL, valid_payload, format="json")

        assert response.status_code == 201
        assert response.data["username"] == "carol"
        assert User.objects.filter(username="carol").exists()

    def test_password_is_never_returned(self, api_client, valid_payload):
        response = api_client.post(REGISTER_URL, valid_payload, format="json")

        assert "password" not in response.data

    def test_password_is_hashed_in_database(self, api_client, valid_payload):
        api_client.post(REGISTER_URL, valid_payload, format="json")

        assert User.objects.get(username="carol").password != valid_payload["password"]

    def test_rejects_duplicate_username(self, api_client, valid_payload):
        api_client.post(REGISTER_URL, valid_payload, format="json")
        response = api_client.post(REGISTER_URL, valid_payload, format="json")

        assert response.status_code == 400
        assert "username" in response.data

    def test_rejects_weak_password(self, api_client, valid_payload):
        valid_payload["password"] = "123"
        response = api_client.post(REGISTER_URL, valid_payload, format="json")

        assert response.status_code == 400
        assert "password" in response.data

    def test_rejects_missing_email(self, api_client, valid_payload):
        del valid_payload["email"]
        response = api_client.post(REGISTER_URL, valid_payload, format="json")

        assert response.status_code == 400
        assert "email" in response.data

    def test_new_users_are_not_admins(self, api_client, valid_payload):
        api_client.post(REGISTER_URL, valid_payload, format="json")

        assert User.objects.get(username="carol").is_staff is False

    def test_cannot_self_assign_admin_rights(self, api_client, valid_payload):
        valid_payload["is_staff"] = True
        api_client.post(REGISTER_URL, valid_payload, format="json")

        assert User.objects.get(username="carol").is_staff is False


@pytest.mark.django_db
class TestLogin:
    def test_login_returns_jwt_tokens(self, api_client, user):
        response = api_client.post(LOGIN_URL, {"username": "alice", "password": "Str0ngPass!234"}, format="json")

        assert response.status_code == 200
        assert "access" in response.data
        assert "refresh" in response.data

    def test_login_returns_user_info_with_admin_flag(self, api_client, user, admin_user):
        regular = api_client.post(LOGIN_URL, {"username": "alice", "password": "Str0ngPass!234"}, format="json")
        admin = api_client.post(LOGIN_URL, {"username": "boss", "password": "Str0ngPass!234"}, format="json")

        assert regular.data["user"]["username"] == "alice"
        assert regular.data["user"]["is_admin"] is False
        assert admin.data["user"]["is_admin"] is True

    def test_wrong_password_is_rejected(self, api_client, user):
        response = api_client.post(LOGIN_URL, {"username": "alice", "password": "wrong"}, format="json")

        assert response.status_code == 401

    def test_issued_token_grants_access_to_protected_endpoint(self, api_client, user):
        login = api_client.post(LOGIN_URL, {"username": "alice", "password": "Str0ngPass!234"}, format="json")
        client = APIClient()
        client.credentials(HTTP_AUTHORIZATION=f"Bearer {login.data['access']}")

        assert client.get("/api/events").status_code == 200

    def test_protected_endpoint_rejects_missing_token(self, api_client):
        assert api_client.get("/api/events").status_code == 401
