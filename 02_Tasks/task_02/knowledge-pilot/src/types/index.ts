// src/types/index.ts
// Single source of truth for all TypeScript types.
// Every interface maps 1-to-1 to a backend Pydantic schema.

// ── Documents ─────────────────────────────────────────────────────

export interface Document {
    document_id: string
    filename: string
    file_type: 'pdf' | 'txt' | 'md'
    file_size_bytes: number
    status: 'processing' | 'ready' | 'failed'
    created_at: string
    chunk_count?: number  // present on DetailResponse, absent on ListItem
}

export interface DocumentUploadResponse {
    document_id: string
    filename: string
    file_type: string
    file_size_bytes: number
    status: string
}

export interface DocumentDeleteResponse {
    document_id: string
    filename: string
    message: string
}

export interface ChunkItem {
    chunk_id: string
    chunk_index: number
    content: string
    token_count: number | null
}

// ── Pagination ────────────────────────────────────────────────────

export interface DocumentListParams {
    page?: number
    limit?: number
    status?: 'processing' | 'ready' | 'failed'
    file_type?: 'pdf' | 'txt' | 'md'
    search?: string
}

export interface PaginatedDocuments {
    total: number
    page: number
    limit: number
    total_pages: number
    items: Document[]
}

// ── Search ────────────────────────────────────────────────────────

export interface SearchRequest {
    query: string
    document_id?: string | null
    top_k?: number
}

export interface RetrievedChunk {
    chunk_id: string
    content: string
    filename: string
    chunk_index: number
    similarity_score: number
}

export interface SearchResponse {
    query: string
    results: RetrievedChunk[]
    total_results: number
}

// ── RAG ───────────────────────────────────────────────────────────

export interface RAGRequest {
    question: string
    document_id?: string | null
    conversation_id?: string | null
    top_k?: number
}

export interface SourceCitation {
    filename: string
    chunk_index: number
    similarity_score: number
}

export interface RAGResponse {
    answer: string
    conversation_id: string
    sources: SourceCitation[]
    chunks_used: number
}

// ── Chat (UI-only) ────────────────────────────────────────────────

export interface Message {
    id: string
    role: 'user' | 'assistant'
    content: string
    sources?: SourceCitation[]
    timestamp: Date
}
