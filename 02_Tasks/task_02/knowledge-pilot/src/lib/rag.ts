// src/lib/rag.ts
// RAG pipeline API call — POST /rag/ask

import type { RAGRequest, RAGResponse } from '../types'
import { apiClient } from './client'

export async function askQuestion(request: RAGRequest): Promise<RAGResponse> {
    const response = await apiClient.post<RAGResponse>('/rag/ask', request)
    return response.data
}
