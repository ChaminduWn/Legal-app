from fastapi.testclient import TestClient

from app.config import Settings
from app.main import app


def _patch_settings(tmp_path, monkeypatch, name="auth.sqlite3"):
    database = tmp_path / name
    settings = Settings(
        _env_file=None,
        legal_ai_database=database,
        legal_ai_storage_root=tmp_path / "storage",
        gemini_api_key=None,
    )
    for target in (
        "app.config.get_settings",
        "app.main.get_settings",
        "app.db.get_settings",
        "app.routers.auth.get_settings",
        "app.dependencies.get_settings",
        "app.services.auth.get_settings",
        "app.routers.site.get_settings",
        "app.routers.admin.get_settings",
    ):
        monkeypatch.setattr(target, lambda: settings)


def test_register_without_display_name_defaults_to_username(tmp_path, monkeypatch) -> None:
    _patch_settings(tmp_path, monkeypatch)

    with TestClient(app) as client:
        registered = client.post(
            "/api/auth/register",
            json={
                "display_name": None,
                "username": "Kamal_1",
                "email": "kamal@example.com",
                "password": "secure-password-123",
            },
        )
        assert registered.status_code == 200
        account = registered.json()["account"]
        assert account["username"] == "kamal_1"
        assert account["display_name"] == "kamal_1"

        # User can customize display_name in profile
        updated = client.put(
            "/api/auth/profile",
            json={"display_name": "Kamal Perera", "username": "kamal_1"},
        )
        assert updated.status_code == 200
        assert updated.json()["display_name"] == "Kamal Perera"

        # User can clear display_name or change username and keep using username as profile name
        reverted = client.put(
            "/api/auth/profile",
            json={"display_name": None, "username": "kamal_new"},
        )
        assert reverted.status_code == 200
        assert reverted.json()["username"] == "kamal_new"
        assert reverted.json()["display_name"] == "kamal_new"


def test_auth_session_returns_null_without_401_when_signed_out(tmp_path, monkeypatch) -> None:
    _patch_settings(tmp_path, monkeypatch, name="session.sqlite3")

    with TestClient(app) as client:
        unauthenticated = client.get("/api/auth/session")
        assert unauthenticated.status_code == 200
        assert unauthenticated.json() == {"account": None}
        assert client.get("/api/auth/me").status_code == 401

        registered = client.post(
            "/api/auth/register",
            json={
                "display_name": "Nimali",
                "username": "nimali_1",
                "email": "nimali@example.com",
                "password": "secure-password-123",
            },
        )
        assert registered.status_code == 200

        authenticated = client.get("/api/auth/session")
        assert authenticated.status_code == 200
        assert authenticated.json()["account"]["username"] == "nimali_1"

        client.post("/api/auth/logout")
        after_logout = client.get("/api/auth/session")
        assert after_logout.status_code == 200
        assert after_logout.json() == {"account": None}


def test_admin_can_view_user_profile_and_list_accounts(tmp_path, monkeypatch) -> None:
    _patch_settings(tmp_path, monkeypatch, name="admin-users.sqlite3")

    with TestClient(app) as client:
        registered = client.post(
            "/api/auth/register",
            json={
                "display_name": "Saman Silva",
                "username": "saman_1",
                "email": "saman@example.com",
                "password": "secure-password-123",
            },
        )
        assert registered.status_code == 200
        user_id = registered.json()["account"]["id"]
        assert client.put(
            "/api/auth/profile",
            json={"display_name": "Saman Silva", "username": "saman_1", "district": "Colombo", "bio": "Law student"},
        ).status_code == 200
        client.post("/api/auth/logout")

        # Unauthenticated request to admin user profile endpoint must be rejected
        assert client.get(f"/api/admin/users/{user_id}").status_code == 401

        from app.config import get_settings
        admin_login = client.post(
            "/api/auth/admin-login",
            json={"identifier": get_settings().admin_username, "password": get_settings().admin_password},
        )
        assert admin_login.status_code == 200

        users_res = client.get("/api/admin/users")
        assert users_res.status_code == 200
        saman_row = next(item for item in users_res.json() if item["id"] == user_id)
        assert saman_row["district"] == "Colombo"

        detail_res = client.get(f"/api/admin/users/{user_id}")
        assert detail_res.status_code == 200
        detail = detail_res.json()
        assert detail["username"] == "saman_1"
        assert detail["email"] == "saman@example.com"
        assert detail["district"] == "Colombo"
        assert detail["bio"] == "Law student"

        assert client.get("/api/admin/users/nonexistent-id").status_code == 404
