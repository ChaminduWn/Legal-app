from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import urlsplit
from uuid import uuid4

from fastapi import APIRouter, Depends, File, Form, HTTPException, Request, UploadFile
from fastapi.responses import FileResponse

from app.config import get_settings
from app.dependencies import get_current_user, require_admin
from app.schemas import ContentPostCreate, ContentPostUpdate, PostCommentCreate, SupportPageUpdate
from app.services.auth import COOKIE_NAME, session_account
from app.services.content import (
    add_asset, add_comment, add_like, create_post, delete_post, get_asset,
    get_post_by_id, get_post_by_slug, list_admin_posts, list_comments,
    list_my_posts, list_public_posts, public_support_page, remove_like,
    update_post, update_support_page,
)
from app.services.storage import store_file
from app.db import connect

router = APIRouter()


def _check_links(video_url: str | None, external_url: str | None) -> None:
    if external_url:
        parsed = urlsplit(external_url)
        if parsed.scheme != "https" or not parsed.hostname:
            raise HTTPException(status_code=400, detail="External links must use https.")
    if video_url:
        parsed = urlsplit(video_url)
        host = (parsed.hostname or "").lower().removeprefix("www.")
        if parsed.scheme != "https" or host not in {"youtube.com", "m.youtube.com", "youtu.be", "facebook.com", "m.facebook.com", "fb.watch"}:
            raise HTTPException(status_code=400, detail="Video must be a YouTube or Facebook video link.")


@router.get("/api/content/posts")
def public_posts(kind: str):
    if kind not in {"blog", "news", "advertisement"}:
        raise HTTPException(status_code=400, detail="Unknown content type.")
    return list_public_posts(get_settings().legal_ai_database, kind)


@router.get("/api/content/posts/{slug}")
def read_post(slug: str, request: Request):
    settings = get_settings()
    post = get_post_by_slug(settings.legal_ai_database, slug)
    if not post:
        raise HTTPException(status_code=404, detail="Post not found.")
    caller = session_account(request.cookies.get(COOKIE_NAME), settings)
    if post["status"] != "published" and (not caller or (caller["id"] != post["author_id"] and caller["role"] != "admin")):
        raise HTTPException(status_code=404, detail="Post not found.")
    with connect(settings.legal_ai_database) as conn:
        assets = conn.execute("SELECT id,kind,media_type,original_name FROM content_assets WHERE post_id=? ORDER BY created_at", (post["id"],)).fetchall()
        like_row = conn.execute("SELECT 1 FROM post_likes WHERE post_id=? AND user_id=?", (post["id"], caller["id"] if caller else "")).fetchone()
    post["assets"] = [{**dict(asset), "url": f"/api/content/assets/{asset['id']}"} for asset in assets]
    post["liked"] = bool(like_row)
    post["comments"] = list_comments(settings.legal_ai_database, post["id"]) if post["status"] == "published" else []
    return post


@router.post("/api/content/posts")
def submit_post(request: ContentPostCreate, account: dict = Depends(get_current_user)):
    if request.kind != "blog" and account["role"] != "admin":
        raise HTTPException(status_code=403, detail="Only administrators can publish news or advertisements.")
    _check_links(request.video_url, request.external_url)
    return create_post(get_settings().legal_ai_database, request.kind, request.model_dump(), account)


@router.get("/api/content/mine")
def my_posts(account: dict = Depends(get_current_user)):
    return list_my_posts(get_settings().legal_ai_database, account["id"])


@router.get("/api/admin/content/posts", dependencies=[Depends(require_admin)])
def admin_posts(kind: str, status: str | None = None):
    if kind not in {"blog", "news", "advertisement"}:
        raise HTTPException(status_code=400, detail="Unknown content type.")
    if status and status not in {"pending", "published", "rejected", "scheduled"}:
        raise HTTPException(status_code=400, detail="Unknown review status.")
    return list_admin_posts(get_settings().legal_ai_database, kind, status)


@router.patch("/api/admin/content/posts/{post_id}", dependencies=[Depends(require_admin)])
def admin_update_post(post_id: str, update: ContentPostUpdate):
    _check_links(update.video_url, update.external_url)
    result = update_post(get_settings().legal_ai_database, post_id, update.model_dump())
    if not result:
        raise HTTPException(status_code=404, detail="Post not found.")
    return result


@router.delete("/api/admin/content/posts/{post_id}", dependencies=[Depends(require_admin)])
def admin_delete_post(post_id: str):
    if not get_post_by_id(get_settings().legal_ai_database, post_id):
        raise HTTPException(status_code=404, detail="Post not found.")
    delete_post(get_settings().legal_ai_database, post_id)
    return {"status": "deleted"}


@router.put("/api/content/posts/{post_id}")
def edit_own_post(post_id: str, update: ContentPostUpdate, account: dict = Depends(get_current_user)):
    existing = get_post_by_id(get_settings().legal_ai_database, post_id)
    if not existing or (account["role"] != "admin" and existing["author_id"] != account["id"]):
        raise HTTPException(status_code=404, detail="Post not found.")
    if account["role"] != "admin" and (existing["kind"] != "blog" or existing["status"] == "published"):
        raise HTTPException(status_code=403, detail="Only your unpublished blog posts can be edited.")
    _check_links(update.video_url, update.external_url)
    values = update.model_dump()
    if account["role"] != "admin":
        values["status"] = "pending"
    return update_post(get_settings().legal_ai_database, post_id, values)


@router.post("/api/content/posts/{post_id}/assets")
async def upload_post_asset(post_id: str, kind: str = Form(...), file: UploadFile = File(...), account: dict = Depends(get_current_user)):
    settings = get_settings()
    post = get_post_by_id(settings.legal_ai_database, post_id)
    if not post or (account["role"] != "admin" and post["author_id"] != account["id"]):
        raise HTTPException(status_code=404, detail="Post not found.")
    if kind not in {"thumbnail", "image", "pdf"}:
        raise HTTPException(status_code=400, detail="Choose thumbnail, image, or pdf for the file type.")
    extensions = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp", "application/pdf": ".pdf"}
    suffix = extensions.get(file.content_type or "")
    if not suffix or (kind == "pdf") != (suffix == ".pdf"):
        raise HTTPException(status_code=400, detail="Upload a JPG, PNG, WebP photo, or PDF document.")
    max_size = 20 * 1024 * 1024 if suffix == ".pdf" else 8 * 1024 * 1024
    try:
        with TemporaryDirectory(prefix="neethi-content-") as temp:
            destination = Path(temp) / f"upload{suffix}"
            size = 0
            header = b""
            with destination.open("wb") as stream:
                while chunk := await file.read(1024 * 1024):
                    if not header:
                        header = chunk[:12]
                    size += len(chunk)
                    if size > max_size:
                        raise HTTPException(status_code=413, detail=f"This file exceeds the {max_size // (1024 * 1024)} MB limit.")
                    stream.write(chunk)
            valid = (suffix == ".pdf" and header.startswith(b"%PDF-")) or (suffix == ".jpg" and header.startswith(b"\xff\xd8\xff")) or (suffix == ".png" and header.startswith(b"\x89PNG\r\n\x1a\n")) or (suffix == ".webp" and header.startswith(b"RIFF") and header[8:12] == b"WEBP")
            if not size or not valid:
                raise HTTPException(status_code=400, detail="File content does not match its extension.")
            asset = store_file(settings.legal_ai_storage_root, destination)
            return add_asset(settings.legal_ai_database, post_id, kind, asset)
    finally:
        await file.close()


@router.get("/api/content/assets/{asset_id}")
def read_content_asset(asset_id: str, request: Request):
    settings = get_settings()
    asset = get_asset(settings.legal_ai_database, asset_id)
    if not asset:
        raise HTTPException(status_code=404, detail="File not found.")
    caller = session_account(request.cookies.get(COOKIE_NAME), settings)
    if asset["post_status"] != "published" and (not caller or (caller["id"] != asset["author_id"] and caller["role"] != "admin")):
        raise HTTPException(status_code=404, detail="File not found.")
    root = settings.legal_ai_storage_root.resolve()
    path = (root / asset["storage_key"]).resolve()
    if not path.is_relative_to(root) or not path.is_file():
        raise HTTPException(status_code=404, detail="File not found.")
    return FileResponse(path, media_type=asset["media_type"], filename=asset["original_name"], content_disposition_type="inline", headers={"X-Content-Type-Options": "nosniff"})


@router.post("/api/content/posts/{post_id}/likes")
def like_post(post_id: str, account: dict = Depends(get_current_user)):
    post = get_post_by_id(get_settings().legal_ai_database, post_id)
    if not post or post["status"] != "published":
        raise HTTPException(status_code=404, detail="Post not found.")
    count = add_like(get_settings().legal_ai_database, post_id, account["id"])
    return {"liked": True, "like_count": count}


@router.delete("/api/content/posts/{post_id}/likes")
def unlike_post(post_id: str, account: dict = Depends(get_current_user)):
    post = get_post_by_id(get_settings().legal_ai_database, post_id)
    if not post or post["status"] != "published":
        raise HTTPException(status_code=404, detail="Post not found.")
    count = remove_like(get_settings().legal_ai_database, post_id, account["id"])
    return {"liked": False, "like_count": count}


@router.get("/api/content/posts/{post_id}/comments")
def post_comments(post_id: str):
    post = get_post_by_id(get_settings().legal_ai_database, post_id)
    if not post or post["status"] != "published":
        raise HTTPException(status_code=404, detail="Post not found.")
    return list_comments(get_settings().legal_ai_database, post_id)


@router.post("/api/content/posts/{post_id}/comments")
def comment_on_post(post_id: str, comment: PostCommentCreate, account: dict = Depends(get_current_user)):
    post = get_post_by_id(get_settings().legal_ai_database, post_id)
    if not post or post["status"] != "published":
        raise HTTPException(status_code=404, detail="Post not found.")
    return add_comment(get_settings().legal_ai_database, post_id, account, comment.body)


@router.get("/api/content/pages/student-support")
def student_support_page():
    return public_support_page(get_settings().legal_ai_database)


@router.put("/api/admin/content/pages/student-support", dependencies=[Depends(require_admin)])
def save_student_support_page(content: SupportPageUpdate):
    return update_support_page(get_settings().legal_ai_database, content.model_dump())
