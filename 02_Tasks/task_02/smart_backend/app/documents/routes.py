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
from app.core.auth import verify_api_key
from app.core.db import get_db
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
    dependencies=[Depends(verify_api_key)],
)

MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB
ALLOWED_EXTENSIONS = {"pdf", "txt", "md"}


def _get_extension(filename: str) -> str:
    """Extract lowercase extension from filename."""
    if "." not in filename:
        return ""
    return filename.rsplit(".", 1)[-1].lower()


# ── POST /documents/upload ─────────────────────────────────────────


@router.post("/upload", response_model=DocumentUploadResponse, status_code=201)
async def upload_document(
    file: UploadFile,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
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
    document = Document(
        id=str(uuid.uuid4()),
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
):
    """Return all documents ordered by newest first."""
    logger.info("Fetching documents | page=%s | limit=%s", page, limit)

    # Validate inputs

    if page < 1 or not 1 <= limit <= 100:
        logger.warning("Invalid pagination request | page=%s | limit=%s", page, limit)
        raise HTTPException(status_code=400, detail="Invalid pagination parametrs.")

    VALID_STATUSES = {"processing", "ready", "failed"}
    VALID_FILE_TYPES = {"pdf", "txt", "md"}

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
        query
        .order_by(Document.created_at.desc())
        .offset(offset)
        .limit(limit)
        .all()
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
        page_size=limit,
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


# ── GET /documents/{document_id} ───────────────────────────────────


@router.get("/{document_id}", response_model=DocumentDetail)
def get_document(document_id: str, db: Session = Depends(get_db)):
    """Return details for one document including chunk count."""
    document = db.query(Document).filter(Document.id == document_id).first()

    if not document:
        raise HTTPException(status_code=404, detail="Document not found.")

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
def delete_document(document_id: str, db: Session = Depends(get_db)):
    # for learning purpose we write query in both ways
    # document = db.query(Document).filter(Document.id == document_id).first()
    document = (
        db.execute(
            text("""SELECT filename FROM documents WHERE id = :document_id"""),
            {"document_id": document_id},
        )
        .mappings()
        .first()
    )

    if not document:
        raise HTTPException(status_code=404, detail="Document not found")

    # filename = document.filename
    # db.delete(document)
    filename = document["filename"]
    db.execute(
        text("""DELETE FROM documents WHERE id = :document_id"""),
        {"document_id": document_id},
    )
    db.commit()
    return DocumentDelete(
        filename=filename,
        message="Document Deleted Successfully",
        document_id=document_id,
    )


@router.post("/search", response_model=SearchResponse)
def search_documents(request: SearchRequest, db: Session = Depends(get_db)):
    logger.info(
        "Search request | query_preview='%s' | document_id=%s | top_k=%d",
        request.query[:50],
        request.document_id,
        request.top_k,
    )

    results = retrieve_chunks(
        query=request.query,
        db=db,
        document_id=request.document_id,
        top_k=request.top_k,
    )

    return SearchResponse(
        query=request.query,
        results=results,
        total_results=len(results),
    )


@router.get("/{document_id}/chunks", status_code=200, response_model=list[ChunkItem])
def get_document_chunks(document_id: str, db: Session = Depends(get_db)):
    """This Endpoint provide way to know the actual chunks"""
    try:
        document = db.query(Document).filter(Document.id == document_id).first()

        if not document:
            raise HTTPException(status_code=404, detail="Document not found")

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
