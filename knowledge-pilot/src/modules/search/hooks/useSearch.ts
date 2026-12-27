// src/modules/search/hooks/useSearch.ts
// Owns the search mutation state. Nothing here knows about UI.
import { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { listReadyDocuments, searchDocuments } from '../services/searchService'
import type { RetrievedChunk } from '../types'

export function useSearch() {
  const [query, setQuery] = useState('')
  const [submittedQuery, setSubmittedQuery] = useState('')
  const [topK, setTopK] = useState(5)
  const [documentId, setDocumentId] = useState<string>('')

  const { data: readyDocs = [] } = useQuery({
    queryKey: ['documents', 'ready'],
    queryFn: listReadyDocuments,
    staleTime: 60_000,
  })

  const mutation = useMutation({
    mutationFn: searchDocuments,
  })

  function submit() {
    const trimmed = query.trim()
    if (!trimmed) return
    setSubmittedQuery(trimmed)
    mutation.mutate({
      query: trimmed,
      document_id: documentId || null,
      top_k: topK,
    })
  }

  const results: RetrievedChunk[] = mutation.data?.results ?? []
  const hasSearched = !!submittedQuery
  const isSearching = mutation.isPending
  const isError = mutation.isError
  const noResults = hasSearched && !isSearching && results.length === 0

  return {
    query,
    setQuery,
    submittedQuery,
    topK,
    setTopK,
    documentId,
    setDocumentId,
    readyDocs,
    submit,
    results,
    hasSearched,
    isSearching,
    isError,
    noResults,
  }
}
