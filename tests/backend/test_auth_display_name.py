from fastapi.testclient import TestClient

from app.config import Settings
from app.main import app


def test_register_without_display_name_defaults_to_username(tmp_path, monkeypatch) -> None:
    database = tmp_path / "auth.sqlite3"
    settings = Settings(
        _env_file=None,
        legal_ai_database=database,
        legal_ai_storage_root=tmp_path / "storage",
        gemini_api_key=None,
    )
    for target in (
        "app.main.get_settings",
        "app.db.get_settings",
        "app.routers.auth.get_settings",
        "app.dependencies.get_settings",
        "app.services.auth.get_settings",
        "app.routers.site.get_settings",
        "app.routers.admin.get_settings",
    ):
        monkeypatch.setattr(target, lambda: settings)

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
