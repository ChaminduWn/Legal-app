"""Account and overview queries used by the administrator dashboard."""

from datetime import UTC, datetime
from pathlib import Path
from uuid import uuid4

from app.config import Settings
from app.db import connect, is_postgres


class AdminOperationError(Exception):
    def __init__(self, status_code: int, message: str):
        super().__init__(message)
        self.status_code = status_code


def initialize_ai_answer_setting(connection) -> None:
    connection.execute("""
        CREATE TABLE IF NOT EXISTS app_settings (
            setting_key TEXT PRIMARY KEY,
            setting_value TEXT NOT NULL,
            updated_at TEXT NOT NULL
        )
    """)
    connection.execute(
        "INSERT INTO app_settings(setting_key, setting_value, updated_at) VALUES(?, ?, ?) ON CONFLICT(setting_key) DO NOTHING",
        ("ai_answers_enabled", "true", datetime.now(UTC).isoformat()),
    )


def get_ai_answers_enabled(database: Path) -> bool:
    with connect(database) as connection:
        row = connection.execute("SELECT setting_value FROM app_settings WHERE setting_key = ?", ("ai_answers_enabled",)).fetchone()
    return not row or str(row[0]).lower() == "true"


def set_ai_answers_enabled(database: Path, enabled: bool) -> bool:
    with connect(database) as connection:
        connection.execute(
            "INSERT INTO app_settings(setting_key, setting_value, updated_at) VALUES(?, ?, ?) ON CONFLICT(setting_key) DO UPDATE SET setting_value=excluded.setting_value, updated_at=excluded.updated_at",
            ("ai_answers_enabled", "true" if enabled else "false", datetime.now(UTC).isoformat()),
        )
    return enabled


def get_overview(database: Path) -> dict:
    with connect(database) as connection:
        def count(sql):
            row = connection.execute(sql).fetchone()
            return int(row[0] or 0) if row else 0
        return {
            "documents": count("SELECT COUNT(*) FROM document_records"),
            "documents_verified": count("SELECT COUNT(*) FROM document_metadata WHERE status = 'verified'"),
            "documents_in_review": count("SELECT COUNT(*) FROM document_metadata WHERE status = 'in_review'"),
            "sections": count("SELECT COUNT(*) FROM legal_chunks"),
            "sections_verified": count("SELECT COUNT(*) FROM section_reviews WHERE status = 'verified'"),
            "source_files": count("SELECT COUNT(*) FROM document_assets"),
            "relationships": count("SELECT COUNT(*) FROM legal_relationships"),
            "users": count("SELECT COUNT(*) FROM user_accounts"),
            "users_active": count("SELECT COUNT(*) FROM user_accounts WHERE status = 'active'"),
            "users_suspended": count("SELECT COUNT(*) FROM user_accounts WHERE status = 'suspended'"),
            "administrators": count("SELECT COUNT(*) FROM user_accounts WHERE role = 'admin' AND status = 'active'"),
        }


def list_accounts(database: Path) -> list[dict]:
    with connect(database) as connection:
        rows = connection.execute("""SELECT id, username, display_name, email, role, status, created_at, last_login
            FROM user_accounts ORDER BY created_at DESC""").fetchall()
    return [dict(row) for row in rows]


def _record_action(connection, actor: str, target: str, action: str, details: str = "") -> None:
    connection.execute("""INSERT INTO user_admin_audit (id, actor_username, target_username, action, details, created_at)
        VALUES (?, ?, ?, ?, ?, ?)""", (str(uuid4()), actor, target, action, details, datetime.now(UTC).isoformat()))


def update_account(database: Path, account_id: str, actor: dict, role: str | None, status: str | None) -> dict:
    if role is None and status is None:
        raise AdminOperationError(400, "Choose a role or account status to update.")
    with connect(database) as connection:
        connection.execute("BEGIN IMMEDIATE")
        target = connection.execute("SELECT id, username, role, status FROM user_accounts WHERE id = ?", (account_id,)).fetchone()
        if not target:
            raise AdminOperationError(404, "Account not found.")
        if actor["id"] == account_id and (status == "suspended" or role == "user"):
            raise AdminOperationError(400, "You cannot suspend or remove your own administrator access.")
        next_role, next_status = role or target["role"], status or target["status"]
        if target["role"] == "admin" and target["status"] == "active" and (next_role != "admin" or next_status != "active"):
            active_admins = connection.execute("SELECT COUNT(*) FROM user_accounts WHERE role = 'admin' AND status = 'active'").fetchone()[0]
            if active_admins <= 1:
                raise AdminOperationError(400, "At least one active administrator must remain.")
        connection.execute("UPDATE user_accounts SET role = ?, status = ?, updated_at = ? WHERE id = ?",
                           (next_role, next_status, datetime.now(UTC).isoformat(), account_id))
        _record_action(connection, actor["username"], target["username"], "account_updated", f"role={next_role}; status={next_status}")
    return {"id": account_id, "role": next_role, "status": next_status}


def delete_account(database: Path, account_id: str, actor: dict) -> dict:
    with connect(database) as connection:
        connection.execute("BEGIN IMMEDIATE")
        target = connection.execute("SELECT id, username, role, status FROM user_accounts WHERE id = ?", (account_id,)).fetchone()
        if not target:
            raise AdminOperationError(404, "Account not found.")
        if actor["id"] == account_id:
            raise AdminOperationError(400, "You cannot delete your own account.")
        if target["role"] == "admin" and target["status"] == "active":
            active_admins = connection.execute("SELECT COUNT(*) FROM user_accounts WHERE role = 'admin' AND status = 'active'").fetchone()[0]
            if active_admins <= 1:
                raise AdminOperationError(400, "At least one active administrator must remain.")
        _record_action(connection, actor["username"], target["username"], "account_deleted")
        connection.execute("DELETE FROM user_accounts WHERE id = ?", (account_id,))
    return {"status": "deleted"}


def get_library_status(settings: Settings) -> dict:
    with connect(settings.legal_ai_database) as connection:
        scalar = lambda sql: connection.execute(sql).fetchone()[0]
        if is_postgres(connection):
            table_exists = lambda name: connection.execute("SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name=?", (name,)).fetchone()
        else:
            table_exists = lambda name: connection.execute("SELECT 1 FROM sqlite_master WHERE name=?", (name,)).fetchone()
        has_archive = table_exists("archived_metadata")
        has_collections = table_exists("collection_files")
        archived_pending = 0
        if has_archive:
            archived_pending = scalar("SELECT COUNT(*) FROM archived_metadata a WHERE NOT EXISTS (SELECT 1 FROM collection_files cf WHERE cf.origin_path=a.source_file OR cf.origin_path='step 001 pdf folder/' || a.source_file)") if has_collections else scalar("SELECT COUNT(*) FROM archived_metadata")
        return {
            "publication_policy": {"mode": settings.environment, "require_source_details": settings.environment == "production", "require_edition": settings.environment == "production"},
            "documents": scalar("SELECT COUNT(*) FROM document_records"),
            "sections": scalar("SELECT COUNT(*) FROM legal_chunks"),
            "dated_editions": scalar("SELECT COUNT(*) FROM document_versions"),
            "original_files": scalar("SELECT COUNT(*) FROM document_assets"),
            "embeddings": scalar("SELECT COUNT(*) FROM legal_embeddings"),
            "archived_inventory": archived_pending,
            "collection_files": scalar("SELECT COUNT(*) FROM collection_files") if has_collections else 0,
        }


def list_topics(database: Path) -> list[dict]:
    with connect(database) as connection:
        return [dict(row) for row in connection.execute("SELECT * FROM legal_topics ORDER BY name")]
