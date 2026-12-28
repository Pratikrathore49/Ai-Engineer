# app/models.py
#
# SQLAlchemy ORM models — one class = one database table.
# with a different model without to
# WHY ORM MODELS INSTEAD OF RAW SQL?
#   With raw SQL you'd write CREATE TABLE manually, handle types yourself,
#   and have no Python object to work with.
#   With SQLAlchemy ORM:
#     - Each class IS the table definition
#     - Each class attribute IS a column
#     - Python objects map directly to rows
#     - SQLAlchemy generates the SQL for you
#
# WHY THREE TABLES?
#   This is the standard RAG data model used in production:
#
#   documents          → one row per uploaded file (PDF, TXT, MD)
#       ↓ 1-to-many
#   document_chunks    → one row per text chunk cut from that file
#       ↓ 1-to-1
#   chunk_embeddings   → one row per chunk's vector (the numbers the
#                        embedding model produced)
#
#   Keeping embeddings in a separate table lets you re-embed chunks
#  uching the chunk text, and lets
#   you store multiple embeddings per chunk (different models).

import uuid
from datetime import datetime, timezone

from pgvector.sqlalchemy import Vector
from sqlalchemy import DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import DateTime, ForeignKey, Integer, String, Text, UniqueConstraint
from app.core.db import Base
from app.documents.embedder import EMBEDDING_DIMENSIONS


# ── Helper: generate a UUID string ────────────────────────────────
def _uuid() -> str:
    return str(uuid.uuid4())


# ── Table 1: documents ─────────────────────────────────────────────


class Document(Base):
    __tablename__ = "documents"

    id: Mapped[str] = mapped_column(
        UUID(as_uuid=False),
        primary_key=True,
        default=_uuid,
        # WHY UUID as primary key?
        #   Auto-increment integers are predictable (user can guess id=1, id=2).
        #   UUIDs are random and unguessable — safer for APIs.
        #   as_uuid=False → store as string, not Python UUID object,
        #   so json serialization works without extra steps.
    )
    # Owner link for user-level authorization (RBAC/ownership enforcement).
    # WHY nullable=True:
    # - Keeps backward compatibility with old rows created before auth existed.
    # - New uploads will set owner_id from the authenticated JWT user.

    # commented out for some time below

    # owner_id: Mapped[str | None] = mapped_column(
    #     UUID(as_uuid=False),
    #     ForeignKey("users.id", ondelete="CASCADE"),
    #     nullable=True,
    #     index=True,
    # )

    filename: Mapped[str] = mapped_column(String(255), nullable=False)
    file_extension: Mapped[str] = mapped_column(
        String(10),
        nullable=True,  # nullable=True because existing rows don't have it yet
        # Stores just the extension: "pdf", "txt", "docx", "md"
        # Allows fast filtering like: WHERE file_extension = 'pdf'
    )

    file_type: Mapped[str] = mapped_column(
        String(10),
        nullable=False,
        # WHY String(10)?
        #   "pdf", "txt", "md" — short strings, no need for Text.
        #   Constraining length catches bugs early.
    )
    file_size_bytes: Mapped[int] = mapped_column(Integer, nullable=False)
    status: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
        default="processing",
        index=True,
        # Values: "processing" | "ready" | "failed"
        # WHY a string and not an Enum?
        #   Simple strings are easier to extend later without a DB migration.
        #   For strict validation use Python Enum in the service layer.
    )
    # Now this column is required — every document must have content
    content: Mapped[str] = mapped_column(
        Text,
        nullable=False,
        # Stores the full extracted text of the document.
        # nullable = True so old rows without content don't break.
        # task 17 (chunking) reads this column to split
    )
    # description: Mapped[str] = mapped_column(
    #     Text,
    #     nullable=True,  # nullable=True so existing rows are not affected
    #     default=None,  # existing rows get NULL, which is fine
    #     # WHY nullable=True for new columns?
    #     # If you set nullable=False on a new column, PostgreSQL must put a value
    #     # in every existing row. If there is no default, the migration fails.
    #     # Always add new columns as nullable=True first. You can tighten it later.
    # )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
        # WHY timezone=True?
        #   Always store timestamps in UTC. If you store local time you'll
        #   get bugs when servers are in different timezones.
    )
    notes: Mapped[str] = mapped_column(Text,nullable=True)
    # Relationship: one Document has many DocumentChunks
    # WHY define relationships?
    #   So you can write  document.chunks  in Python and SQLAlchemy
    #   automatically fetches the related rows. No manual JOIN needed.

    tags: Mapped[list["DocumentTag"]] = relationship(
        "DocumentTag", back_populates="document", cascade="all, delete-orphan"
    )

    __table_args__ = (
        UniqueConstraint("filename", name="uq_documents_filename"),
        # name='uq_documents_filename' gives it an explicit name.
        # WHY name it explicitly?
        #   If you don't name it, PostgreSQL generates a random name like
        #   'documents_filename_key'. When you need to drop it in a future
        #   migration, you won't know what it's called.
        #   Convention: uq_tablename_columnname
    )
    chunks: Mapped[list["DocumentChunk"]] = relationship(
        "DocumentChunk",
        back_populates="document",
        cascade="all, delete-orphan",
        # cascade="all, delete-orphan" means: if you delete a Document,
        # all its chunks (and their embeddings) are deleted automatically.
    )


# ── Table 2: document_chunks ───────────────────────────────────────


class DocumentChunk(Base):
    __tablename__ = "document_chunks"

    id: Mapped[str] = mapped_column(
        UUID(as_uuid=False), primary_key=True, default=_uuid
    )
    document_id: Mapped[str] = mapped_column(
        UUID(as_uuid=False),
        ForeignKey("documents.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        # WHY ForeignKey with ondelete="CASCADE"?
        #   Enforces referential integrity at the DATABASE level.
        #   If the parent Document is deleted, PostgreSQL automatically
        #   deletes all its chunks too — no orphaned rows.
    )
    chunk_index: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        # The position of this chunk in the original document.
        # chunk_index=0 is the first chunk, 1 is the second, etc.
        # Important for reconstructing document order when retrieving.
    )
    content: Mapped[str] = mapped_column(
        Text,
        nullable=False,
        # WHY Text and not String(n)?
        #   Text has no length limit — chunks can be hundreds of words.
        #   String(n) would silently truncate or error on long chunks.
    )
    token_count: Mapped[int] = mapped_column(
        Integer,
        nullable=True,
        # How many tokens this chunk uses. Useful for:
        #   - Staying under LLM context limits
        #   - Billing estimation
        #   - Chunking strategy tuning
        # Nullable because we might not always compute it.
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )

    # Relationships
    document: Mapped["Document"] = relationship("Document", back_populates="chunks")
    embedding: Mapped["ChunkEmbedding"] = relationship(
        "ChunkEmbedding",
        back_populates="chunk",
        cascade="all, delete-orphan",
        uselist=False,
        # uselist=False → one-to-one relationship
        # Each chunk has exactly one embedding row.
    )


# ── Table 3: chunk_embeddings ──────────────────────────────────────


class ChunkEmbedding(Base):
    __tablename__ = "chunk_embeddings"

    id: Mapped[str] = mapped_column(
        UUID(as_uuid=False), primary_key=True, default=_uuid
    )
    chunk_id: Mapped[str] = mapped_column(
        UUID(as_uuid=False),
        ForeignKey("document_chunks.id", ondelete="CASCADE"),
        nullable=False,
    )
    embedding = mapped_column(
        Vector(EMBEDDING_DIMENSIONS),
        nullable=False,
        # EMBEDDING_DIMENSIONS is read from embedder.py which reads
        # EMBEDDING_PROVIDER from .env:
        #   local  → 384  (all-MiniLM-L6-v2)
        #   openai → 1536 (text-embedding-3-small)
        #
        # ⚠️  If you change EMBEDDING_PROVIDER you must drop and recreate
        #     this table — the vector size is fixed at table creation time.
        #     Run: docker compose down -v && docker compose up -d
        #     then restart the app to recreate tables with the new dimension.
    )
    model: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
        # Which embedding model produced this vector.
        # e.g. "text-embedding-3-small", "text-embedding-ada-002"
        # Storing this lets you re-embed with a new model later
        # and compare results side by side.
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )

    # Relationship back to the chunk
    chunk: Mapped["DocumentChunk"] = relationship(
        "DocumentChunk", back_populates="embedding"
    )


# ── Table 4: document_tags ─────────────────────────────────────────
# ── Table 4: document_tags ─────────────────────────────────────────


class DocumentTag(Base):
    __tablename__ = "document_tags"

    id: Mapped[str] = mapped_column(
        UUID(as_uuid=False), primary_key=True, default=_uuid
    )
    document_id: Mapped[str] = mapped_column(
        UUID(as_uuid=False),
        ForeignKey("documents.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        # ForeignKey enforces that document_id must exist in documents.id
        # ondelete="CASCADE" → if document is deleted, its tags are deleted too
        # index=True → speeds up queries like "get all tags for this document"
    )
    tag: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
        # Examples: "finance", "legal", "hr", "technical"
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )

    # Relationship back to parent document
    document: Mapped["Document"] = relationship(
        "Document",
        back_populates="tags",
    )
