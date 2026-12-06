// src/components/ChatPanel.tsx
// Full RAG chat panel — connected to POST /rag/ask.
// Features: document selector, optimistic messages, source citations,
//           typing indicator, conversation memory via conversation_id.

import { useMutation, useQuery } from '@tanstack/react-query'
import {
    Bot,
    ChevronDown,
    FileText,
    Loader2,
    MessageSquare,
    RefreshCw,
    Send,
    User,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { listDocuments } from '../lib/documents'
import { askQuestion } from '../lib/rag'
import type { Message, SourceCitation } from '../types'

function generateId(): string {
    return Math.random().toString(36).slice(2, 11)
}

// ── Source citation pill ───────────────────────────────────────────
function SourcePill({ source }: { source: SourceCitation }) {
    const pct = Math.round(source.similarity_score * 100)
    return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#0f172a] border border-[#334155] rounded-md text-xs text-slate-400">
            <FileText size={10} className="text-blue-400 shrink-0" />
            <span className="truncate max-w-[100px]">{source.filename}</span>
            <span className="text-slate-600">·</span>
            <span className="text-slate-500 shrink-0">c{source.chunk_index}</span>
            <span className={`shrink-0 font-medium ${pct >= 70 ? 'text-emerald-400' : pct >= 50 ? 'text-blue-400' : 'text-amber-400'}`}>
                {pct}%
            </span>
        </span>
    )
}

// ── Message bubble ─────────────────────────────────────────────────
function MessageBubble({ message }: { message: Message }) {
    const isUser = message.role === 'user'
    return (
        <div className={`flex gap-2 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>

            {/* Avatar */}
            <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${isUser ? 'bg-blue-600' : 'bg-[#334155]'}`}>
                {isUser
                    ? <User size={12} className="text-white" />
                    : <Bot size={12} className="text-slate-300" />
                }
            </div>

            {/* Content */}
            <div className={`max-w-[88%] flex flex-col gap-1.5 ${isUser ? 'items-end' : 'items-start'}`}>
                <div className={`px-3 py-2 rounded-xl text-xs leading-relaxed ${isUser
                        ? 'bg-blue-600 text-white rounded-tr-sm'
                        : 'bg-[#334155] text-slate-200 rounded-tl-sm'
                    }`}>
                    {/* Render newlines from LLM responses */}
                    {message.content.split('\n').map((line, i) => (
                        <span key={i}>
                            {line}
                            {i < message.content.split('\n').length - 1 && <br />}
                        </span>
                    ))}
                </div>

                {/* Sources — only on assistant messages */}
                {message.sources && message.sources.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                        {message.sources.map((s, i) => (
                            <SourcePill key={i} source={s} />
                        ))}
                    </div>
                )}
            </div>

        </div>
    )
}

// ── Typing indicator ──────────────────────────────────────────────
function TypingIndicator() {
    return (
        <div className="flex gap-2">
            <div className="w-6 h-6 rounded-full bg-[#334155] flex items-center justify-center shrink-0">
                <Bot size={12} className="text-slate-300" />
            </div>
            <div className="bg-[#334155] px-3 py-2.5 rounded-xl rounded-tl-sm">
                <div className="flex gap-1 items-center h-3">
                    <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:0ms]" />
                    <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:150ms]" />
                    <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:300ms]" />
                </div>
            </div>
        </div>
    )
}

// ── Document selector ─────────────────────────────────────────────
function DocumentSelector({
    value,
    onChange,
}: {
    value: string
    onChange: (id: string) => void
}) {
    const [open, setOpen] = useState(false)

    const { data } = useQuery({
        queryKey: ['documents', { page: 1, limit: 100, status: 'ready' }],
        queryFn: () => listDocuments({ page: 1, limit: 100, status: 'ready' }),
    })
    const docs = data?.items ?? []

    const selectedDoc = docs.find((d) => d.document_id === value)
    const label = selectedDoc ? selectedDoc.filename : 'All documents'

    return (
        <div className="relative">
            <button
                onClick={() => setOpen((v) => !v)}
                className="flex items-center gap-1.5 w-full px-2.5 py-1.5 bg-[#0f172a] border border-[#334155] rounded-lg text-xs text-slate-400 hover:text-white hover:border-slate-500 transition-colors"
            >
                <FileText size={11} className="text-blue-400 shrink-0" />
                <span className="flex-1 text-left truncate">{label}</span>
                <ChevronDown size={11} />
            </button>

            {open && (
                <div className="absolute bottom-full left-0 right-0 mb-1 bg-[#1e293b] border border-[#334155] rounded-xl overflow-hidden shadow-xl z-50">
                    <div
                        onClick={() => { onChange(''); setOpen(false) }}
                        className={`px-3 py-2 text-xs cursor-pointer transition-colors ${!value ? 'bg-blue-600/20 text-blue-400' : 'text-slate-400 hover:bg-[#334155] hover:text-white'
                            }`}
                    >
                        All documents
                    </div>
                    {docs.map((doc) => (
                        <div
                            key={doc.document_id}
                            onClick={() => { onChange(doc.document_id); setOpen(false) }}
                            className={`px-3 py-2 text-xs cursor-pointer transition-colors truncate ${value === doc.document_id ? 'bg-blue-600/20 text-blue-400' : 'text-slate-400 hover:bg-[#334155] hover:text-white'
                                }`}
                        >
                            {doc.filename}
                        </div>
                    ))}
                    {docs.length === 0 && (
                        <div className="px-3 py-3 text-xs text-slate-600 text-center">
                            No ready documents
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}

// ── Main panel ────────────────────────────────────────────────────
function ChatPanel() {
    const [messages, setMessages] = useState<Message[]>([])
    const [input, setInput] = useState('')
    const [conversationId, setConversationId] = useState<string | null>(null)
    const [selectedDocId, setSelectedDocId] = useState('')
    const bottomRef = useRef<HTMLDivElement>(null)

    // Auto-scroll on new messages
    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, [messages])

    const ragMutation = useMutation({
        mutationFn: askQuestion,
        onSuccess: (data) => {
            // Store conversation_id from first reply — subsequent questions
            // pass it so the backend keeps the conversation in Redis
            if (!conversationId) setConversationId(data.conversation_id)

            setMessages((prev) => [
                ...prev,
                {
                    id: generateId(),
                    role: 'assistant',
                    content: data.answer,
                    sources: data.sources,
                    timestamp: new Date(),
                },
            ])
        },
        onError: () => {
            setMessages((prev) => [
                ...prev,
                {
                    id: generateId(),
                    role: 'assistant',
                    content: 'Something went wrong. Please try again.',
                    timestamp: new Date(),
                },
            ])
        },
    })

    function handleSend() {
        const question = input.trim()
        if (!question || ragMutation.isPending) return

        // Optimistic — show user message immediately, don't wait for API
        setMessages((prev) => [
            ...prev,
            { id: generateId(), role: 'user', content: question, timestamp: new Date() },
        ])
        setInput('')

        ragMutation.mutate({
            question,
            conversation_id: conversationId,
            document_id: selectedDocId || null,
            top_k: 5,
        })
    }

    function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            handleSend()
        }
    }

    function clearChat() {
        setMessages([])
        setConversationId(null)
    }

    const hasMessages = messages.length > 0

    return (
        <aside className="w-80 min-w-[320px] h-screen bg-[#1e293b] border-l border-[#334155] flex flex-col overflow-hidden">

            {/* Header */}
            <div className="px-4 py-3.5 border-b border-[#334155]">
                <div className="flex items-center justify-between mb-0.5">
                    <div className="flex items-center gap-2">
                        <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full" />
                        <h2 className="text-sm font-semibold text-white">Document Assistant</h2>
                    </div>
                    {hasMessages && (
                        <button
                            onClick={clearChat}
                            className="p-1 text-slate-500 hover:text-slate-300 hover:bg-[#334155] rounded-md transition-colors"
                            title="Clear chat"
                        >
                            <RefreshCw size={12} />
                        </button>
                    )}
                </div>
                <p className="text-xs text-slate-500">Ask questions about your documents</p>
            </div>

            {/* Messages area */}
            <div className="flex-1 overflow-y-auto px-3 py-3 space-y-3">
                {!hasMessages && (
                    <div className="h-full flex flex-col items-center justify-center text-center px-2">
                        <div className="w-11 h-11 bg-[#334155]/60 rounded-full flex items-center justify-center mb-3">
                            <MessageSquare size={18} className="text-slate-500" />
                        </div>
                        <p className="text-xs font-medium text-slate-400">No messages yet</p>
                        <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                            Select a document below, then ask a question
                        </p>
                    </div>
                )}

                {messages.map((msg) => (
                    <MessageBubble key={msg.id} message={msg} />
                ))}

                {ragMutation.isPending && <TypingIndicator />}

                <div ref={bottomRef} />
            </div>

            {/* Input area */}
            <div className="px-3 py-3 border-t border-[#334155] space-y-2">
                {/* Document selector */}
                <DocumentSelector value={selectedDocId} onChange={setSelectedDocId} />

                {/* Text input + send */}
                <div className={`flex items-center gap-2 bg-[#0f172a] rounded-xl px-3 py-2.5 border transition-colors ${input.length > 0 ? 'border-blue-500/40' : 'border-[#334155]'
                    }`}>
                    <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="Ask a question…"
                        disabled={ragMutation.isPending}
                        className="flex-1 bg-transparent text-xs text-slate-300 placeholder-slate-600 outline-none disabled:cursor-not-allowed"
                    />
                    <button
                        onClick={handleSend}
                        disabled={!input.trim() || ragMutation.isPending}
                        className="w-6 h-6 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg flex items-center justify-center transition-colors shrink-0"
                    >
                        {ragMutation.isPending
                            ? <Loader2 size={12} className="text-white animate-spin" />
                            : <Send size={12} className="text-white" />
                        }
                    </button>
                </div>

                {conversationId && (
                    <p className="text-[10px] text-slate-700 text-center">
                        Conversation active · context retained
                    </p>
                )}
            </div>

        </aside>
    )
}

export default ChatPanel
