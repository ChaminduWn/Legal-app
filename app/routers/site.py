from fastapi import APIRouter, Depends, File, Form, HTTPException, Request, UploadFile
from app.config import get_settings
from app.services.site_content import get_site_content, save_site_content, reset_site_content

from app.dependencies import require_admin
router = APIRouter()


@router.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}

@router.get("/api/site-content")
def read_site_content():
    return get_site_content(get_settings().legal_ai_database)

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
