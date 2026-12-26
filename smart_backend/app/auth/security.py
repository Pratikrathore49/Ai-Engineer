# app/auth/security.py
#
# Password hashing and JWT token helpers.
#
# WHY THIS FILE EXISTS:
#   Auth logic should be small, reusable, and easy to audit.
#   Routes call these helpers instead of re-implementing crypto logic.
#
# SECURITY CHOICES:
#   - Passwords are hashed with bcrypt (passlib). We NEVER store plain passwords.
#   - JWTs are signed (HS256) with a server-side secret from env.
#   - Tokens contain minimal claims: subject (user id), role, email, expiry.
#   - Expiry is enforced by python-jose during decode.
#   - Token is delivered via HttpOnly cookie (not localStorage) to reduce XSS token theft risk.

from __future__ import annotations

import logging
import os
from datetime import datetime, timedelta, timezone
from typing import Any

from jose import JWTError, jwt
from passlib.context import CryptContext

logger = logging.getLogger(__name__)

# Password hashing context.
# bcrypt is a strong adaptive hash designed for passwords.
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# JWT settings are read from environment so secrets/config are not hardcoded.
# In production, set JWT_SECRET_KEY to a long random value.
JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "change-me-in-production")
JWT_ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")
JWT_ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("JWT_ACCESS_TOKEN_EXPIRE_MINUTES", "60"))

# Cookie settings for JWT delivery.
# WHY cookie auth:
#   - HttpOnly cookie cannot be read by JS (mitigates token theft via XSS).
#   - Browser sends cookie automatically with credentials enabled.
#   - We pair with SameSite and CORS restrictions; CSRF is reduced by SameSite=Lax
#     and by requiring JSON requests from allowed origins.
AUTH_COOKIE_NAME = os.getenv("AUTH_COOKIE_NAME", "kp_access_token")
AUTH_COOKIE_SECURE = os.getenv("AUTH_COOKIE_SECURE", "false").lower() == "true"  # true in HTTPS prod
AUTH_COOKIE_SAMESITE = os.getenv("AUTH_COOKIE_SAMESITE", "lax")  # lax is good default for same-site app flows
AUTH_COOKIE_DOMAIN = os.getenv("AUTH_COOKIE_DOMAIN") or None


def hash_password(password: str) -> str:
    """Hash a plain-text password before storing it in the database."""
    return pwd_context.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Compare a login password against the stored bcrypt hash."""
    return pwd_context.verify(plain_password, hashed_password)


def create_access_token(data: dict[str, Any], expires_minutes: int | None = None) -> str:
    """
    Create a signed JWT access token.

    We copy `data` so callers don't get their dict mutated.
    `exp` is required so tokens automatically expire.
    """
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(
        minutes=expires_minutes or JWT_ACCESS_TOKEN_EXPIRE_MINUTES
    )
    to_encode["exp"] = expire
    # `iat` (issued-at) is useful for debugging/auditing.
    to_encode["iat"] = datetime.now(timezone.utc)
    return jwt.encode(to_encode, JWT_SECRET_KEY, algorithm=JWT_ALGORITHM)


def decode_access_token(token: str) -> dict[str, Any]:
    """
    Decode and validate a JWT.

    Raises JWTError if signature is invalid, token is expired, or malformed.
    Caller converts this into a 401 HTTP error.
    """
    try:
        return jwt.decode(token, JWT_SECRET_KEY, algorithms=[JWT_ALGORITHM])
    except JWTError:
        logger.warning("JWT decode failed (invalid/expired/malformed token)")
        raise
