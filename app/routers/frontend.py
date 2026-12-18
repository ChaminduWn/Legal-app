from pathlib import Path
from fastapi import APIRouter, Depends, File, Form, HTTPException, Request, UploadFile
from fastapi.responses import FileResponse, JSONResponse, RedirectResponse
from app.config import get_settings
from app.services.auth import (
    COOKIE_NAME, authenticate_account, create_account_session, session_account,
    update_admin_password,
)

router = APIRouter()
WORKSPACE_DIR = Path(__file__).resolve().parents[2]
FRONTEND_DIST = WORKSPACE_DIR / "frontend-dist"
REACT_INDEX = FRONTEND_DIST / "index.html"
QUIET_GARDEN_HTML = WORKSPACE_DIR / "ui" / "public" / "Quiet Garden.html"
def frontend_file() -> FileResponse:
    if not REACT_INDEX.is_file():
        raise HTTPException(status_code=503, detail="The React frontend has not been built. Run npm run ui:build.")
    return FileResponse(REACT_INDEX)


@router.get("/Quiet Garden.html", include_in_schema=False)
def quiet_garden_html() -> FileResponse:
    if not QUIET_GARDEN_HTML.is_file():
        raise HTTPException(status_code=404, detail="Quiet Garden file not found.")
    return FileResponse(QUIET_GARDEN_HTML, media_type="text/html")


@router.get("/", include_in_schema=False)
def frontend() -> RedirectResponse:
    return RedirectResponse("/home", status_code=307)

@router.get("/home", include_in_schema=False)
def home_frontend() -> FileResponse:
    return frontend_file()

@router.get("/evaluation", include_in_schema=False)
def evaluation_frontend() -> FileResponse:
    return frontend_file()

@router.get("/admin/documents", include_in_schema=False)
def document_admin_frontend() -> FileResponse:
    return frontend_file()

@router.get("/admin", include_in_schema=False)
def admin_dashboard_frontend() -> FileResponse:
    return frontend_file()

@router.get("/login", include_in_schema=False)
def shared_login_frontend(request: Request):
    account = session_account(request.cookies.get(COOKIE_NAME), get_settings())
    if account:
        return RedirectResponse("/admin" if account["role"] == "admin" else "/account", status_code=303)
    return frontend_file()

@router.get("/register", include_in_schema=False)
def registration_frontend(request: Request):
    account = session_account(request.cookies.get(COOKIE_NAME), get_settings())
    if account:
        return RedirectResponse("/admin" if account["role"] == "admin" else "/account", status_code=303)
    return frontend_file()

@router.get("/admin/login", include_in_schema=False)
def admin_login_frontend(request: Request):
    account = session_account(request.cookies.get(COOKIE_NAME), get_settings())
    if account and account["role"] == "admin":
        return RedirectResponse("/admin/documents", status_code=303)
    return frontend_file()

@router.post("/admin/login", include_in_schema=False)
def admin_login(username: str = Form(), password: str = Form()):
    settings = get_settings()
    account = authenticate_account(settings.legal_ai_database, username, password)
    if not account or account["role"] != "admin":
        return RedirectResponse("/login?error=1&next=/admin", status_code=303)
    response = RedirectResponse("/admin/documents", status_code=303)
    response.set_cookie(COOKIE_NAME, create_account_session(account["id"], settings), max_age=settings.admin_session_hours * 3600, httponly=True, samesite="strict", secure=settings.environment == "production", path="/")
    return response

@router.post("/admin/logout", include_in_schema=False)
def admin_logout():
    response = RedirectResponse("/", status_code=303)
    response.delete_cookie(COOKIE_NAME, path="/")
    return response

@router.get("/account", include_in_schema=False)
def user_account_frontend(request: Request):
    account = session_account(request.cookies.get(COOKIE_NAME), get_settings())
    if not account:
        return RedirectResponse("/login", status_code=303)
    return frontend_file()

@router.get("/{frontend_path:path}", include_in_schema=False)
def frontend_route_fallback(frontend_path: str) -> FileResponse:
    """Let React render the not-found page for unknown browser routes."""
    if frontend_path.startswith(("api/", "assets/")):
        raise HTTPException(status_code=404, detail="Not found.")
    return frontend_file()
