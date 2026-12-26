# app/auth/routes.py
#
# Authentication endpoints (register/login/me/logout).
#
# WHY THESE ENDPOINTS:
#   - /auth/register: create a user account (stores bcrypt hash, not password)
#   - /auth/login: verify credentials and set JWT in HttpOnly cookie
#   - /auth/me: lets frontend restore session on page refresh
#   - /auth/logout: clears auth cookie
#
# SECURITY NOTES:
#   - We return generic "invalid credentials" on login failures to avoid
#     leaking whether an email exists.
#   - Passwords are validated by schema and hashed before DB insert.
#   - JWT contains only minimal claims; user details are loaded from DB on /me.
#   - JWT is stored in HttpOnly cookie (not localStorage) to reduce XSS token theft.
#   - Cookie uses SameSite and Secure flags (Secure should be true in HTTPS prod).

import logging

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy.orm import Session

from app.auth.deps import get_current_user
from app.auth.models import User
from app.auth.schemas import AuthResponse, UserCreate, UserLogin, UserOut
from app.auth.security import (
    AUTH_COOKIE_DOMAIN,
    AUTH_COOKIE_NAME,
    AUTH_COOKIE_SAMESITE,
    AUTH_COOKIE_SECURE,
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES,
    create_access_token,
    hash_password,
    verify_password,
)
from app.core.db import get_db
from app.core.rate_limiter import rate_limit

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/auth", tags=["auth"])


def _set_auth_cookie(response: Response, token: str) -> None:
    """
    Set JWT as HttpOnly cookie.

    WHY:
    - httponly=True: JS cannot read token (protects against XSS token theft).
    - secure=True in prod HTTPS: cookie sent only over HTTPS.
    - samesite='lax': sensible default that reduces CSRF risk for browser navigations.
    - max_age matches token expiry so browser and JWT expire together.
    """
    response.set_cookie(
        key=AUTH_COOKIE_NAME,
        value=token,
        max_age=JWT_ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        httponly=True,
        secure=AUTH_COOKIE_SECURE,
        samesite=AUTH_COOKIE_SAMESITE,
        domain=AUTH_COOKIE_DOMAIN,
        path="/",
    )


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED, dependencies=[Depends(rate_limit)])
def register(payload: UserCreate, response: Response, request: Request, db: Session = Depends(get_db)):
    """Create a new normal user account and set auth cookie."""
    email = payload.email.lower().strip()

    existing = db.query(User).filter(User.email == email).first()
    if existing:
        # 409 conflict is clear for clients; message does not expose password info.
        raise HTTPException(status_code=409, detail="Email is already registered")

    user = User(
        email=email,
        full_name=payload.full_name.strip(),
        password_hash=hash_password(payload.password),
        role="user",  # default role; admins can be promoted manually in DB
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token({"sub": user.id, "role": user.role, "email": user.email})
    _set_auth_cookie(response, token)
    logger.info("User registered | user_id=%s | email=%s", user.id, user.email)
    return AuthResponse(message="Registered successfully", user=UserOut.model_validate(user))


@router.post("/login", response_model=AuthResponse, dependencies=[Depends(rate_limit)])
def login(payload: UserLogin, response: Response, request: Request, db: Session = Depends(get_db)):
    """Verify credentials and issue JWT cookie."""
    email = payload.email.lower().strip()
    user = db.query(User).filter(User.email == email).first()

    # Same error for unknown user or wrong password to prevent account enumeration.
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")

    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="User account is inactive")

    token = create_access_token({"sub": user.id, "role": user.role, "email": user.email})
    _set_auth_cookie(response, token)
    logger.info("User login success | user_id=%s | role=%s", user.id, user.role)
    return AuthResponse(message="Login successful", user=UserOut.model_validate(user))


@router.post("/logout")
def logout(response: Response):
    """Clear auth cookie so the browser no longer authenticates."""
    response.delete_cookie(
        key=AUTH_COOKIE_NAME,
        domain=AUTH_COOKIE_DOMAIN,
        path="/",
        httponly=True,
        secure=AUTH_COOKIE_SECURE,
        samesite=AUTH_COOKIE_SAMESITE,
    )
    return {"message": "Logged out"}


@router.get("/me", response_model=UserOut)
async def me(current_user: dict = Depends(get_current_user)):
    """
    Return the currently authenticated user.
    Frontend uses this to restore session on page refresh.
    """
    return UserOut(**{k: current_user.get(k) for k in ["id", "email", "full_name", "role", "is_active"]})
