// src/lib/documents.ts
// All document-related API calls, typed against the real backend schemas.
// Backend routes: GET /documents (paginated), POST /upload, GET /:id,
//                 DELETE /:id, GET /:id/chunks, POST /search

import type {
    ChunkItem,
    Document,
    DocumentListParams,
    DocumentUploadResponse,
    PaginatedDocuments,
    SearchRequest,
    SearchResponse,
} from '../types'
import { apiClient } from './client'

// ── Upload ─────────────────────────────────────────────────────────
// multipart/form-data — axios sets Content-Type automatically with FormData
export async function uploadDocument(file: File): Promise<DocumentUploadResponse> {
    const form = new FormData()
    form.append('file', file)
    const res = await apiClient.post<DocumentUploadResponse>('/documents/upload', form)
    return res.data
}

// ── List (paginated + filterable) ─────────────────────────────────
// Maps to: GET /documents?page=1&limit=10&status=ready&file_type=pdf&search=foo
export async function listDocuments(params: DocumentListParams = {}): Promise<PaginatedDocuments> {
    const res = await apiClient.get<PaginatedDocuments>('/documents', { params })
    return res.data
}

// ── Single document ───────────────────────────────────────────────
// Maps to: GET /documents/:id — returns DocumentDetail (includes chunk_count)
export async function getDocument(documentId: string): Promise<Document> {
    const res = await apiClient.get<Document>(`/documents/${documentId}`)
    return res.data
}

// ── Delete ────────────────────────────────────────────────────────
// Maps to: DELETE /documents/:id
export async function deleteDocument(documentId: string): Promise<void> {
    await apiClient.delete(`/documents/${documentId}`)
}

// ── Chunks ────────────────────────────────────────────────────────
// Maps to: GET /documents/:id/chunks — ordered by chunk_index
export async function getDocumentChunks(documentId: string): Promise<ChunkItem[]> {
    const res = await apiClient.get<ChunkItem[]>(`/documents/${documentId}/chunks`)
    return res.data
}

// ── Semantic search ───────────────────────────────────────────────
// Maps to: POST /documents/search
export async function searchDocuments(request: SearchRequest): Promise<SearchResponse> {
    const res = await apiClient.post<SearchResponse>('/documents/search', request)
    return res.data
}
