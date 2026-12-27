// src/modules/search/index.ts
export { default as SearchPage } from './pages/SearchPage'
export { useSearch } from './hooks/useSearch'
export { searchDocuments, listReadyDocuments } from './services/searchService'
export type { SearchRequest, SearchResponse, RetrievedChunk } from './types'
