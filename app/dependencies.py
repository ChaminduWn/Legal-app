"""Shared request dependencies for authenticated API routes."""

from fastapi import Depends, HTTPException, Request, status

from app.config import get_settings
from app.services.auth import COOKIE_NAME, session_account


def get_current_user(request: Request) -> dict:
    account = session_account(request.cookies.get(COOKIE_NAME), get_settings())
    if not account:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Sign in to continue.")
    return account


def require_admin(account: dict = Depends(get_current_user)) -> dict:
    if account.get("role") != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Administrator access is required.")
    return account
