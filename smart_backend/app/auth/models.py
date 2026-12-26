# app/auth/models.py
#
# SQLAlchemy model for application users.
#
# WHY A DB USER TABLE:
#   JWT auth needs a persistent identity (id/email/role/active flag).
#   We store only password_hash (never plain password).
#
# ROLES (RBAC):
#   - "user": normal user, can access only own documents/data.
#   - "admin": can access all documents for support/admin operations.
# This keeps authorization simple but explicit.

import uuid
from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import Base


def _uuid() -> str:
    # UUID string ids are consistent with existing project models.
    return str(uuid.uuid4())


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(
        UUID(as_uuid=False), primary_key=True, default=_uuid
    )
    email: Mapped[str] = mapped_column(
        String(255), unique=True, index=True, nullable=False
    )
    full_name: Mapped[str] = mapped_column(String(100), nullable=False, default="")
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    # Role is a simple string for easy RBAC checks ("user" / "admin").
    role: Mapped[str] = mapped_column(
        String(20), nullable=False, default="user", index=True
    )
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )
