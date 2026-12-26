# app/rag/routes.py
#
# HTTP layer for the RAG feature.
# Thin as possible — validation, logging, calling pipeline.ask().
# All business logic lives in pipeline.py, not here.

import logging

from fastapi import APIRouter, Depends, HTTPException
from openai import OpenAIError
from sqlalchemy.orm import Session

from app.auth.deps import get_current_user
from app.core.db import get_db
from app.core.rate_limiter import rate_limit
from app.rag.pipeline import ask
from app.rag.schemas import RAGRequest, RAGResponse

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/rag",
    tags=["rag"],
    # JWT cookie auth (primary) + legacy X-API-Key fallback + Redis rate limiting.
    dependencies=[Depends(get_current_user), Depends(rate_limit)],
)


@router.post("/ask", response_model=RAGResponse)
def rag_ask(
    request: RAGRequest,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    """
    Full RAG pipeline — retrieve relevant document chunks,
    build a grounded prompt, generate an answer, return citations.

    Returns immediately with a "not found" message if no relevant
    chunks exist — no LLM call is made in that case.
    """
    logger.info(
        "RAG ask | question_preview='%s' | document_id=%s | top_k=%d",
        request.question[:50],
        request.document_id,
        request.top_k,
    )

    try:
        # If user targets a specific document, verify ownership first (prevents IDOR).
        if request.document_id:
            from app.documents.models import Document
            q = db.query(Document).filter(Document.id == request.document_id)
            if current_user.get("role") != "admin":
                q = q.filter(Document.owner_id == current_user.get("id"))
            if not q.first():
                raise HTTPException(status_code=404, detail="Document not found.")

        return ask(
            question=request.question,
            db=db,
            document_id=request.document_id,
            conversation_id=request.conversation_id,
            top_k=request.top_k,
            current_user=current_user,
        )

    except OpenAIError as exc:
        logger.error(
            "RAG LLM error | error_type=%s | detail=%s",
            type(exc).__name__,
            str(exc),
        )
        raise HTTPException(
            status_code=502,
            detail="LLM service unavailable. Try again shortly.",
        )

    except RuntimeError as exc:
        # Raised when GROQ_API_KEY or OPENAI_API_KEY is missing
        logger.error("RAG config error | detail=%s", str(exc))
        raise HTTPException(
            status_code=500,
            detail=str(exc),
        )
