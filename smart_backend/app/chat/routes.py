# app/routes.py

import logging

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import StreamingResponse
from openai import OpenAIError

from app.auth.deps import get_current_user, require_roles
from app.core.cache import get_cache_stats
from app.core.conversations import get_conversation, delete_conversation
from app.core.rate_limiter import rate_limit
from app.chat.schemas import CacheStats, ChatRequest, ChatResponse
from app.chat.services import generate_reply, stream_reply

logger = logging.getLogger(__name__)

# All chat routes require authentication (JWT cookie primary, legacy X-API-Key fallback).
# Rate limiting is applied per-user/per-key via Redis.
router = APIRouter(dependencies=[Depends(get_current_user), Depends(rate_limit)])


@router.post("/chat", response_model=ChatResponse, dependencies=[Depends(rate_limit)])
def chat(request: ChatRequest, http_request: Request, current_user: dict = Depends(get_current_user)):
    client_ip = http_request.client.host if http_request.client else "unknown"
    message_preview = request.message[:50]

    logger.info(
        "Incoming request | method=POST | path=/chat | ip=%s | message_preview='%s'",
        client_ip,
        message_preview,
    )

    try:
        return generate_reply(request, current_user=current_user)

    except ValueError as exc:
        logger.warning("Chat failed | reason=not_found | detail=%s", exc)
        raise HTTPException(status_code=404, detail="Conversation not found")

    except OpenAIError as exc:
        logger.error("LLM error | error_type=%s | detail=%s", type(exc).__name__, exc)
        raise HTTPException(status_code=502, detail="AI service request failed")


@router.post("/chat/stream")
def chat_stream(request: ChatRequest, http_request: Request, current_user: dict = Depends(get_current_user)):
    client_ip = http_request.client.host if http_request.client else "unknown"
    message_preview = request.message[:50]

    logger.info(
        "Incoming request | method=POST | path=/chat/stream | ip=%s | message_preview='%s'",
        client_ip,
        message_preview,
    )

    def event_generator():
        try:
            for token in stream_reply(request, current_user=current_user):
                yield f"data: {token}\n\n"
            yield "data: [DONE]\n\n"

        except ValueError as exc:
            logger.warning("Stream failed | reason=not_found | detail=%s", exc)
            yield f"data: [ERROR] {exc}\n\n"

        except OpenAIError as exc:
            logger.error(
                "LLM stream error | error_type=%s | detail=%s", type(exc).__name__, exc
            )
            yield "data: [ERROR] AI service request failed\n\n"

        except Exception as exc:
            logger.error(
                "Unexpected stream error | error_type=%s | detail=%s",
                type(exc).__name__,
                exc,
            )
            yield "data: [ERROR] streaming failed\n\n"

    return StreamingResponse(event_generator(), media_type="text/event-stream")


@router.get("/conversations/{conversation_id}")
def conversation_history(conversation_id: str, current_user: dict = Depends(get_current_user)):
    logger.debug("Fetching conversation | conversation_id=%s", conversation_id)

    try:
        from app.core.conversations import assert_conversation_access
        assert_conversation_access(conversation_id, current_user)
        history = get_conversation(conversation_id)
        return {"conversation_id": conversation_id, "messages": history}

    except KeyError:
        logger.warning("Conversation not found | conversation_id=%s", conversation_id)
        raise HTTPException(status_code=404, detail="Conversation not found")


@router.delete("/conversations/{conversation_id}")
def delete_conversation_route(conversation_id: str, current_user: dict = Depends(get_current_user)):
    logger.debug("Deleting Conversation | conversation_id=%s", conversation_id)
    try:
        from app.core.conversations import assert_conversation_access
        assert_conversation_access(conversation_id, current_user)
        delete_conversation(conversation_id)
        return {
            "conversation_id": conversation_id,
            "message": "Conversation Deleted Successfully",
        }
    except KeyError:
        logger.warning("Conversation not found | conversation_id=%s", conversation_id)
        raise HTTPException(status_code=404, detail="Conversation not found")


@router.get("/cache/stats", response_model=CacheStats, dependencies=[Depends(require_roles("admin"))])
def cache_stats():
    # RBAC example: operational/debug endpoint restricted to admins.
    logger.debug("Cache stats requested")
    return get_cache_stats()
