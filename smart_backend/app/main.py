# app/main.py
# Entry point for task_02 — production Redis backend.
# Key difference from task_01: lifespan now calls verify_redis_connection()
# so the server refuses to start if Redis is unreachable.

from dotenv import load_dotenv

# Prefer this project's configuration over stale variables inherited from
# an older local Docker/PostgreSQL setup.
load_dotenv(override=True)

from app.core.logger import setup_logging

setup_logging()
import os
import logging

logger = logging.getLogger(__name__)

from contextlib import asynccontextmanager

import redis
from fastapi import FastAPI
from fastapi.exceptions import RequestValidationError
from fastapi import HTTPException
from starlette.middleware.httpsredirect import HTTPSRedirectMiddleware
from starlette.middleware.trustedhost import TrustedHostMiddleware

from app.core.exception_handlers import (
    http_exception_handler,
    unhandled_exception_handler,
    validation_exception_handler,
)
from app.core.health import health_check
from app.core.db import verify_db_connection
from app.alembic_runner import run_alembic_migrations
from app.documents.routes import router as documents_router
from app.rag.routes import router as rag_router
from app.core.redis_client import verify_redis_connection
from app.chat.routes import router
from app.auth.routes import router as auth_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        verify_redis_connection()
    except redis.ConnectionError:
        logger.critical(
            "Startup aborted - Redis is not reachable. " "Run: docker compose up -d"
        )
        raise
    try:
        verify_db_connection()
    except Exception:
        logger.critical(
            "Startup aborted - PostgreSQL is not reachable. "
            "Run: docker compose up -d"
        )
        raise

    # Run Alembic migrations before accepting requests
    # This ensures the database schema is always up to date
    run_alembic_migrations()

    logger.info("Smart Reply API v2 started | backend=Redis+Postgresql | ready")
    yield
    logger.info("Smart Reply API shutting down")


app = FastAPI(
    title="Smart Reply API",
    version="2.0.0",
    description="Production-grade FastAPI + Redis backend",
    lifespan=lifespan,
)

# HTTPS / deployment hardening (production):
# - Enable ENFORCE_HTTPS=true behind HTTPS termination/proxy to redirect http->https.
# - Set TRUSTED_HOSTS to your domain list to block Host-header attacks.
# - In local development keep these off to avoid breaking http://localhost.
if os.getenv("ENFORCE_HTTPS", "false").lower() == "true":
    app.add_middleware(HTTPSRedirectMiddleware)
_trusted_hosts = [
    h.strip() for h in os.getenv("TRUSTED_HOSTS", "").split(",") if h.strip()
]
if _trusted_hosts:
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=_trusted_hosts)


from fastapi.middleware.cors import CORSMiddleware
import os

# CORS for cookie-based auth:
# - allow_credentials=True is required so browser can send/receive HttpOnly JWT cookies.
# - When credentials are enabled, origins must be explicit (not '*').
# - Use ALLOWED_ORIGINS env in production (comma-separated HTTPS origins).
_allowed_origins = [
    o.strip()
    for o in os.getenv(
        "ALLOWED_ORIGINS", "http://localhost:5173,http://localhost:5174"
    ).split(",")
    if o.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=_allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=[
        "*"
    ],  # allow Content-Type; cookie auth doesn't need custom auth header
)


# Register exception handlers
app.add_exception_handler(HTTPException, http_exception_handler)
app.add_exception_handler(RequestValidationError, validation_exception_handler)
app.add_exception_handler(Exception, unhandled_exception_handler)


@app.get("/")
def root():
    return {"message": "Smart Reply API v2 is running", "backend": "Redis"}


@app.get("/health")
def health():
    return health_check()


app.include_router(auth_router)
app.include_router(router)
app.include_router(rag_router)
app.include_router(documents_router)
