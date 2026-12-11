import json
import re
from datetime import UTC, datetime, timedelta
from pathlib import Path
from uuid import uuid4

from app.db import connect
from app.services.auth import resolve_display_name


def initialize_user_features(connection) -> None:
    connection.execute("""
        CREATE TABLE IF NOT EXISTS user_profiles (
            user_id TEXT PRIMARY KEY,
            profile_picture TEXT,
            profile_photo_key TEXT,
            birthday TEXT,
            updated_at TEXT NOT NULL,
            bio TEXT NOT NULL DEFAULT '',
            preferred_language TEXT NOT NULL DEFAULT 'en',
            district TEXT NOT NULL DEFAULT '',
            phone TEXT NOT NULL DEFAULT '',
            interests TEXT NOT NULL DEFAULT '',
            linkedin_url TEXT,
            website_url TEXT,
            public_author TEXT NOT NULL DEFAULT 'false',
            notification_preferences TEXT NOT NULL DEFAULT '{}'
        )
    """)
    profile_columns = {row["name"] for row in connection.execute("PRAGMA table_info(user_profiles)")}
    profile_migrations = {
        "profile_photo_key": "TEXT",
        "bio": "TEXT NOT NULL DEFAULT ''", "preferred_language": "TEXT NOT NULL DEFAULT 'en'",
        "district": "TEXT NOT NULL DEFAULT ''", "phone": "TEXT NOT NULL DEFAULT ''",
        "interests": "TEXT NOT NULL DEFAULT ''", "linkedin_url": "TEXT", "website_url": "TEXT",
        "public_author": "TEXT NOT NULL DEFAULT 'false'",
        "notification_preferences": "TEXT NOT NULL DEFAULT '{}'",
    }
    for column, definition in profile_migrations.items():
        if column not in profile_columns:
            connection.execute(f"ALTER TABLE user_profiles ADD COLUMN {column} {definition}")
    connection.execute("""
        CREATE TABLE IF NOT EXISTS user_notifications (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            title TEXT NOT NULL,
            body TEXT NOT NULL,
            created_at TEXT NOT NULL,
            read_at TEXT
        )
    """)
    connection.execute("CREATE INDEX IF NOT EXISTS idx_user_notifications_user ON user_notifications(user_id, created_at)")


def read_profile(database: Path, user_id: str) -> dict:
    with connect(database) as conn:
        account = conn.execute("SELECT username, display_name, username_changed_at FROM user_accounts WHERE id = ?", (user_id,)).fetchone()
        row = conn.execute("SELECT profile_picture, profile_photo_key, birthday, bio, preferred_language, district, phone, interests, linkedin_url, website_url, public_author, notification_preferences FROM user_profiles WHERE user_id = ?", (user_id,)).fetchone()
    result = {"profile_picture": None, "birthday": None, "bio": "", "preferred_language": "en", "district": "", "phone": "", "interests": "", "linkedin_url": None, "website_url": None, "public_author": False, "notification_preferences": {"account": True, "product": False}}
    if row:
        result.update(dict(row))
        if result.get("profile_photo_key"):
            result["profile_picture"] = f"/api/profile-photos/{user_id}"
        result.pop("profile_photo_key", None)
        result["public_author"] = result["public_author"] == "true"
        try: result["notification_preferences"] = json.loads(result["notification_preferences"] or "{}")
        except (TypeError, json.JSONDecodeError): result["notification_preferences"] = {"account": True, "product": False}
    if account:
        result.update({"username": account["username"], "display_name": account["display_name"], "username_changed_at": account["username_changed_at"]})
    return result


def save_profile(database: Path, user_id: str, values: dict) -> dict:
    now = datetime.now(UTC).isoformat()
    username = values["username"].strip().lower()
    if not re.fullmatch(r"[a-z0-9_.-]{1,64}", username):
        raise ValueError("Username must use letters, numbers, dots, dashes, or underscores.")
    photo_url = values.get("profile_picture")
    keep_uploaded_photo = photo_url == f"/api/profile-photos/{user_id}"
    if keep_uploaded_photo:
        photo_url = None
    with connect(database) as conn:
        account = conn.execute("SELECT username, username_changed_at FROM user_accounts WHERE id = ?", (user_id,)).fetchone()
        if not account:
            raise ValueError("Account not found.")
        username_changed_at = account["username_changed_at"]
        if username != account["username"].lower():
            duplicate = conn.execute("SELECT 1 FROM user_accounts WHERE lower(username) = ? AND id <> ?", (username, user_id)).fetchone()
            if duplicate:
                raise ValueError("That username is already in use.")
            if username_changed_at:
                changed = datetime.fromisoformat(username_changed_at)
                if changed.tzinfo is None: changed = changed.replace(tzinfo=UTC)
                available = changed + timedelta(days=30)
                if datetime.now(UTC) < available:
                    raise ValueError(f"You can change your username again on {available.date().isoformat()}.")
            username_changed_at = now
        display_name = resolve_display_name(values.get("display_name"), username)
        conn.execute("UPDATE user_accounts SET username = ?, display_name = ?, username_changed_at = ?, updated_at = ? WHERE id = ?",
                     (username, display_name, username_changed_at, now, user_id))
        conn.execute("""
            INSERT INTO user_profiles(user_id, profile_picture, birthday, updated_at, bio, preferred_language, district, phone, interests, linkedin_url, website_url, public_author, notification_preferences)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(user_id) DO UPDATE SET profile_picture=excluded.profile_picture, birthday=excluded.birthday, updated_at=excluded.updated_at, bio=excluded.bio, preferred_language=excluded.preferred_language, district=excluded.district, phone=excluded.phone, interests=excluded.interests, linkedin_url=excluded.linkedin_url, website_url=excluded.website_url, public_author=excluded.public_author, notification_preferences=excluded.notification_preferences
        """, (user_id, photo_url, values.get("birthday"), now, values["bio"], values["preferred_language"], values["district"], values["phone"], values["interests"], values.get("linkedin_url"), values.get("website_url"), "true" if values.get("public_author") else "false", json.dumps(values["notification_preferences"])))
        if not keep_uploaded_photo:
            conn.execute("UPDATE user_profiles SET profile_photo_key = NULL WHERE user_id = ?", (user_id,))
    return read_profile(database, user_id)


def save_profile_photo(database: Path, user_id: str, storage_key: str) -> None:
    now = datetime.now(UTC).isoformat()
    with connect(database) as conn:
        conn.execute("""
            INSERT INTO user_profiles(user_id, profile_picture, profile_photo_key, updated_at)
            VALUES (?, NULL, ?, ?)
            ON CONFLICT(user_id) DO UPDATE SET profile_picture = NULL, profile_photo_key = excluded.profile_photo_key, updated_at = excluded.updated_at
        """, (user_id, storage_key, now))


def profile_photo_key(database: Path, user_id: str) -> str | None:
    with connect(database) as conn:
        row = conn.execute("SELECT profile_photo_key FROM user_profiles WHERE user_id = ?", (user_id,)).fetchone()
    return row[0] if row and row[0] else None


def read_public_author(database: Path, username: str) -> dict | None:
    with connect(database) as conn:
        row = conn.execute("""
            SELECT a.id AS user_id, a.display_name, a.username, p.profile_picture, p.profile_photo_key, p.bio, p.district, p.linkedin_url, p.website_url
            FROM user_accounts a JOIN user_profiles p ON p.user_id = a.id
            WHERE lower(a.username) = lower(?) AND a.status = 'active' AND p.public_author = 'true'
        """, (username,)).fetchone()
    if not row:
        return None
    author = dict(row)
    if author.pop("profile_photo_key", None):
        author["profile_picture"] = f"/api/profile-photos/{author['user_id']}"
    author.pop("user_id", None)
    return author


def list_notifications(database: Path, user_id: str) -> list[dict]:
    with connect(database) as conn:
        rows = conn.execute("SELECT id, title, body, created_at, read_at FROM user_notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 100", (user_id,)).fetchall()
    return [dict(row) for row in rows]


def add_notification(database: Path, user_id: str, title: str, body: str) -> None:
    with connect(database) as conn:
        conn.execute("INSERT INTO user_notifications(id, user_id, title, body, created_at) VALUES (?, ?, ?, ?, ?)", (str(uuid4()), user_id, title, body, datetime.now(UTC).isoformat()))


def mark_notifications_read(database: Path, user_id: str) -> None:
    with connect(database) as conn:
        conn.execute("UPDATE user_notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL", (datetime.now(UTC).isoformat(), user_id))
