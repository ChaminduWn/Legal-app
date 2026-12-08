from fastapi import APIRouter, Depends, File, Form, HTTPException, Request, UploadFile
from fastapi.encoders import jsonable_encoder
from fastapi.responses import FileResponse, JSONResponse, RedirectResponse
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
)
from app.services.auth import (
    COOKIE_NAME, authenticate_account, create_account_session, session_account,
    update_admin_password,
)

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

@router.get("/api/auth/me")
def account_me(request: Request):
    account = session_account(request.cookies.get(COOKIE_NAME), get_settings())
    if not account:
        raise HTTPException(status_code=401, detail="Sign in to continue.")
    return {key: account[key] for key in ("id", "username", "display_name", "email", "role", "status", "created_at", "last_login")}

@router.post("/api/auth/logout")
def account_logout():
    response = JSONResponse({"status": "ok"})
    response.delete_cookie(COOKIE_NAME, path="/")
    return response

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
