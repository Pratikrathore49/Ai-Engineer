# app/auth/deps.py
#
# FastAPI dependencies for authentication and authorization.
#
# WHY DEPS:
#   FastAPI dependencies let us enforce security consistently per-route/router.
#   This keeps auth checks out of business logic and prevents accidental gaps.
#
# WHAT WE SUPPORT:
#   - Primary: JWT in HttpOnly cookie (browser-friendly, safer than localStorage)
#   - Optional fallback: Authorization Bearer token (useful for API tools)
#   - Legacy fallback: X-API-Key (existing project flow, to avoid breaking old flows)
#
# WHY KEEP API-KEY FALLBACK:
#   The project already used X-API-Key. Keeping a fallback avoids breaking
#   existing local scripts/tests while we migrate frontend to JWT cookie auth.

from __future__ import annotations

import logging
import os

from fastapi import Depends, Header, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError
from sqlalchemy.orm import Session

from app.auth.models import User
from app.auth.security import AUTH_COOKIE_NAME, decode_access_token
from app.core.db import get_db

logger = logging.getLogger(__name__)

# auto_error=False lets us return our own consistent 401 message and also
# support cookie / legacy X-API-Key fallback when Bearer token is missing.
bearer_scheme = HTTPBearer(auto_error=False)

# Legacy API keys (existing behavior). In production prefer JWT users.
LEGACY_API_KEYS = {
    key.strip()
    for key in os.getenv("SECURITY_API_KEYS", "").split(",")
    if key.strip()
}


def _get_legacy_api_key_user(api_key: str | None) -> dict | None:
    """
    Convert a valid legacy API key into a synthetic user principal.
    This preserves backward compatibility without storing a DB user.
    """
    if not api_key or api_key not in LEGACY_API_KEYS:
        return None
    # Synthetic admin principal for legacy key-based integrations.
    return {
        "id": f"legacy:{api_key[:8]}",
        "email": "legacy-api-key@local",
        "full_name": "Legacy API Key",
        "role": "admin",
        "is_active": True,
        "is_legacy": True,
    }


def _resolve_token(request: Request, credentials: HTTPAuthorizationCredentials | None) -> str | None:
    """Prefer secure HttpOnly cookie token; fallback to Bearer for API clients."""
    cookie_token = request.cookies.get(AUTH_COOKIE_NAME)
    if cookie_token:
        return cookie_token
    if credentials and credentials.scheme.lower() == "bearer":
        return credentials.credentials
    return None


async def get_current_user(
    request: Request,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    x_api_key: str | None = Header(default=None, alias="X-API-Key"),
    db: Session = Depends(get_db),
) -> dict:
    """
    Resolve the current authenticated principal.

    SECURITY:
      - Missing/invalid/expired token => 401
      - Inactive user => 401 (deny access)
      - No anonymous access
    """
    token = _resolve_token(request, credentials)
    if token:
        try:
            payload = decode_access_token(token)
        except JWTError:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired token")

        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token payload")

        user = db.query(User).filter(User.id == str(user_id)).first()
        if not user or not user.is_active:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found or inactive")

        principal = {
            "id": user.id,
            "email": user.email,
            "full_name": user.full_name,
            "role": user.role,
            "is_active": user.is_active,
            "is_legacy": False,
        }
        request.state.user = principal
        request.state.api_key = x_api_key  # preserve for legacy rate-limit compatibility
        return principal

    # Legacy fallback: X-API-Key
    legacy = _get_legacy_api_key_user(x_api_key)
    if legacy:
        request.state.user = legacy
        request.state.api_key = x_api_key
        return legacy

    # No valid credentials
    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Authentication required. Login to get an auth cookie (or provide valid legacy X-API-Key).",
    )


def require_roles(*roles: str):
    """
    RBAC dependency factory.
    Usage: Depends(require_roles("admin"))
    """
    async def _checker(current_user: dict = Depends(get_current_user)) -> dict:
        if current_user.get("role") not in roles:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions")
        return current_user

    return _checker
