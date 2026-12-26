# app/documents/routes.py
#
# HTTP endpoints for the documents feature.
#
# WHY UploadFile INSTEAD OF bytes directly?
#   FastAPI's UploadFile streams the file — it doesn't load it all into
#   RAM until you call await file.read(). This lets us check the size
#   before reading and reject oversized files cheaply.

import logging
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, UploadFile
from sqlalchemy.orm import Session
from sqlalchemy import text

from fastapi import BackgroundTasks
from app.documents.indexer import index_document
from app.auth.deps import get_current_user
from app.core.db import get_db
from app.core.rate_limiter import rate_limit
from app.documents.processor import extract_text
from app.documents.schemas import (
    DocumentDetail,
    DocumentListItem,
    DocumentUploadResponse,
    DocumentDelete,
    ChunkItem,
    PaginatedDocuments,
)
from app.documents.models import Document, DocumentChunk
from app.documents.retriever import retrieve_chunks
from app.documents.schemas import SearchRequest, SearchResponse

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/documents",
    tags=["documents"],
    # SECURITY:
    # - get_current_user enforces JWT cookie auth (primary) or legacy X-API-Key fallback.
    # - rate_limit protects endpoints from abuse using Redis-backed counters.
    dependencies=[Depends(get_current_user), Depends(rate_limit)],
)

MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB
ALLOWED_EXTENSIONS = {"pdf", "txt", "md", "docx"}


def _get_extension(filename: str) -> str:
    """Extract lowercase extension from filename."""
    if "." not in filename:
        return ""
    return filename.rsplit(".", 1)[-1].lower()


# ── POST /documents/upload ─────────────────────────────────────────


def _is_admin(user: dict) -> bool:
    # RBAC helper: admins can access all documents (support/moderation use-case).
    return user.get("role") == "admin"


def _owner_filter_query(query, user: dict):
    # Ownership enforcement:
    # - normal users only see their own rows
    # - admins can see all rows
    # - legacy rows with NULL owner_id are only visible to admins
    if _is_admin(user):
        return query
    return query.filter(Document.owner_id == user["id"])


def _get_owned_document_or_404(document_id: str, db: Session, user: dict) -> Document:
    # Centralized ownership check prevents IDOR (insecure direct object reference).
    query = db.query(Document)
    # Ownership filter ensures users only list their own documents.
    query = _owner_filter_query(query, current_user).filter(Document.id == document_id)
    query = _owner_filter_query(query, user)
    document = query.first()
    if not document:
        # Return 404 (not 403) to avoid leaking whether another user's doc exists.
        raise HTTPException(status_code=404, detail="Document not found.")
    return document


@router.post("/upload", response_model=DocumentUploadResponse, status_code=201)
async def upload_document(
    file: UploadFile,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    """
    Accept a file upload, extract text, save metadata to PostgreSQL.

    Steps:
      1. Validate file extension
      2. Read bytes and validate size
      3. Extract text
      4. Save Document row to DB
      5. Return document_id
    """
    # 1. Validate extension
    ext = _get_extension(file.filename or "")
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"File type '.{ext}' not allowed. "
            f"Upload a pdf, txt, or md file.",
        )

    # 2. Read and validate size
    # WHY read into memory?
    #   We need bytes for text extraction. For files up to 10MB
    #   this is fine. For larger files you'd stream to disk first.
    file_bytes = await file.read()
    file_size = len(file_bytes)

    if file_size > MAX_FILE_SIZE_BYTES:
        raise HTTPException(
            status_code=413,
            detail=f"File too large: {file_size / 1024 / 1024:.1f}MB. "
            f"Maximum allowed size is 10MB.",
        )

    if file_size == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    logger.info(
        "Document upload received | filename=%s | size_bytes=%d | type=%s",
        file.filename,
        file_size,
        ext,
    )

    # 3. Extract text
    # extract_text raises HTTPException on failure — FastAPI catches it
    extracted_text = extract_text(file_bytes, ext)

    logger.info(
        "Text extracted | filename=%s | text_length=%d",
        file.filename,
        len(extracted_text),
    )

    # 4. Save Document row
    # We store owner_id so every future read/delete/search can enforce ownership.
    document = Document(
        id=str(uuid.uuid4()),
        owner_id=current_user["id"] if not current_user.get("is_legacy") else None,
        filename=file.filename,
        file_type=ext,
        file_size_bytes=file_size,
        status="processing",
        created_at=datetime.now(timezone.utc),
        content=extracted_text,
    )
    db.add(document)
    db.commit()
    db.refresh(document)

    logger.info(
        "Document saved | document_id=%s | filename=%s",
        document.id,
        document.filename,
    )
    # Queue indexing to run After this response is sent.
    # user gets status="processing" immediately.
    # BAckground task runs chunking + embedding independently
    background_tasks.add_task(index_document, document.id)

    return DocumentUploadResponse(
        document_id=document.id,
        filename=document.filename,
        file_type=document.file_type,
        file_size_bytes=document.file_size_bytes,
        status=document.status,
    )


# ── GET /documents ─────────────────────────────────────────────────


@router.get("", response_model=PaginatedDocuments)
def list_documents(
    page: int = 1,
    limit: int = 10,
    status: str | None = None,
    file_type: str | None = None,
    search: str | None = None,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    """Return all documents ordered by newest first."""
    logger.info("Fetching documents | page=%s | limit=%s", page, limit)

    # Validate inputs

    if page < 1 or not 1 <= limit <= 100:
        logger.warning("Invalid pagination request | page=%s | limit=%s", page, limit)
        raise HTTPException(status_code=400, detail="Invalid pagination parametrs.")

    VALID_STATUSES = {"processing", "ready", "failed"}
    VALID_FILE_TYPES = {"pdf", "txt", "md", "docx"}

    if status is not None and status not in VALID_STATUSES:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid status '{status}'. Must be one of: {', '.join(VALID_STATUSES)}",
        )

    if file_type is not None and file_type not in VALID_FILE_TYPES:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid file_type '{file_type}'. Must be one of: {', '.join(VALID_FILE_TYPES)}",
        )

    query = db.query(Document)
    # Apply filters
    if status:
        query = query.filter(Document.status == status)

    if file_type:
        query = query.filter(Document.file_type == file_type)

    if search:
        query = query.filter(Document.filename.ilike(f"%{search}%"))
    # Count filtered records
    total = query.count()

    # Pagination
    offset = (page - 1) * limit  # page=1 → skip 0, page=2 → skip 10

    documents = (
        query.order_by(Document.created_at.desc()).offset(offset).limit(limit).all()
    )
    total_pages = max(1, (total + limit - 1) // limit)
    logger.info(
        "Document fetched successfully | returned=%s | total=%s | total_pages=%s",
        len(documents),
        total,
        total_pages,
    )
    return PaginatedDocuments(
        total=total,
        page=page,
        limit=limit,
        total_pages=total_pages,
        items=[
            DocumentListItem(
                document_id=doc.id,
                filename=doc.filename,
                file_type=doc.file_type,
                file_size_bytes=doc.file_size_bytes,
                status=doc.status,
                created_at=doc.created_at,
            )
            for doc in documents
        ],
    )


@router.post("/search", response_model=SearchResponse)
def search_documents(
    request: SearchRequest,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    logger.info(
        "Search request | query_preview='%s' | document_id=%s | top_k=%d",
        request.query[:50],
        request.document_id,
        request.top_k,
    )

    # If a specific document_id is requested, verify ownership before searching.
    if request.document_id:
        _get_owned_document_or_404(request.document_id, db, current_user)

    results = retrieve_chunks(
        query=request.query,
        db=db,
        document_id=request.document_id,
        top_k=request.top_k,
        owner_id=None if _is_admin(current_user) else current_user["id"],
    )

    return SearchResponse(
        query=request.query,
        results=results,
        total_results=len(results),
    )


# ── GET /documents/{document_id} ───────────────────────────────────


@router.get("/{document_id}", response_model=DocumentDetail)
def get_document(document_id: str, db: Session = Depends(get_db), current_user: dict = Depends(get_current_user)):
    """Return details for one document including chunk count (owner/admin only)."""
    document = _get_owned_document_or_404(document_id, db, current_user)

    chunk_count = (
        db.query(DocumentChunk).filter(DocumentChunk.document_id == document_id).count()
    )

    return DocumentDetail(
        document_id=document.id,
        filename=document.filename,
        file_type=document.file_type,
        file_size_bytes=document.file_size_bytes,
        status=document.status,
        created_at=document.created_at,
        chunk_count=chunk_count,
    )


# --------- DELETE /documents/{document_id}------------------


@router.delete("/{document_id}", status_code=200, response_model=DocumentDelete)
def delete_document(document_id: str, db: Session = Depends(get_db), current_user: dict = Depends(get_current_user)):
    # Ownership check first (prevents deleting another user's document by ID).
    document = _get_owned_document_or_404(document_id, db, current_user)
    filename = document.filename
    db.delete(document)  # ORM delete keeps behavior clear; cascades remove chunks/embeddings
    db.commit()
    return DocumentDelete(
        filename=filename,
        message="Document Deleted Successfully",
        document_id=document_id,
    )


@router.get("/{document_id}/chunks", status_code=200, response_model=list[ChunkItem])
def get_document_chunks(document_id: str, db: Session = Depends(get_db), current_user: dict = Depends(get_current_user)):
    """Return chunks for a document only if the current user owns it (or is admin)."""
    try:
        _get_owned_document_or_404(document_id, db, current_user)

        chunks = (
            db.query(DocumentChunk)
            .filter(DocumentChunk.document_id == document_id)
            .order_by(DocumentChunk.chunk_index)
            .all()
        )

        return [
            ChunkItem(
                chunk_id=chunk.id,
                chunk_index=chunk.chunk_index,
                content=chunk.content,
                token_count=chunk.token_count,
            )
            for chunk in chunks
        ]
    except HTTPException:
        raise  # let it pass through untouched
    except Exception as exc:
        logger.error(
            "unable to retrive document chunks | document_id=%s | detail=%s",
            document_id,
            str(exc),
        )

        raise HTTPException(status_code=500, detail="Internal server error")
