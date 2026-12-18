from datetime import UTC, datetime
from uuid import uuid4
from fastapi import APIRouter, Depends, HTTPException
from app.config import get_settings
from app.db import connect
from app.schemas import ContactMessageRequest
from app.services.site_content import get_site_content, save_site_content, reset_site_content
from app.services.admin_dashboard import get_ai_answers_enabled

from app.dependencies import require_admin
router = APIRouter()


@router.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}

@router.get("/api/site-content")
def read_site_content():
    return get_site_content(get_settings().legal_ai_database)

@router.get("/api/ai-answers/status")
def ai_answer_availability():
    return {"enabled": get_ai_answers_enabled(get_settings().legal_ai_database)}

@router.put("/api/admin/site-content", dependencies=[Depends(require_admin)])
def update_admin_site_content(content: dict):
    if not isinstance(content, dict) or "en" not in content or "si" not in content:
        raise HTTPException(status_code=400, detail="Invalid site content format. Both 'en' and 'si' are required.")
    saved = save_site_content(get_settings().legal_ai_database, content)
    return {"status": "ok", "content": saved}

@router.post("/api/admin/site-content/reset", dependencies=[Depends(require_admin)])
def reset_admin_site_content():
    saved = reset_site_content(get_settings().legal_ai_database)
    return {"status": "ok", "content": saved}


@router.post("/api/contact")
def send_contact_message(message: ContactMessageRequest):
    with connect(get_settings().legal_ai_database) as connection:
        connection.execute(
            "INSERT INTO contact_messages (id, name, email, message, created_at, status) VALUES (?, ?, ?, ?, ?, 'new')",
            (str(uuid4()), message.name.strip(), message.email.strip(), message.message.strip(), datetime.now(UTC).isoformat()),
        )
    return {"status": "received"}


@router.get("/api/admin/contact-messages", dependencies=[Depends(require_admin)])
def list_contact_messages():
    with connect(get_settings().legal_ai_database) as connection:
        rows = connection.execute("SELECT id, name, email, message, created_at, status FROM contact_messages ORDER BY created_at DESC LIMIT 200").fetchall()
    return [dict(row) for row in rows]

@router.patch("/api/admin/contact-messages/{message_id}", dependencies=[Depends(require_admin)])
def update_contact_message(message_id: str, update: dict):
    status = update.get("status")
    if status not in {"new", "contacted", "closed"}:
        raise HTTPException(status_code=400, detail="Status must be new, contacted, or closed.")
    with connect(get_settings().legal_ai_database) as connection:
        result = connection.execute("UPDATE contact_messages SET status=? WHERE id=?", (status, message_id))
        if result.rowcount == 0:
            raise HTTPException(status_code=404, detail="Contact message not found.")
    return {"id": message_id, "status": status}
