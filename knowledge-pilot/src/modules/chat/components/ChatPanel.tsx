import { useMutation } from '@tanstack/react-query'
import { Bot, FileText, Loader2, MessageSquare, Send, Sparkles, User } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { askQuestion } from '../services/ragService'
import type { Message, SourceCitation } from '../types'

function generateId(): string {
  return Math.random().toString(36).slice(2, 9)
}

function SourcePill({ source }: { source: SourceCitation }) {
  const pct = Math.round(source.similarity_score * 100)
  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-1 bg-surface border border-border rounded-md text-[10px] text-text-muted">
      <FileText size={10} className="text-brand" />
      <span className="truncate max-w-[120px]">{source.filename}</span>
      <span className="text-text-muted/70">·</span>
      <span>chunk {source.chunk_index}</span>
      <span className={`${pct >= 70 ? 'text-success' : pct >= 50 ? 'text-info' : 'text-warning'}`}>{pct}%</span>
    </span>
  )
}

function MessageBubble({ message }: { message: Message }) {
  const isUser = message.role === 'user'
  return (
    <div className={`flex gap-2.5 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
      <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${isUser ? 'bg-brand' : 'bg-surface-muted border border-border'}`}>
        {isUser ? <User size={13} className="text-brand-contrast" /> : <Bot size={13} className="text-text-primary" />}
      </div>
      <div className={`max-w-[86%] ${isUser ? 'items-end' : 'items-start'} flex flex-col gap-1.5`}>
        <div className={`px-3.5 py-2.5 rounded-2xl text-[13px] leading-relaxed whitespace-pre-wrap ${isUser ? 'bg-brand text-brand-contrast rounded-tr-md shadow-md shadow-brand/20' : 'bg-surface-muted border border-border text-text-primary rounded-tl-md'}`}>
          {message.content}
        </div>
        {message.sources && message.sources.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {message.sources.map((source, i) => <SourcePill key={i} source={source} />)}
          </div>
        )}
      </div>
    </div>
  )
}

function TypingIndicator() {
  return (
    <div className="flex gap-2.5">
      <div className="w-7 h-7 rounded-full bg-surface-muted border border-border flex items-center justify-center shrink-0">
        <Bot size={13} className="text-text-primary" />
      </div>
      <div className="bg-surface-muted border border-border px-3.5 py-3 rounded-2xl rounded-tl-md">
        <div className="flex gap-1 items-center">
          <span className="w-1.5 h-1.5 bg-text-muted rounded-full animate-bounce [animation-delay:0ms]" />
          <span className="w-1.5 h-1.5 bg-text-muted rounded-full animate-bounce [animation-delay:150ms]" />
          <span className="w-1.5 h-1.5 bg-text-muted rounded-full animate-bounce [animation-delay:300ms]" />
        </div>
      </div>
    </div>
  )
}

export function ChatPanel() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [conversationId, setConversationId] = useState<string | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const ragMutation = useMutation({
    mutationFn: askQuestion,
    onSuccess: (data) => {
      if (!conversationId) setConversationId(data.conversation_id)
      setMessages((prev) => [...prev, { id: generateId(), role: 'assistant', content: data.answer, sources: data.sources, timestamp: new Date() }])
    },
    onError: () => {
      setMessages((prev) => [...prev, { id: generateId(), role: 'assistant', content: 'Something went wrong. Please try again.', timestamp: new Date() }])
    },
  })

  function handleSend() {
    const question = input.trim()
    if (!question || ragMutation.isPending) return
    setMessages((prev) => [...prev, { id: generateId(), role: 'user', content: question, timestamp: new Date() }])
    setInput('')
    ragMutation.mutate({ question, conversation_id: conversationId, top_k: 5 })
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const hasMessages = messages.length > 0

  return (
    <aside className="w-[360px] min-w-[340px] h-screen bg-surface/70 backdrop-blur-xl border-l border-border flex flex-col overflow-hidden">
      <div className="px-4 py-4 border-b border-border">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-brand to-indigo-600 flex items-center justify-center shadow-lg shadow-brand/20">
              <Sparkles size={15} className="text-brand-contrast" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-text-primary">Document Assistant</h2>
              <p className="text-[11px] text-text-muted">Grounded answers with citations</p>
            </div>
          </div>
          <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full bg-success-soft border border-success/20">
            <span className="w-1.5 h-1.5 bg-success rounded-full" />
            <span className="text-[10px] text-success font-medium">Online</span>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {!hasMessages && (
          <div className="h-full flex flex-col items-center justify-center text-center px-4">
            <div className="w-14 h-14 bg-surface-muted border border-border rounded-2xl flex items-center justify-center mb-4">
              <MessageSquare size={22} className="text-text-muted" />
            </div>
            <p className="text-sm font-medium text-text-primary">Ask your documents anything</p>
            <p className="text-xs text-text-muted mt-1.5 leading-relaxed max-w-[240px]">
              Upload a document, then ask a question. I’ll answer using the most relevant chunks and show sources.
            </p>
            <div className="mt-5 w-full space-y-2">
              {['Summarize the key points', 'What does this document say about...?', 'List important action items'].map((hint) => (
                <button key={hint} onClick={() => setInput(hint)} className="w-full text-left px-3 py-2 rounded-lg bg-surface border border-border text-[11px] text-text-muted hover:text-text-primary hover:border-border-strong transition-colors">
                  {hint}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((message) => <MessageBubble key={message.id} message={message} />)}
        {ragMutation.isPending && <TypingIndicator />}
        <div ref={bottomRef} />
      </div>

      <div className="px-4 py-4 border-t border-border bg-surface/40">
        <div className={`flex items-center gap-2 bg-surface rounded-xl px-3 py-2.5 border transition-colors ${input.length > 0 ? 'border-brand/50' : 'border-border'}`}>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask a question..."
            disabled={ragMutation.isPending}
            className="flex-1 bg-transparent text-sm text-text-primary placeholder-text-muted outline-none disabled:cursor-not-allowed"
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || ragMutation.isPending}
            className="w-8 h-8 bg-brand rounded-lg flex items-center justify-center hover:bg-brand-hover transition-colors disabled:opacity-40 disabled:cursor-not-allowed shadow-md shadow-brand/20"
          >
            {ragMutation.isPending ? <Loader2 size={14} className="text-brand-contrast animate-spin" /> : <Send size={14} className="text-brand-contrast" />}
          </button>
        </div>
        <div className="mt-2 flex items-center justify-between text-[10px] text-text-muted">
          <span>Enter to send</span>
          <span>{conversationId ? 'Conversation active' : 'New conversation'}</span>
        </div>
      </div>
    </aside>
  )
}
