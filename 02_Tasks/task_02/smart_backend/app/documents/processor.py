# app/documents/processor.py
#
# Text extraction from uploaded files.
#
# WHY A SEPARATE FILE?
#   Text extraction is pure logic — no FastAPI, no DB, no HTTP.
#   Keeping it separate means you can test it in isolation and
#   reuse it from a background worker later without importing FastAPI.

import io
import logging

from fastapi import HTTPException

logger = logging.getLogger(__name__)

SUPPORTED_TYPES = {"pdf", "txt", "md","docx"}


def extract_text(file_bytes: bytes, file_type: str) -> str:
    """
    Extract plain text from uploaded file bytes.

    Args:
        file_bytes: raw bytes of the uploaded file
        file_type:  "pdf", "txt", or "md"

    Returns:
        Cleaned plain text string

    Raises:
        HTTPException 400 for unsupported file types or extraction errors
    """
    print(f"checking file_type before {file_type}")
    file_type = file_type.lower().strip(".")
    print(f"checking file_type after {file_type}")
    if file_type not in SUPPORTED_TYPES:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type '{file_type}'. "
                   f"Allowed: {', '.join(sorted(SUPPORTED_TYPES))}",
        )

    try:
        if file_type == "pdf":
            return _extract_pdf(file_bytes)
        elif file_type == "docx":
            return _extract_docx(file_bytes)
        else:
            # txt and md are both plain text — just decode
            return _extract_text(file_bytes)

    except HTTPException:
        raise  # re-raise our own errors unchanged
    except Exception as exc:
        logger.error(
            "Text extraction failed | file_type=%s | error=%s",
            file_type, str(exc),
        )
        raise HTTPException(
            status_code=422,
            detail=f"Could not extract text from {file_type} file: {str(exc)}",
        )


def _extract_docx(file_bytes: bytes) -> str:
    """
    Extract text from a Word .docx file.

    WHY python-docx?
      A .docx file is a ZIP archive containing XML files.
      python-docx handles the ZIP + XML parsing and gives us
      a clean Document object with paragraphs and tables.
      Reading the ZIP manually would take 100+ lines of XML parsing.

    WHY extract tables separately?
      Tables in Word documents are not part of the paragraph flow.
      They live in a separate XML structure. If you only iterate
      doc.paragraphs you silently miss all table content —
      which for legal contracts is often the most important part
      (payment terms, parties, dates, obligations).

    EXTRACTION ORDER:
      We iterate doc.paragraphs for body text, then iterate
      doc.tables for table content. This preserves reading order
      for the main body. Table content is appended after body text
      with a clear separator so the LLM knows it came from a table.
    """
    try:
        from docx import Document as DocxDocument
    except ImportError:
        raise HTTPException(
            status_code=500,
            detail="python-docx is not installed. Run: pip install python-docx==1.1.2",
        )

    doc = DocxDocument(io.BytesIO(file_bytes))

    parts: list[str] = []

    # ── Body paragraphs ───────────────────────────────────────────
    # Each paragraph in a Word doc maps to one <w:p> XML element.
    # paragraph.text concatenates all runs (text chunks) in that paragraph.
    for paragraph in doc.paragraphs:
        text = paragraph.text.strip()
        if text:  # skip empty paragraphs (blank lines between sections)
            parts.append(text)

    # ── Tables ────────────────────────────────────────────────────
    # A Word table is a grid of rows and cells.
    # We read cell by cell, row by row, table by table.
    # Each cell can itself contain paragraphs, so we join them.
    for table in doc.tables:
        table_lines: list[str] = []
        for row in table.rows:
            # Join all non-empty cells in this row with a tab separator
            # so "Party A | Obligation | Deadline" reads naturally
            row_cells = [cell.text.strip() for cell in row.cells if cell.text.strip()]
            if row_cells:
                table_lines.append(" | ".join(row_cells))

        if table_lines:
            # Wrap table content so the LLM and chunker know it's a table
            parts.append("[TABLE]\n" + "\n".join(table_lines) + "\n[/TABLE]")

    if not parts:
        raise HTTPException(
            status_code=422,
            detail="Word document has no extractable text.",
        )

    raw = "\n\n".join(parts)
    return _clean_text(raw)


def _extract_pdf(file_bytes: bytes) -> str:
    """Extract text from PDF bytes using pypdf."""
    # Import here so the rest of the module works even if pypdf
    # is not installed (useful for tests that don't test PDF).
    try:
        from pypdf import PdfReader
    except ImportError:
        raise HTTPException(
            status_code=500,
            detail="pypdf is not installed. Run: pip install pypdf==4.3.1",
        )

    reader = PdfReader(io.BytesIO(file_bytes))

    pages_text = []
    for page_num, page in enumerate(reader.pages):
        page_text = page.extract_text()
        if page_text:
            pages_text.append(page_text)
        else:
            logger.debug("PDF page %d had no extractable text", page_num)

    if not pages_text:
        raise HTTPException(
            status_code=422,
            detail="PDF has no extractable text (may be a scanned image PDF).",
        )

    raw = "\n".join(pages_text)
    return _clean_text(raw)

def _extract_text(file_bytes: bytes) -> str:
    """Decode plain text bytes as UTF-8."""
    try:
        raw = file_bytes.decode("utf-8")
    except UnicodeDecodeError:
        # Fallback: try latin-1 which accepts every byte value
        raw = file_bytes.decode("latin-1")
        logger.warning("File was not valid UTF-8, decoded as latin-1")

    return _clean_text(raw)

def _clean_text(text: str) -> str:
    """
    Remove noise from extracted text.

    - Null bytes crash some downstream tools
    - Excessive blank lines waste tokens
    - Leading/trailing whitespace is never useful
    """
    # Remove null bytes
    text = text.replace("\x00", "")

    # Collapse 3+ consecutive newlines into 2
    import re
    text = re.sub(r"\n{3,}", "\n\n", text)

    # Collapse multiple spaces into one (but preserve newlines)
    text = re.sub(r"[ \t]+", " ", text)

    return text.strip()
