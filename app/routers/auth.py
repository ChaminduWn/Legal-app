from datetime import date
from datetime import UTC, datetime
import re
import uuid
from pathlib import Path
from tempfile import TemporaryDirectory
from fastapi import APIRouter, Depends, File, Form, HTTPException, Request, UploadFile
from fastapi.encoders import jsonable_encoder
from fastapi.responses import FileResponse, JSONResponse, RedirectResponse
from app.config import get_settings
from app.db import connect
from app.schemas import (
    AdminSection,
    PublicationApproval,
    ChatRequest,
    ChatResponse,
    DocumentMetadataUpdate,
    DocumentSummary,
    EvaluationSummary,
    PrepareRequest,
    PrepareResponse,
    SearchRequest,
    SearchResponse,
    SectionReviewUpdate,
    LegalRelationship,
    AuditEvent,
    ChangePasswordRequest,
    AccountRegistrationRequest,
    AccountLoginRequest,
    AccountAdminUpdate,
    ProfileUpdate,
)
from app.services.auth import (
    COOKIE_NAME, authenticate_account, create_account_session, session_account,
    update_admin_password, register_account, update_account_password,
)
from app.dependencies import get_current_user
from app.services.user_features import add_notification, list_notifications, mark_notifications_read, profile_photo_key, read_profile, read_public_author, save_profile, save_profile_photo
from app.services.storage import store_file

router = APIRouter()


@router.post("/api/auth/register")
def account_register(request: AccountRegistrationRequest):
    settings = get_settings()
    try:
        account = register_account(settings.legal_ai_database, request.display_name, request.username, request.email, request.password)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        if "unique" in str(exc).lower() or "duplicate" in str(exc).lower():
            raise HTTPException(status_code=409, detail="That username or email is already registered.") from exc
        raise
    response = JSONResponse(content=jsonable_encoder({"account": account}))
    add_notification(settings.legal_ai_database, account["id"], "Welcome to Neethi", "Your account is ready. You can update your profile and review service notifications from your account area.")
    response.set_cookie(COOKIE_NAME, create_account_session(account["id"], settings), max_age=settings.admin_session_hours * 3600, httponly=True, samesite="strict", secure=settings.environment == "production", path="/")
    return response

@router.post("/api/auth/login")
def account_login(request: AccountLoginRequest):
    settings = get_settings()
    account = authenticate_account(settings.legal_ai_database, request.identifier, request.password)
    if not account:
        raise HTTPException(status_code=401, detail="The sign-in details were not recognized, or this account is suspended.")
    safe_account = {key: account[key] for key in ("id", "username", "display_name", "email", "role", "status", "created_at", "last_login")}
    response = JSONResponse(content=jsonable_encoder({"account": safe_account}))
    response.set_cookie(COOKIE_NAME, create_account_session(account["id"], settings), max_age=settings.admin_session_hours * 3600, httponly=True, samesite="strict", secure=settings.environment == "production", path="/")
    return response

@router.post("/api/auth/admin-login")
def administrator_login(request: AccountLoginRequest):
    settings = get_settings()
    account = authenticate_account(settings.legal_ai_database, request.identifier, request.password)
    if not account or account["role"] != "admin":
        raise HTTPException(status_code=401, detail="Administrator sign-in details were not recognized.")
    safe_account = {key: account[key] for key in ("id", "username", "display_name", "email", "role", "status", "created_at", "last_login")}
    response = JSONResponse(content=jsonable_encoder({"account": safe_account}))
    response.set_cookie(COOKIE_NAME, create_account_session(account["id"], settings), max_age=settings.admin_session_hours * 3600, httponly=True, samesite="strict", secure=settings.environment == "production", path="/")
    return response

def _safe_account(account: dict) -> dict:
    """Return non-sensitive account fields safe for API responses."""
    return {
        key: account[key]
        for key in ("id", "username", "display_name", "email", "role", "status", "created_at", "last_login")
    }


@router.get("/api/auth/session")
def account_session(request: Request):
    """Return the active session account or null without failing on public pages."""
    account = session_account(request.cookies.get(COOKIE_NAME), get_settings())
    return {"account": _safe_account(account) if account else None}


@router.get("/api/auth/me")
def account_me(request: Request):
    account = session_account(request.cookies.get(COOKIE_NAME), get_settings())
    if not account:
        raise HTTPException(status_code=401, detail="Sign in to continue.")
    return _safe_account(account)

@router.post("/api/auth/logout")
def account_logout():
    response = JSONResponse({"status": "ok"})
    response.delete_cookie(COOKIE_NAME, path="/")
    return response


@router.get("/api/auth/profile")
def account_profile(account: dict = Depends(get_current_user)):
    return read_profile(get_settings().legal_ai_database, account["id"])


@router.get("/api/authors/{username}")
def public_author_profile(username: str):
    author = read_public_author(get_settings().legal_ai_database, username)
    if not author:
        raise HTTPException(status_code=404, detail="Public author profile not found.")
    return author


@router.post("/api/auth/profile/photo")
async def upload_profile_photo(photo: UploadFile = File(...), account: dict = Depends(get_current_user)):
    settings = get_settings()
    media_types = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp"}
    suffix = media_types.get(photo.content_type or "")
    if not suffix:
        raise HTTPException(status_code=400, detail="Choose a JPG, PNG, or WebP image.")
    try:
        with TemporaryDirectory(prefix="neethi-profile-") as temporary:
            destination = Path(temporary) / f"profile{suffix}"
            size = 0
            header = b""
            with destination.open("wb") as stream:
                while chunk := await photo.read(1024 * 1024):
                    if not header:
                        header = chunk[:12]
                    size += len(chunk)
                    if size > 5 * 1024 * 1024:
                        raise HTTPException(status_code=413, detail="Profile photos must be 5 MB or smaller.")
                    stream.write(chunk)
            valid_header = (suffix == ".jpg" and header.startswith(b"\xff\xd8\xff")) or (suffix == ".png" and header.startswith(b"\x89PNG\r\n\x1a\n")) or (suffix == ".webp" and header.startswith(b"RIFF") and header[8:12] == b"WEBP")
            if not size or not valid_header:
                raise HTTPException(status_code=400, detail="The uploaded file does not match its image type.")
            asset = store_file(settings.legal_ai_storage_root, destination)
            save_profile_photo(settings.legal_ai_database, account["id"], asset["storage_key"])
            return {"profile_picture": f"/api/profile-photos/{account['id']}"}
    finally:
        await photo.close()


@router.get("/api/profile-photos/{user_id}")
def read_profile_photo(user_id: str, request: Request):
    settings = get_settings()
    key = profile_photo_key(settings.legal_ai_database, user_id)
    if not key or not re.fullmatch(r"[0-9a-f]{2}/[0-9a-f]{64}\.(?:jpg|jpeg|png|webp)", key):
        raise HTTPException(status_code=404, detail="Profile photo not found.")
    profile = read_profile(settings.legal_ai_database, user_id)
    caller = session_account(request.cookies.get(COOKIE_NAME), settings)
    if not profile["public_author"] and (not caller or (caller["id"] != user_id and caller["role"] != "admin")):
        raise HTTPException(status_code=404, detail="Profile photo not found.")
    root = settings.legal_ai_storage_root.resolve()
    path = (root / key).resolve()
    if not path.is_relative_to(root) or not path.is_file():
        raise HTTPException(status_code=404, detail="Profile photo not found.")
    media_type = {".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp"}[path.suffix.lower()]
    cache = "public, max-age=3600" if profile["public_author"] else "private, no-store"
    return FileResponse(path, media_type=media_type, headers={"Cache-Control": cache, "X-Content-Type-Options": "nosniff"})


@router.put("/api/auth/profile")
def update_account_profile(profile: ProfileUpdate, account: dict = Depends(get_current_user)):
    if profile.birthday and profile.birthday > date.today():
        raise HTTPException(status_code=400, detail="Birthday cannot be in the future.")
    picture = profile.profile_picture.strip() if profile.profile_picture else None
    if picture == f"/api/profile-photos/{account['id']}":
        pass
    elif picture and not picture.startswith(("https://", "http://")):
        raise HTTPException(status_code=400, detail="Profile photo must be an http or https image URL.")
    links = {}
    for key in ("linkedin_url", "website_url"):
        value = getattr(profile, key)
        if value and not value.startswith("https://"):
            raise HTTPException(status_code=400, detail="Profile links must use https.")
        links[key] = value.strip() if value else None
    values = profile.model_dump()
    values["profile_picture"] = picture
    values["birthday"] = profile.birthday.isoformat() if profile.birthday else None
    values.update(links)
    try:
        return save_profile(get_settings().legal_ai_database, account["id"], values)
    except ValueError as exc:
        detail = str(exc)
        status_code = 429 if "change your username again" in detail else 409 if "already in use" in detail else 400
        raise HTTPException(status_code=status_code, detail=detail) from exc
    except Exception as exc:
        if "unique" in str(exc).lower() or "duplicate" in str(exc).lower():
            raise HTTPException(status_code=409, detail="That username is already in use.") from exc
        raise


@router.post("/api/auth/change-password")
def change_account_password(request: ChangePasswordRequest, account: dict = Depends(get_current_user)):
    if request.new_password != request.confirm_password:
        raise HTTPException(status_code=400, detail="New passwords do not match.")
    try:
        update_account_password(get_settings().legal_ai_database, account["id"], request.current_password, request.new_password)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return {"status": "ok"}


@router.get("/api/auth/notifications")
def account_notifications(account: dict = Depends(get_current_user)):
    return list_notifications(get_settings().legal_ai_database, account["id"])


@router.post("/api/auth/notifications/read")
def read_account_notifications(account: dict = Depends(get_current_user)):
    mark_notifications_read(get_settings().legal_ai_database, account["id"])
    return {"status": "ok"}

@router.get("/api/auth/bookmarks")
def account_bookmarks(account: dict = Depends(get_current_user)):
    with connect(get_settings().legal_ai_database) as conn:
        return [dict(row) for row in conn.execute("SELECT item_key AS id, item_type AS type, title, description, href, created_at FROM user_bookmarks WHERE user_id = ? ORDER BY created_at DESC", (account["id"],))]

@router.post("/api/auth/bookmarks")
def add_account_bookmark(item: dict, account: dict = Depends(get_current_user)):
    required = {"id", "type", "title"}
    if not required.issubset(item) or not all(isinstance(item[k], str) and item[k].strip() for k in required):
        raise HTTPException(status_code=400, detail="A bookmark needs an id, type, and title.")
    with connect(get_settings().legal_ai_database) as conn:
        conn.execute("INSERT OR REPLACE INTO user_bookmarks (id, user_id, item_key, item_type, title, description, href, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, COALESCE((SELECT created_at FROM user_bookmarks WHERE user_id=? AND item_key=?), ?))", (str(uuid.uuid4()), account["id"], item["id"], item["type"], item["title"], item.get("description"), item.get("href"), account["id"], item["id"], datetime.now(UTC).isoformat()))
    return {"status": "saved"}

@router.delete("/api/auth/bookmarks/{item_key}")
def remove_account_bookmark(item_key: str, account: dict = Depends(get_current_user)):
    with connect(get_settings().legal_ai_database) as conn:
        conn.execute("DELETE FROM user_bookmarks WHERE user_id = ? AND item_key = ?", (account["id"], item_key))
    return {"status": "removed"}

@router.get("/api/legal-topics")
def legal_topics():
    with connect(get_settings().legal_ai_database) as conn:
        return [dict(row) for row in conn.execute("SELECT topic_id, name FROM legal_topics ORDER BY name")]

@router.get("/api/auth/topic-subscriptions")
def topic_subscriptions(account: dict = Depends(get_current_user)):
    with connect(get_settings().legal_ai_database) as conn:
        return [dict(row) for row in conn.execute("SELECT topic_id, created_at FROM user_topic_subscriptions WHERE user_id = ?", (account["id"],))]

@router.post("/api/auth/topic-subscriptions/{topic_id}")
def subscribe_topic(topic_id: str, account: dict = Depends(get_current_user)):
    with connect(get_settings().legal_ai_database) as conn:
        if not conn.execute("SELECT 1 FROM legal_topics WHERE topic_id = ?", (topic_id,)).fetchone():
            raise HTTPException(status_code=404, detail="Legal topic not found.")
        conn.execute("INSERT OR IGNORE INTO user_topic_subscriptions VALUES (?, ?, ?)", (account["id"], topic_id, datetime.now(UTC).isoformat()))
    return {"status": "subscribed", "topic_id": topic_id}

@router.delete("/api/auth/topic-subscriptions/{topic_id}")
def unsubscribe_topic(topic_id: str, account: dict = Depends(get_current_user)):
    with connect(get_settings().legal_ai_database) as conn:
        conn.execute("DELETE FROM user_topic_subscriptions WHERE user_id = ? AND topic_id = ?", (account["id"], topic_id))
    return {"status": "unsubscribed", "topic_id": topic_id}

@router.post("/api/admin/change-password")
def admin_change_password(request: ChangePasswordRequest, req: Request):
    settings = get_settings()
    token = req.cookies.get(COOKIE_NAME)
    account = session_account(token, settings)
    if not account or account["role"] != "admin":
        raise HTTPException(status_code=401, detail="Admin sign-in required.")
    if request.new_password != request.confirm_password:
        raise HTTPException(status_code=400, detail="New passwords do not match.")
    try:
        update_admin_password(
            settings.legal_ai_database,
            account["username"],
            request.current_password,
            request.new_password,
            settings,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    return {"status": "ok", "message": "Password changed successfully."}
