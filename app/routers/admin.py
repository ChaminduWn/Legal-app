from pathlib import Path
from tempfile import NamedTemporaryFile, TemporaryDirectory
from uuid import uuid4
from datetime import UTC, datetime
from zipfile import ZipFile, BadZipFile
from html import unescape
import re
from dataclasses import replace
from app.services.storage import store_file, register_asset, resolve_asset
from pypdf import PdfReader
from app.services.backup import create_backup, restore_backup
from app.services.imports import import_pdf_document, import_scanned_pages
from app.services.admin_dashboard import (AdminOperationError, get_overview, list_accounts, read_account_profile, update_account as update_dashboard_account, delete_account as delete_dashboard_account, get_library_status, list_topics, get_ai_answers_enabled, set_ai_answers_enabled, get_focus_mode_enabled, set_focus_mode_enabled, list_tool_rules, save_tool_rule, latest_verified_tool_rule, calculate_verified_tool, transition_tool_rule, tool_rule_audit)
from pathlib import Path
from fastapi import APIRouter, Depends, File, Form, HTTPException, Request, UploadFile
from fastapi.responses import FileResponse, JSONResponse, RedirectResponse
from starlette.background import BackgroundTask
from app.services.admin import (
    document_sections,
    initialize_admin,
    list_documents,
    resolve_pdf,
    save_document_metadata,
    save_section_review,
    register_import,
    approve_document,
    relationships,
    audit_events,
    commit_import,
)
from app.config import get_settings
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
    AiAnswerSettingUpdate,
)
from app.rag.extract import extract_pdf, extract_images
from app.rag.store import (
    initialize,
    connect,
    replace_document_chunks,
    retrieval_mode,
    search,
)
from app.services.auth import (
    COOKIE_NAME, authenticate_account, create_account_session, session_account,
    update_admin_password,
)

from app.dependencies import require_admin
router = APIRouter(dependencies=[Depends(require_admin)])
WORKSPACE_DIR = Path(__file__).resolve().parents[2]

def _extract_tool_source_text(path: Path, raw: bytes) -> tuple[str, str]:
    suffix = path.suffix.lower()
    if suffix == ".pdf":
        try: return "\n".join((page.extract_text() or "") for page in PdfReader(str(path)).pages[:10]), "pdf_text"
        except Exception: return "", "pdf_extraction_failed"
    if suffix in {".txt", ".html"}:
        return unescape(raw.decode("utf-8", errors="ignore")[:50000]), "text"
    if suffix == ".docx":
        try:
            with ZipFile(path) as archive:
                xml = archive.read("word/document.xml").decode("utf-8", errors="ignore")
            text = re.sub(r"</w:p>|</w:tr>", "\n", xml)
            text = re.sub(r"<[^>]+>", "", text)
            return unescape(text)[:50000], "docx_text"
        except (BadZipFile, KeyError, OSError): return "", "docx_extraction_failed"
    if suffix == ".doc": return "", "legacy_doc_requires_conversion"
    return "", "unsupported"

def _suggest_source_dates(text: str) -> list[str]:
    patterns = [
        r"\b(?:19|20)\d{2}[-/.](?:0?[1-9]|1[0-2])[-/.](?:0?[1-9]|[12]\d|3[01])\b",
        r"\b(?:0?[1-9]|[12]\d|3[01])[-/.](?:0?[1-9]|1[0-2])[-/.](?:19|20)\d{2}\b",
        r"\b(?:0?[1-9]|[12]\d|3[01])\s+(?:January|February|March|April|May|June|July|August|September|October|November|December),?\s+(?:19|20)\d{2}\b",
        r"\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+(?:0?[1-9]|[12]\d|3[01]),?\s+(?:19|20)\d{2}\b",
    ]
    found = []
    for pattern in patterns:
        for value in re.findall(pattern, text, flags=re.IGNORECASE):
            if value not in found: found.append(value)
    years = re.findall(r"\b(?:19|20)\d{2}\b", text)
    for year in years:
        if year not in found: found.append(year)
    return found[:20]


@router.get("/api/admin/backup")
async def download_admin_backup():
    """Download the database and every immutable original file it references."""
    settings = get_settings()
    temp = NamedTemporaryFile(prefix="neethi-backup-", suffix=".zip", delete=False)
    archive = Path(temp.name)
    temp.close()
    try:
        create_backup(settings, archive)
    except RuntimeError as exc:
        archive.unlink(missing_ok=True)
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception:
        archive.unlink(missing_ok=True)
        raise
    filename = f"neethi-backup-{datetime.now(UTC).strftime('%Y%m%d-%H%M%S')}.zip"
    return FileResponse(archive, media_type="application/zip", filename=filename,
                        background=BackgroundTask(archive.unlink, missing_ok=True))

@router.post("/api/admin/restore")
async def upload_admin_backup(file: UploadFile = File(...)):
    """Restore a validated backup; PostgreSQL applies the database dump atomically."""
    temp = NamedTemporaryFile(prefix="neethi-restore-", suffix=".zip", delete=False)
    upload_path = Path(temp.name)
    temp.close()
    try:
        with upload_path.open("wb") as destination:
            while chunk := await file.read(1024 * 1024):
                destination.write(chunk)
        restored_files = restore_backup(get_settings(), upload_path)
        return {"status": "restored", "original_files": restored_files}
    except RuntimeError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    finally:
        upload_path.unlink(missing_ok=True)
        await file.close()

@router.get("/api/admin/documents", response_model=list[DocumentSummary])
def admin_documents() -> list[DocumentSummary]:
    return list_documents(get_settings().legal_ai_database)

@router.get("/api/admin/overview")
def admin_overview():
    return get_overview(get_settings().legal_ai_database)

@router.get("/api/admin/settings/ai-answers")
def read_ai_answer_setting():
    return {"enabled": get_ai_answers_enabled(get_settings().legal_ai_database)}

@router.put("/api/admin/settings/ai-answers")
def update_ai_answer_setting(update: AiAnswerSettingUpdate):
    enabled = set_ai_answers_enabled(get_settings().legal_ai_database, update.enabled)
    return {"enabled": enabled}

@router.get("/api/admin/settings/focus-mode")
def read_focus_mode_setting(): return {"enabled": get_focus_mode_enabled(get_settings().legal_ai_database)}

@router.put("/api/admin/settings/focus-mode")
def update_focus_mode_setting(update: AiAnswerSettingUpdate): return {"enabled": set_focus_mode_enabled(get_settings().legal_ai_database, update.enabled)}

@router.get("/api/admin/legal-tools/rules")
def admin_tool_rules(tool_key: str | None = None): return list_tool_rules(get_settings().legal_ai_database, tool_key)

@router.get("/api/legal-tools/rules/{tool_key}")
def public_tool_rule(tool_key: str, jurisdiction: str = "Sri Lanka", as_of: str | None = None):
    rule = latest_verified_tool_rule(get_settings().legal_ai_database, tool_key, jurisdiction, as_of)
    if not rule: raise HTTPException(status_code=404, detail="No verified rule is available for this tool and date.")
    return rule

@router.post("/api/legal-tools/calculate/{tool_key}")
def calculate_public_tool(tool_key: str, payload: dict):
    try: return calculate_verified_tool(get_settings().legal_ai_database, tool_key, payload, payload.get("jurisdiction", "Sri Lanka"), payload.get("as_of"))
    except AdminOperationError as exc: raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc

@router.post("/api/admin/legal-tools/rules")
def admin_save_tool_rule(rule: dict):
    required = {"tool_key", "category", "source_title", "source_type", "source_url", "effective_from", "formula"}
    missing = required - rule.keys()
    if missing: raise HTTPException(status_code=400, detail=f"Missing fields: {', '.join(sorted(missing))}.")
    try: return save_tool_rule(get_settings().legal_ai_database, rule)
    except AdminOperationError as exc: raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc

@router.post("/api/admin/legal-tools/rules/{rule_id}/workflow/{action}")
def admin_tool_workflow(rule_id: str, action: str, payload: dict | None = None):
    try: return transition_tool_rule(get_settings().legal_ai_database, rule_id, action, (payload or {}).get("actor", "admin"), (payload or {}).get("details", ""))
    except AdminOperationError as exc: raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc

@router.get("/api/admin/legal-tools/rules/{rule_id}/audit")
def admin_tool_rule_audit(rule_id: str): return tool_rule_audit(get_settings().legal_ai_database, rule_id)

@router.post("/api/admin/legal-tools/sources")
async def admin_upload_tool_source(source: UploadFile = File(...)):
    settings = get_settings(); safe_name = Path(source.filename or "source").name
    if Path(safe_name).suffix.lower() not in {".pdf", ".doc", ".docx", ".txt", ".html"}:
        raise HTTPException(status_code=400, detail="Upload a PDF, document, text, or HTML source.")
    target_dir = settings.legal_ai_storage_root / "tool-sources"; target_dir.mkdir(parents=True, exist_ok=True)
    target = target_dir / f"{uuid4()}-{safe_name}"
    target.write_bytes(await source.read())
    raw = target.read_bytes()
    text, extraction_method = _extract_tool_source_text(target, raw)
    dates = _suggest_source_dates(text)
    title = next((line.strip() for line in text.splitlines() if len(line.strip()) >= 8), safe_name)
    return {"source_file": str(target.relative_to(settings.legal_ai_storage_root)).replace("\\", "/"), "original_name": safe_name, "suggested_title": title[:300], "suggested_dates": dates, "extraction_method": extraction_method, "date_note": "Dates are suggestions only. Confirm publication and effective dates manually."}

@router.get("/api/admin/users")
def admin_users():
    return list_accounts(get_settings().legal_ai_database)

@router.get("/api/admin/users/{account_id}")
def admin_user_profile(account_id: str):
    try:
        return read_account_profile(get_settings().legal_ai_database, account_id)
    except AdminOperationError as exc:
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc

@router.patch("/api/admin/users/{account_id}")
def update_account_access(account_id: str, update: AccountAdminUpdate, request: Request):
    actor = session_account(request.cookies.get(COOKIE_NAME), get_settings())
    try:
        return update_dashboard_account(get_settings().legal_ai_database, account_id, actor, update.role, update.status)
    except AdminOperationError as exc:
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc

@router.delete("/api/admin/users/{account_id}")
def delete_account(account_id: str, request: Request):
    actor = session_account(request.cookies.get(COOKIE_NAME), get_settings())
    try:
        return delete_dashboard_account(get_settings().legal_ai_database, account_id, actor)
    except AdminOperationError as exc:
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc

@router.get(
    "/api/admin/documents/{source_file:path}/sections",
    response_model=list[AdminSection],
)
def admin_document_sections(source_file: str) -> list[AdminSection]:
    sections = document_sections(get_settings().legal_ai_database, source_file)
    if not sections:
        with connect(get_settings().legal_ai_database) as connection:
            known = connection.execute("SELECT 1 FROM document_records WHERE source_file=?",(source_file,)).fetchone()
        if not known:
            raise HTTPException(status_code=404, detail="Document not found.")
    return sections

@router.put("/api/admin/documents/{source_file:path}")
def update_document_metadata(
    source_file: str, update: DocumentMetadataUpdate
) -> dict[str, str]:
    try:
        save_document_metadata(get_settings().legal_ai_database, source_file, update)
    except ValueError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc
    except KeyError as exc:
        raise HTTPException(status_code=404, detail="Document not found.") from exc
    return {"status": "saved"}

@router.put("/api/admin/sections/{source_id}")
def update_section_review(
    source_id: str, update: SectionReviewUpdate
) -> dict[str, str]:
    try:
        save_section_review(get_settings().legal_ai_database, source_id, update)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail="Section not found.") from exc
    return {"status": "saved", "semantic_index": "refresh_required"}

@router.get("/api/admin/documents/{source_file:path}/pdf")
def admin_document_pdf(source_file: str) -> FileResponse:
    settings = get_settings()
    with connect(settings.legal_ai_database) as connection:
        known = connection.execute("SELECT 1 FROM document_records WHERE source_file=?",(source_file,)).fetchone()
    path = resolve_asset(settings.legal_ai_database, settings.legal_ai_storage_root, source_file) or resolve_pdf(WORKSPACE_DIR, source_file, settings.legal_ai_source_documents_root)
    if not known or path is None:
        raise HTTPException(status_code=404, detail="PDF not found.")
    return FileResponse(
        path,
        media_type="application/pdf",
        filename=Path(source_file).name,
        content_disposition_type="inline",
    )

@router.get("/api/admin/documents/{source_file:path}/original")
def admin_document_original(source_file: str, page: int = 1) -> FileResponse:
    if page < 1:
        raise HTTPException(status_code=400, detail="Page must be positive.")
    settings = get_settings()
    path = resolve_asset(settings.legal_ai_database, settings.legal_ai_storage_root, source_file, page)
    if path is None:
        # Compatibility for pre-migration image originals, only registered records.
        if not document_sections(settings.legal_ai_database, source_file):
            raise HTTPException(status_code=404, detail="Original file not found.")
        path = (WORKSPACE_DIR / "data" / "uploads" / Path(source_file).name).resolve()
        if not path.is_relative_to((WORKSPACE_DIR / "data" / "uploads").resolve()) or not path.is_file():
            raise HTTPException(status_code=404, detail="Original file not found.")
    return FileResponse(path)

@router.get("/api/admin/documents/{source_file:path}/relationships", response_model=list[LegalRelationship])
def admin_relationships(source_file: str) -> list[LegalRelationship]:
    return relationships(get_settings().legal_ai_database, source_file)

@router.get("/api/admin/documents/{source_file:path}/audit", response_model=list[AuditEvent])
def admin_audit(source_file: str) -> list[AuditEvent]:
    return audit_events(get_settings().legal_ai_database, source_file)

@router.post("/api/admin/documents/{source_file:path}/approve")
def admin_approve(source_file: str, approval: PublicationApproval) -> dict[str, str]:
    try:
        approve_document(get_settings().legal_ai_database, source_file, extraction_complete=approval.extraction_complete, authority_checked=approval.authority_checked)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail="Document not found.") from exc
    except ValueError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc
    return {"status": "published"}

@router.get("/api/admin/library")
def admin_library_status():
    return get_library_status(get_settings())

@router.get("/api/admin/topics")
def admin_topics():
    return list_topics(get_settings().legal_ai_database)

@router.post("/api/admin/documents/upload", response_model=DocumentSummary)
async def upload_document(title: str = Form(min_length=3, max_length=300), document_type: str = Form(default="other"), document: UploadFile = File()) -> DocumentSummary:
    filename = Path(document.filename or "").name
    if not filename.lower().endswith(".pdf") or filename != document.filename or any(c in filename for c in ('/', '\\', ':')):
        raise HTTPException(status_code=400, detail="Choose a valid PDF file.")
    try:
        with TemporaryDirectory(prefix="neethi-import-") as temporary:
            destination = Path(temporary) / filename
            size = 0
            header = b""
            with destination.open("wb") as stream:
                while chunk := await document.read(1024 * 1024):
                    if not header: header = chunk[:5]
                    size += len(chunk)
                    if size > 25 * 1024 * 1024:
                        raise ValueError("PDF exceeds the 25 MB import limit.")
                    stream.write(chunk)
            if header != b"%PDF-":
                raise ValueError("The uploaded file is not a valid PDF.")
            return import_pdf_document(get_settings(), filename, title.strip(), document_type, destination)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=422, detail="The PDF could not be imported; no document was published.") from exc
    finally:
        await document.close()

@router.post("/api/admin/documents/scan", response_model=DocumentSummary)
async def scan_document(title: str = Form(min_length=3, max_length=300), document_type: str = Form(default="book"), images: list[UploadFile] = File()) -> DocumentSummary:
    if not images or len(images) > 30:
        raise HTTPException(status_code=400, detail="Choose between 1 and 30 page images.")
    allowed = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp"}
    source_file = f"scan-{uuid4().hex}.jpg"
    try:
        with TemporaryDirectory(prefix="neethi-scan-") as temporary:
            saved = []
            for index, image in enumerate(images, 1):
                suffix = allowed.get(image.content_type or "")
                if not suffix: raise ValueError("Only JPG, PNG, and WebP images are accepted.")
                path = Path(temporary) / f"page-{index:03d}{suffix}"
                size = 0
                with path.open("wb") as stream:
                    while chunk := await image.read(1024 * 1024):
                        size += len(chunk)
                        if size > 12 * 1024 * 1024: raise ValueError("Each image must be 12 MB or smaller.")
                        stream.write(chunk)
                saved.append(path)
            return import_scanned_pages(get_settings(), source_file, title.strip(), document_type, saved, WORKSPACE_DIR)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    finally:
        for image in images: await image.close()
