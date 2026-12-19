"""Persistent editorial content, approval, and reader engagement."""
import re
from datetime import UTC, datetime
from pathlib import Path
from uuid import uuid4

from app.db import connect

SUPPORT_DEFAULTS = {
    "en": {
        "title": "Student support",
        "intro": "A starting point for students looking for legal information and support.",
        "body": "For urgent danger, contact local emergency services. For legal advice about your situation, speak with a qualified Sri Lankan lawyer or the relevant public authority. Neethi provides general information and does not replace professional advice.",
        "flashcards": [],
        "quiz_questions": [],
        "tool_settings": {"reading": True, "flashcards": True, "quiz": True, "calm_mind": True},
        "disclaimer": "Educational material and wellbeing support only. General legal information; contact a qualified lawyer for personal advice.",
    },
    "si": {
        "title": "ශිෂ්‍ය සහාය",
        "intro": "නීති තොරතුරු සහ සහාය සොයන සිසුන් සඳහා ආරම්භක මඟපෙන්වීමක්.",
        "body": "හදිසි අනතුරක් ඇති විට ප්‍රාදේශීය හදිසි සේවා අමතන්න. ඔබේ තත්ත්වය පිළිබඳ නීති උපදෙස් සඳහා සුදුසුකම් ලත් ශ්‍රී ලාංකික නීතිඥයෙකු හෝ අදාළ රාජ්‍ය ආයතනයක් අමතන්න. නීති සපයන්නේ සාමාන්‍ය තොරතුරු පමණක් වන අතර වෘත්තීය උපදෙස් වෙනුවට නොවේ.",
        "flashcards": [],
        "quiz_questions": [],
        "tool_settings": {"reading": True, "flashcards": True, "quiz": True, "calm_mind": True},
        "disclaimer": "අධ්‍යාපනික ද්‍රව්‍ය සහ යහපැවැත්ම සහාය පමණි. සාමාන්‍ය නීති තොරතුරු පමණි.",
    },
}


def initialize_content(connection) -> None:
    connection.execute("""
        CREATE TABLE IF NOT EXISTS editorial_posts (
            id TEXT PRIMARY KEY,
            slug TEXT NOT NULL UNIQUE,
            kind TEXT NOT NULL,
            category TEXT NOT NULL,
            heading TEXT NOT NULL,
            subheading TEXT,
            excerpt TEXT NOT NULL DEFAULT '',
            body TEXT NOT NULL,
            author_id TEXT NOT NULL,
            author_name TEXT NOT NULL,
            video_url TEXT,
            external_url TEXT,
            status TEXT NOT NULL DEFAULT 'pending',
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            published_at TEXT
        )
    """)
    connection.execute("CREATE INDEX IF NOT EXISTS idx_editorial_posts_public ON editorial_posts(kind, status, published_at)")
    for index, statement in enumerate((
        "ALTER TABLE editorial_posts ADD COLUMN rejection_reason TEXT",
        "ALTER TABLE editorial_posts ADD COLUMN scheduled_at TEXT",
    )):
        savepoint = f"content_schema_change_{index}"
        connection.execute(f"SAVEPOINT {savepoint}")
        try:
            connection.execute(statement)
            connection.execute(f"RELEASE SAVEPOINT {savepoint}")
        except Exception:
            # PostgreSQL aborts the active transaction after a duplicate-column
            # error. Roll back only this optional migration step so startup can
            # continue and the remaining schema can still be initialized.
            connection.execute(f"ROLLBACK TO SAVEPOINT {savepoint}")
            connection.execute(f"RELEASE SAVEPOINT {savepoint}")
    connection.execute("""
        CREATE TABLE IF NOT EXISTS content_assets (
            id TEXT PRIMARY KEY,
            post_id TEXT NOT NULL,
            kind TEXT NOT NULL,
            storage_key TEXT NOT NULL,
            media_type TEXT NOT NULL,
            original_name TEXT NOT NULL,
            created_at TEXT NOT NULL
        )
    """)
    connection.execute("CREATE INDEX IF NOT EXISTS idx_content_assets_post ON content_assets(post_id, kind, created_at)")
    connection.execute("""
        CREATE TABLE IF NOT EXISTS post_likes (
            post_id TEXT NOT NULL,
            user_id TEXT NOT NULL,
            created_at TEXT NOT NULL,
            PRIMARY KEY(post_id, user_id)
        )
    """)
    connection.execute("""
        CREATE TABLE IF NOT EXISTS post_comments (
            id TEXT PRIMARY KEY,
            post_id TEXT NOT NULL,
            user_id TEXT NOT NULL,
            author_name TEXT NOT NULL,
            body TEXT NOT NULL,
            created_at TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'published'
        )
    """)
    connection.execute("CREATE INDEX IF NOT EXISTS idx_post_comments_post ON post_comments(post_id, status, created_at)")
    connection.execute("""
        CREATE TABLE IF NOT EXISTS content_pages (
            slug TEXT PRIMARY KEY,
            content_json TEXT NOT NULL,
            updated_at TEXT NOT NULL
        )
    """)
    row = connection.execute("SELECT 1 FROM content_pages WHERE slug = 'student-support'").fetchone()
    if not row:
        import json
        connection.execute("INSERT INTO content_pages(slug, content_json, updated_at) VALUES ('student-support', ?, ?)", (json.dumps(SUPPORT_DEFAULTS, ensure_ascii=False), datetime.now(UTC).isoformat()))


def _post(row) -> dict:
    return dict(row) if row else None


def _select_posts(database: Path, clause: str, args: tuple = ()) -> list[dict]:
    with connect(database) as conn:
        rows = conn.execute(f"""
            SELECT p.*,
              (SELECT COUNT(*) FROM post_likes l WHERE l.post_id=p.id) AS like_count,
              (SELECT COUNT(*) FROM post_comments c WHERE c.post_id=p.id AND c.status='published') AS comment_count,
              (SELECT a.id FROM content_assets a WHERE a.post_id=p.id AND a.kind='thumbnail' ORDER BY a.created_at DESC LIMIT 1) AS thumbnail_id
            FROM editorial_posts p WHERE {clause}
            ORDER BY COALESCE(p.published_at, p.created_at) DESC
        """, args).fetchall()
    return [dict(row) for row in rows]


def list_public_posts(database: Path, kind: str) -> list[dict]:
    return _select_posts(database, "p.kind=? AND ((p.status='published') OR (p.status='scheduled' AND p.scheduled_at <= ?))", (kind, datetime.now(UTC).isoformat()))


def list_admin_posts(database: Path, kind: str, status: str | None = None) -> list[dict]:
    if status:
        return _select_posts(database, "p.kind=? AND p.status=?", (kind, status))
    return _select_posts(database, "p.kind=?", (kind,))


def list_my_posts(database: Path, author_id: str) -> list[dict]:
    return _select_posts(database, "p.author_id=?", (author_id,))


def create_post(database: Path, kind: str, values: dict, author: dict) -> dict:
    now = datetime.now(UTC).isoformat()
    post_id = str(uuid4())
    slug_base = re.sub(r"[^a-z0-9]+", "-", values["heading"].lower()).strip("-")[:100] or "post"
    slug = f"{slug_base}-{post_id[:8]}"
    requested_status = values.get("status")
    status = "pending" if kind == "blog" else (requested_status if requested_status in {"published", "scheduled"} else "published")
    scheduled_at = values.get("scheduled_at") if status == "scheduled" else None
    with connect(database) as conn:
        conn.execute("""
            INSERT INTO editorial_posts(id,slug,kind,category,heading,subheading,excerpt,body,author_id,author_name,video_url,external_url,status,created_at,updated_at,published_at,rejection_reason,scheduled_at)
            VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
        """, (post_id, slug, kind, values["category"].strip(), values["heading"].strip(), values.get("subheading"), values.get("excerpt", "").strip(), values["body"].strip(), author["id"], author["display_name"], values.get("video_url"), values.get("external_url"), status, now, now, now if status == "published" else None, None, scheduled_at))
    return get_post_by_id(database, post_id)


def get_post_by_id(database: Path, post_id: str) -> dict | None:
    rows = _select_posts(database, "p.id=?", (post_id,))
    return rows[0] if rows else None


def get_post_by_slug(database: Path, slug: str) -> dict | None:
    rows = _select_posts(database, "p.slug=?", (slug,))
    return rows[0] if rows else None


def update_post(database: Path, post_id: str, values: dict, *, force_status: str | None = None) -> dict | None:
    existing = get_post_by_id(database, post_id)
    if not existing:
        return None
    now = datetime.now(UTC).isoformat()
    status = force_status if force_status is not None else (values.get("status") or existing["status"])
    published_at = existing["published_at"] or (now if status == "published" else None)
    scheduled_at = values.get("scheduled_at", existing.get("scheduled_at")) if status == "scheduled" else None
    with connect(database) as conn:
        conn.execute("""
            UPDATE editorial_posts SET category=?, heading=?, subheading=?, excerpt=?, body=?, video_url=?, external_url=?, status=?, updated_at=?, published_at=?, rejection_reason=?, scheduled_at=? WHERE id=?
        """, (values.get("category", existing["category"]), values.get("heading", existing["heading"]), values.get("subheading", existing["subheading"]), values.get("excerpt", existing["excerpt"]), values.get("body", existing["body"]), values.get("video_url", existing["video_url"]), values.get("external_url", existing["external_url"]), status, now, published_at if status == "published" else None, values.get("rejection_reason", existing.get("rejection_reason")) if status == "rejected" else None, scheduled_at, post_id))
    return get_post_by_id(database, post_id)


def delete_post(database: Path, post_id: str) -> None:
    with connect(database) as conn:
        conn.execute("DELETE FROM post_likes WHERE post_id=?", (post_id,))
        conn.execute("DELETE FROM post_comments WHERE post_id=?", (post_id,))
        conn.execute("DELETE FROM content_assets WHERE post_id=?", (post_id,))
        conn.execute("DELETE FROM editorial_posts WHERE id=?", (post_id,))


def add_asset(database: Path, post_id: str, kind: str, asset: dict) -> dict:
    asset_id = str(uuid4())
    now = datetime.now(UTC).isoformat()
    with connect(database) as conn:
        if kind == "thumbnail":
            conn.execute("DELETE FROM content_assets WHERE post_id=? AND kind='thumbnail'", (post_id,))
        conn.execute("INSERT INTO content_assets(id,post_id,kind,storage_key,media_type,original_name,created_at) VALUES(?,?,?,?,?,?,?)", (asset_id, post_id, kind, asset["storage_key"], asset["media_type"], asset["original_name"], now))
        row = conn.execute("SELECT id,post_id,kind,media_type,original_name FROM content_assets WHERE id=?", (asset_id,)).fetchone()
    result = dict(row)
    result["url"] = f"/api/content/assets/{asset_id}"
    return result


def get_asset(database: Path, asset_id: str) -> dict | None:
    with connect(database) as conn:
        row = conn.execute("""
            SELECT a.*, p.author_id, p.status AS post_status
            FROM content_assets a JOIN editorial_posts p ON p.id=a.post_id WHERE a.id=?
        """, (asset_id,)).fetchone()
    return dict(row) if row else None


def add_like(database: Path, post_id: str, user_id: str) -> int:
    with connect(database) as conn:
        conn.execute("INSERT INTO post_likes(post_id,user_id,created_at) VALUES(?,?,?) ON CONFLICT(post_id,user_id) DO NOTHING", (post_id, user_id, datetime.now(UTC).isoformat()))
        row = conn.execute("SELECT COUNT(*) FROM post_likes WHERE post_id=?", (post_id,)).fetchone()
    return int(row[0])


def remove_like(database: Path, post_id: str, user_id: str) -> int:
    with connect(database) as conn:
        conn.execute("DELETE FROM post_likes WHERE post_id=? AND user_id=?", (post_id, user_id))
        row = conn.execute("SELECT COUNT(*) FROM post_likes WHERE post_id=?", (post_id,)).fetchone()
    return int(row[0])


def list_comments(database: Path, post_id: str) -> list[dict]:
    with connect(database) as conn:
        rows = conn.execute("SELECT id,post_id,author_name,body,created_at FROM post_comments WHERE post_id=? AND status='published' ORDER BY created_at", (post_id,)).fetchall()
    return [dict(row) for row in rows]


def add_comment(database: Path, post_id: str, user: dict, body: str) -> dict:
    comment_id = str(uuid4())
    now = datetime.now(UTC).isoformat()
    with connect(database) as conn:
        conn.execute("INSERT INTO post_comments(id,post_id,user_id,author_name,body,created_at,status) VALUES(?,?,?,?,?,?,'published')", (comment_id, post_id, user["id"], user["display_name"], body.strip(), now))
        row = conn.execute("SELECT id,post_id,author_name,body,created_at FROM post_comments WHERE id=?", (comment_id,)).fetchone()
    return dict(row)


def public_support_page(database: Path) -> dict:
    import json
    with connect(database) as conn:
        row = conn.execute("SELECT content_json FROM content_pages WHERE slug='student-support'").fetchone()
    if not row:
        return SUPPORT_DEFAULTS
    stored = json.loads(row[0])
    return {lang: {**SUPPORT_DEFAULTS[lang], **stored.get(lang, {})} for lang in ("en", "si")}


def update_support_page(database: Path, content: dict) -> dict:
    import json
    now = datetime.now(UTC).isoformat()
    merged = {lang: {**SUPPORT_DEFAULTS[lang], **content.get(lang, {})} for lang in ("en", "si")}
    with connect(database) as conn:
        conn.execute("INSERT INTO content_pages(slug,content_json,updated_at) VALUES('student-support',?,?) ON CONFLICT(slug) DO UPDATE SET content_json=excluded.content_json, updated_at=excluded.updated_at", (json.dumps(merged, ensure_ascii=False), now))
    return merged
