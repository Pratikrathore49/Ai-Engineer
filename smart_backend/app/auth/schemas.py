# app/auth/schemas.py
#
# Pydantic schemas for authentication endpoints.
#
# WHY SCHEMAS:
#   - Validate request payloads before they hit business logic/DB.
#   - Shape response data so we never accidentally return password hashes.
#   - Keep API contracts explicit and documented in OpenAPI.

from pydantic import BaseModel, EmailStr, Field


class UserCreate(BaseModel):
    """Payload for registering a new user account."""

    email: EmailStr
    # Basic password policy: minimum length. (Can be extended later.)
    password: str = Field(min_length=8, max_length=128)
    full_name: str = Field(default="", max_length=100)


class UserLogin(BaseModel):
    """Payload for login. We keep it separate from register for clarity."""

    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class UserOut(BaseModel):
    """Public user shape returned by API (no password fields)."""

    id: str
    email: EmailStr
    full_name: str
    role: str
    is_active: bool

    class Config:
        from_attributes = True  # allows returning SQLAlchemy objects directly


class AuthResponse(BaseModel):
    """
    Response for register/login/me.

    WHY no access_token field:
      We use JWT stored in an HttpOnly cookie (set by server), so JS does not
      need to read the token. This reduces XSS token exfiltration risk.
    """

    message: str
    user: UserOut
