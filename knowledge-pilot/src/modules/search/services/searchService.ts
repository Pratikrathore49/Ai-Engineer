// src/modules/search/services/searchService.ts
import { apiClient } from '@/infrastructure/api/client'
import type { Document } from '@modules/documents/types'
import type { SearchRequest, SearchResponse } from '../types'

export async function searchDocuments(request: SearchRequest): Promise<SearchResponse> {
  const res = await apiClient.post<SearchResponse>('/documents/search', request)
  return res.data
}

export async function listReadyDocuments(): Promise<Document[]> {
  const res = await apiClient.get<{ items: Document[] }>('/documents', {
    params: { page: 1, limit: 100, status: 'ready' },
  })
  return res.data.items
}
