import hashlib
import hmac
import secrets
import time
import uuid
from datetime import UTC, datetime
from pathlib import Path

from app.config import Settings, get_settings
from app.db import connect

COOKIE_NAME = "neethi_admin_session"

def create_session(username: str, settings: Settings) -> str:
    expires = int(time.time()) + settings.admin_session_hours * 3600
    payload = f"{username}|{expires}"
    signature = hmac.new(settings.admin_session_secret.encode(), payload.encode(), hashlib.sha256).hexdigest()
    return f"{payload}|{signature}"

def create_account_session(account_id: str, settings: Settings) -> str:
    expires = int(time.time()) + settings.admin_session_hours * 3600
    payload = f"{account_id}|v2|{expires}"
    signature = hmac.new(settings.admin_session_secret.encode(), payload.encode(), hashlib.sha256).hexdigest()
    return f"{payload}|{signature}"

def session_account(token: str | None, settings: Settings, database: Path | None = None):
    """Verify a signed session and return its current, active account record."""
    if not token:
        return None
    try:
        parts = token.rsplit("|", 3)
        if len(parts) == 4 and parts[1] == "v2":
            account_id, version, expires, signature = parts
            payload = f"{account_id}|{version}|{expires}"
            expected = hmac.new(settings.admin_session_secret.encode(), payload.encode(), hashlib.sha256).hexdigest()
            if not hmac.compare_digest(signature, expected) or int(expires) <= int(time.time()):
                return None
            with connect(database or settings.legal_ai_database) as conn:
                row = conn.execute("SELECT id, username, display_name, email, role, status, created_at, last_login FROM user_accounts WHERE id = ?", (account_id,)).fetchone()
                if not row or row["status"] != "active":
                    return None
                return dict(row)
        # Accept existing signed administrator cookies until they expire.
        username, expires, signature = token.rsplit("|", 2)
        payload = f"{username}|{expires}"
        expected = hmac.new(settings.admin_session_secret.encode(), payload.encode(), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(signature, expected) or not hmac.compare_digest(username, settings.admin_username) or int(expires) <= int(time.time()):
            return None
        with connect(database or settings.legal_ai_database) as conn:
            row = conn.execute("SELECT id, username, display_name, email, role, status, created_at, last_login FROM user_accounts WHERE lower(username) = lower(?)", (username,)).fetchone()
            if not row or row["status"] != "active" or row["role"] != "admin":
                return None
            return dict(row)
    except Exception:
        return None

def valid_session(token: str | None, settings: Settings) -> bool:
    account = session_account(token, settings)
    return bool(account and account["role"] == "admin")

def initialize_auth_table(connection) -> None:
    connection.execute(
        """
        CREATE TABLE IF NOT EXISTS admin_credentials (
            username TEXT PRIMARY KEY,
            password_hash TEXT NOT NULL,
            salt TEXT NOT NULL,
            updated_at TEXT NOT NULL
        )
        """
    )

def initialize_user_accounts(connection, settings: Settings) -> None:
    initialize_auth_table(connection)
    connection.execute("""
        CREATE TABLE IF NOT EXISTS user_accounts (
            id TEXT PRIMARY KEY,
            username TEXT NOT NULL UNIQUE,
            display_name TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            salt TEXT NOT NULL,
            role TEXT NOT NULL DEFAULT 'user',
            status TEXT NOT NULL DEFAULT 'active',
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            last_login TEXT,
            CHECK (role IN ('user', 'admin')),
            CHECK (status IN ('active', 'suspended'))
        )
    """)
    connection.execute("""
        CREATE TABLE IF NOT EXISTS user_admin_audit (
            id TEXT PRIMARY KEY,
            actor_username TEXT NOT NULL,
            target_username TEXT NOT NULL,
            action TEXT NOT NULL,
            details TEXT,
            created_at TEXT NOT NULL
        )
    """)
    connection.execute("""
        CREATE TABLE IF NOT EXISTS user_bookmarks (
            id TEXT PRIMARY KEY, user_id TEXT NOT NULL, item_key TEXT NOT NULL,
            item_type TEXT NOT NULL, title TEXT NOT NULL, description TEXT,
            href TEXT, created_at TEXT NOT NULL, UNIQUE(user_id, item_key),
            FOREIGN KEY(user_id) REFERENCES user_accounts(id) ON DELETE CASCADE
        )
    """)
    connection.execute("""
        CREATE TABLE IF NOT EXISTS user_topic_subscriptions (
            user_id TEXT NOT NULL, topic_id TEXT NOT NULL, created_at TEXT NOT NULL,
            PRIMARY KEY(user_id, topic_id), FOREIGN KEY(user_id) REFERENCES user_accounts(id) ON DELETE CASCADE
        )
    """)

    # Older deployments may already have user_accounts(username, password_hash,
    # salt, role, created_at, updated_at). Add the newer fields in place so
    # existing credentials and roles are preserved across the migration.
    columns = {row["name"] for row in connection.execute("PRAGMA table_info(user_accounts)")}
    migrations = {
        "id": "TEXT",
        "display_name": "TEXT",
        "email": "TEXT",
        "status": "TEXT NOT NULL DEFAULT 'active'",
        "last_login": "TEXT",
        "username_changed_at": "TEXT",
    }
    for column, definition in migrations.items():
        if column not in columns:
            connection.execute(f"ALTER TABLE user_accounts ADD COLUMN {column} {definition}")

    now = datetime.now(UTC).isoformat()
    rows = connection.execute("""
        SELECT username FROM user_accounts
        WHERE id IS NULL OR display_name IS NULL OR email IS NULL OR status IS NULL
    """).fetchall()
    for row in rows:
        account_username = row["username"]
        connection.execute("""
            UPDATE user_accounts
            SET id = COALESCE(id, ?),
                display_name = COALESCE(display_name, ?),
                email = COALESCE(email, ?),
                status = COALESCE(status, 'active'),
                updated_at = COALESCE(updated_at, ?)
            WHERE username = ?
        """, (str(uuid.uuid4()), account_username, f"{account_username}@local.invalid", now, account_username))

    connection.execute("CREATE UNIQUE INDEX IF NOT EXISTS idx_user_accounts_id ON user_accounts(id)")
    connection.execute("CREATE UNIQUE INDEX IF NOT EXISTS idx_user_accounts_email ON user_accounts(email)")
    username = settings.admin_username.strip().lower()
    existing = connection.execute("SELECT id FROM user_accounts WHERE lower(username) = ?", (username,)).fetchone()
    if existing:
        # The account configured in the deployment environment remains its
        # bootstrap administrator after schema migrations.
        connection.execute("UPDATE user_accounts SET role = 'admin' WHERE lower(username) = ?", (username,))
        return

    legacy = connection.execute("SELECT password_hash, salt FROM admin_credentials WHERE username = ?", (settings.admin_username,)).fetchone()
    salt = legacy["salt"] if legacy else secrets.token_hex(16)
    password_hash = legacy["password_hash"] if legacy else hash_password(settings.admin_password, salt)
    connection.execute("""
        INSERT INTO user_accounts (id, username, display_name, email, password_hash, salt, role, status, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, 'admin', 'active', ?, ?)
        ON CONFLICT(username) DO NOTHING
    """, (str(uuid.uuid4()), username, "Administrator", f"{username}@local.invalid", password_hash, salt, now, now))

def resolve_display_name(display_name: str | None, username: str) -> str:
    """Use the provided display name, falling back to the account username when omitted."""
    cleaned = (display_name or "").strip()
    if not cleaned or cleaned == username:
        return username
    if len(cleaned) < 2 or len(cleaned) > 100:
        raise ValueError("Enter a name between 2 and 100 characters.")
    return cleaned


def register_account(database: Path, display_name: str | None, username: str, email: str, password: str) -> dict:
    username = username.strip().lower()
    email = email.strip().lower()
    if len(username) < 3:
        raise ValueError("Username must be at least 3 characters long.")
    if len(username) > 10 or not username.replace(".", "").replace("_", "").replace("-", "").isalnum():
        raise ValueError("Username may contain only letters, numbers, dots, underscores, and hyphens, and must be 10 characters or fewer.")
    display_name = resolve_display_name(display_name, username)
    if len(email) < 3:
        raise ValueError("Email address must be at least 3 characters long.")
    if len(email) > 20:
        raise ValueError("Email address must be 20 characters or fewer.")
    if "@" not in email or email.startswith("@") or email.endswith("@"):
        raise ValueError("Enter a valid email address.")
    if len(password) < 8:
        raise ValueError("Password must contain at least 8 characters.")
    if len(password) > 20:
        raise ValueError("Password must be no longer than 20 characters.")
    now = datetime.now(UTC).isoformat()
    salt = secrets.token_hex(16)
    account_id = str(uuid.uuid4())
    with connect(database) as conn:
        initialize_user_accounts(conn, get_settings())
        conn.execute("""INSERT INTO user_accounts
            (id, username, display_name, email, password_hash, salt, role, status, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, 'user', 'active', ?, ?)""",
            (account_id, username, display_name, email, hash_password(password, salt), salt, now, now))
    return {"id": account_id, "username": username, "display_name": display_name, "email": email, "role": "user", "status": "active", "created_at": now, "last_login": None}

def authenticate_account(database: Path, identifier: str, password: str):
    with connect(database) as conn:
        row = conn.execute("""SELECT * FROM user_accounts
            WHERE lower(username) = lower(?) OR lower(email) = lower(?)""", (identifier.strip(), identifier.strip())).fetchone()
        if not row:
            return None
        computed = hash_password(password, row["salt"])
        if not hmac.compare_digest(computed, row["password_hash"]) or row["status"] != "active":
            return None
        now = datetime.now(UTC).isoformat()
        conn.execute("UPDATE user_accounts SET last_login = ?, updated_at = ? WHERE id = ?", (now, now, row["id"]))
        account = dict(row)
        account["last_login"] = now
        return account

def hash_password(password: str, salt: str) -> str:
    return hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 100_000).hex()

def valid_credentials(username: str, password: str, settings: Settings, database: Path | None = None) -> bool:
    if not hmac.compare_digest(username, settings.admin_username):
        return False
    if settings.database_url or (database is not None and database.exists()):
        try:
            with connect(database) as conn:
                initialize_auth_table(conn)
                row = conn.execute("SELECT password_hash, salt FROM admin_credentials WHERE username = ?", (username,)).fetchone()
                if row:
                    expected_hash = row["password_hash"]
                    salt = row["salt"]
                    computed_hash = hash_password(password, salt)
                    return hmac.compare_digest(computed_hash, expected_hash)
        except Exception:
            pass
    return hmac.compare_digest(password, settings.admin_password)

def update_admin_password(database: Path, username: str, current_password: str, new_password: str, settings: Settings) -> None:
    with connect(database) as conn:
        row = conn.execute("SELECT password_hash, salt, role FROM user_accounts WHERE lower(username) = lower(?)", (username,)).fetchone()
    if row:
        is_valid = row["role"] == "admin" and hmac.compare_digest(hash_password(current_password, row["salt"]), row["password_hash"])
    else:
        is_valid = valid_credentials(username, current_password, settings, database)
    if not is_valid:
        raise ValueError("Current password is incorrect.")
    if len(new_password) < 8:
        raise ValueError("New password must be at least 8 characters long.")
    if settings.environment == "production" and len(new_password) < 16:
        raise ValueError("Production requires a new admin password of at least 16 characters.")
    if current_password == new_password:
        raise ValueError("New password must be different from current password.")

    salt = secrets.token_hex(16)
    hashed = hash_password(new_password, salt)
    now = datetime.now(UTC).isoformat()
    with connect(database) as conn:
        initialize_auth_table(conn)
        if username.strip().lower() == settings.admin_username.strip().lower():
            conn.execute(
                """
                INSERT INTO admin_credentials (username, password_hash, salt, updated_at)
                VALUES (?, ?, ?, ?)
                ON CONFLICT(username) DO UPDATE SET
                    password_hash = excluded.password_hash,
                    salt = excluded.salt,
                    updated_at = excluded.updated_at
                """,
                (settings.admin_username, hashed, salt, now),
            )
        conn.execute("""UPDATE user_accounts SET password_hash = ?, salt = ?, updated_at = ?
            WHERE lower(username) = lower(?) AND role = 'admin'""", (hashed, salt, now, username))


def update_account_password(database: Path, account_id: str, current_password: str, new_password: str) -> None:
    if len(new_password) < 8:
        raise ValueError("New password must be at least 8 characters long.")
    if current_password == new_password:
        raise ValueError("New password must be different from current password.")
    with connect(database) as conn:
        account = conn.execute("SELECT password_hash, salt FROM user_accounts WHERE id = ?", (account_id,)).fetchone()
        if not account or not hmac.compare_digest(hash_password(current_password, account["salt"]), account["password_hash"]):
            raise ValueError("Current password is incorrect.")
        salt = secrets.token_hex(16)
        conn.execute("UPDATE user_accounts SET password_hash = ?, salt = ?, updated_at = ? WHERE id = ?",
                     (hash_password(new_password, salt), salt, datetime.now(UTC).isoformat(), account_id))
