// src/modules/search/types/index.ts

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
