from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse, RedirectResponse
from fastapi.staticfiles import StaticFiles

from app.config import get_settings
from app.routers import admin, auth, chat, content, frontend, site
from app.rag.store import initialize
from app.services.admin import initialize_admin
from app.services.auth import COOKIE_NAME, session_account


@asynccontextmanager
async def lifespan(_: FastAPI):
    settings = get_settings()
    initialize(settings.legal_ai_database)
    initialize_admin(settings.legal_ai_database, settings)
    yield


app = FastAPI(title="Sri Lankan Legal AI API", version="0.1.0", description="Source-grounded legal information. Not legal advice.", lifespan=lifespan)
WORKSPACE_DIR = Path(__file__).resolve().parent.parent
FRONTEND_DIST = WORKSPACE_DIR / "frontend-dist"
app.mount("/assets", StaticFiles(directory=FRONTEND_DIST / "assets", check_dir=False), name="assets")


@app.middleware("http")
async def protect_admin(request: Request, call_next):
    path = request.url.path
    protected = (path in {"/admin", "/admin/", "/admin/documents", "/evaluation"}
                 or (path.startswith("/admin/") and path != "/admin/login")
                 or path.startswith("/api/admin/"))
    if protected:
        account = session_account(request.cookies.get(COOKIE_NAME), get_settings())
        if not account:
            if path.startswith("/api/"):
                return JSONResponse({"detail": "Sign in to continue."}, status_code=401)
            return RedirectResponse("/login?next=/admin", status_code=303)
        if account["role"] != "admin":
            if path.startswith("/api/"):
                return JSONResponse({"detail": "Administrator access is required."}, status_code=403)
            return RedirectResponse("/", status_code=303)
    response = await call_next(request)
    if protected:
        response.headers["Cache-Control"] = "no-store"
    return response


for route_module in (auth, chat, admin, content, site, frontend):
    app.include_router(route_module.router)
