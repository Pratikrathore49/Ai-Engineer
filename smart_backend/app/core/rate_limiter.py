# app/rate_limiter.py
#
# Redis-backed rate limiter using INCR + EXPIRE.
#
# WHY REDIS (production-ready):
# - Works across multiple backend instances (shared state).
# - Atomic INCR avoids race conditions under concurrent requests.
# - TTL auto-resets windows without cron cleanup jobs.
#
# SECURITY / FAIR USE:
# - Prevents brute-force/login abuse and protects expensive endpoints (LLM/RAG).
# - We rate-limit per authenticated user when available, else legacy API key, else IP.

import logging
import os

import redis
from fastapi import HTTPException, Request

from app.core.redis_client import redis_client

logger = logging.getLogger(__name__)

MAX_REQUESTS = int(os.getenv("RATE_LIMIT_MAX_REQUESTS", "20"))
WINDOW_SECONDS = int(os.getenv("RATE_LIMIT_WINDOW_SECONDS", "60"))


def _client_ip(request: Request) -> str:
    """Fallback identity for unauthenticated callers."""
    return request.client.host if request.client else "unknown"


def _rate_limit_identity(request: Request) -> tuple[str, str]:
    """
    Build a stable rate-limit key.

    Priority:
    1. Authenticated user (JWT cookie auth sets request.state.user)
    2. Legacy API key (compatibility mode)
    3. Client IP fallback
    """
    user = getattr(request.state, "user", None)
    if isinstance(user, dict) and user.get("id"):
        uid = str(user["id"])
        return f"rate_limit:user:{uid}", f"user:{uid[:8]}"

    api_key = getattr(request.state, "api_key", None)
    if api_key:
        key = str(api_key)
        return f"rate_limit:apikey:{key}", f"apikey:{key[:4]}..."

    ip = _client_ip(request)
    return f"rate_limit:ip:{ip}", f"ip:{ip}"


def rate_limit(request: Request) -> None:
    """
    FastAPI dependency that enforces request limits.

    Usage:
      - Put Depends(get_current_user) before this if you want per-user limiting.
      - Or use directly on public endpoints (falls back to IP).
    """
    key, key_hint = _rate_limit_identity(request)

    try:
        # INCR is atomic: creates key at 1 if missing, else increments.
        count = redis_client.incr(key)

        # Set TTL only for first hit in the window; otherwise we'd keep extending it.
        if count == 1:
            redis_client.expire(key, WINDOW_SECONDS)
            logger.debug("Rate limit window started | key_hint=%s | window=%ds", key_hint, WINDOW_SECONDS)

        if count > MAX_REQUESTS:
            ttl = redis_client.ttl(key)
            retry_after = max(int(ttl or 0), 0)
            logger.warning(
                "Rate limit exceeded | key_hint=%s | count=%d | limit=%d | retry_after=%ds",
                key_hint, count, MAX_REQUESTS, retry_after,
            )
            raise HTTPException(
                status_code=429,
                detail=f"Rate limit exceeded. Try again in {retry_after} seconds.",
                headers={"Retry-After": str(retry_after)},
            )

        logger.debug("Rate limit OK | key_hint=%s | count=%d/%d", key_hint, count, MAX_REQUESTS)

    except redis.RedisError as exc:
        # Fail-open to avoid outage if Redis is temporarily unavailable.
        # We log loudly so ops can detect and fix Redis.
        logger.error("Rate limiter Redis error | key_hint=%s | error=%s | ALLOWING REQUEST", key_hint, exc)
