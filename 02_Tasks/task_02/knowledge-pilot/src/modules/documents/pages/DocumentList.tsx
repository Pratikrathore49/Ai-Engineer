// src/modules/documents/pages/DocumentList.tsx
// Page-level orchestrator — only composes pieces together.
// No formatting logic, no mutation logic, no polling logic lives here.

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Loader2 } from 'lucide-react'
import { DocumentEmptyState } from '../components/DocumentEmptyState'
import { DocumentRow } from '../components/DocumentRow'
import { Pagination } from '../components/Pagination'
import { UploadButton } from '../components/UploadButton'
import { useDocumentUpload } from '../hooks/useDocumentUpload'
import { listDocuments } from '../services/documentService'

const PAGE_SIZE = 10

function DocumentList() {
    const [page, setPage] = useState(1)

    const { data: documents, isLoading } = useQuery({
        queryKey: ['documents', page],
        queryFn: () => listDocuments(page, PAGE_SIZE),
        refetchInterval: 5000,
    })

    const uploadMutation = useDocumentUpload()
    const items = documents?.items ?? []

    return (
        <div>
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-white">My Documents</h1>
                    <p className="text-slate-400 text-sm mt-1">
                        Upload and manage your knowledge base
                    </p>
                </div>

                <UploadButton
                    isPending={uploadMutation.isPending}
                    onFileSelect={(file) => uploadMutation.mutate(file)}
                />
            </div>

            {/* Document list */}
            <div className="bg-[#1e293b] border border-[#334155] rounded-xl overflow-hidden">
                {isLoading && (
                    <div className="flex items-center justify-center py-12">
                        <Loader2 size={24} className="animate-spin text-blue-400" />
                    </div>
                )}

                {!isLoading && items.length === 0 && <DocumentEmptyState />}

                {!isLoading && items.length > 0 && (
                    <div className="divide-y divide-[#334155]/50 px-2 py-2">
                        {items.map((doc) => (
                            <DocumentRow key={doc.document_id} doc={doc} />
                        ))}
                    </div>
                )}
            </div>

            {/* Pagination */}
            {documents && (
                <Pagination
                    page={documents.page}
                    totalPages={documents.total_pages}
                    total={documents.total}
                    limit={PAGE_SIZE}
                    onPageChange={setPage}
                />
            )}

            <p className="text-xs text-slate-600 mt-3 text-center">
                Supported: PDF, TXT, MD · Max size: 10MB
            </p>
        </div>
    )
}

export default DocumentList
