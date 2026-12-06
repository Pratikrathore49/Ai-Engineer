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
    <span className="inline-flex items-center gap-1.5 px-2 py-1 bg-[#0f172a] border border-[#2a3a5a] rounded-md text-[10px] text-slate-400">
      <FileText size={10} className="text-blue-300" />
      <span className="truncate max-w-[120px]">{source.filename}</span>
      <span className="text-slate-600">·</span>
      <span>chunk {source.chunk_index}</span>
      <span className={`${pct >= 70 ? 'text-emerald-300' : pct >= 50 ? 'text-blue-300' : 'text-amber-300'}`}>{pct}%</span>
    </span>
  )
}

function MessageBubble({ message }: { message: Message }) {
  const isUser = message.role === 'user'
  return (
    <div className={`flex gap-2.5 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
      <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${isUser ? 'bg-blue-600' : 'bg-[#223152] border border-[#334766]'}`}>
        {isUser ? <User size={13} className="text-white" /> : <Bot size={13} className="text-slate-200" />}
      </div>
      <div className={`max-w-[86%] ${isUser ? 'items-end' : 'items-start'} flex flex-col gap-1.5`}>
        <div className={`px-3.5 py-2.5 rounded-2xl text-[13px] leading-relaxed whitespace-pre-wrap ${isUser ? 'bg-blue-600 text-white rounded-tr-md shadow-md shadow-blue-900/20' : 'bg-[#18243d] border border-[#2a3a5a] text-slate-200 rounded-tl-md'}`}>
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
      <div className="w-7 h-7 rounded-full bg-[#223152] border border-[#334766] flex items-center justify-center shrink-0">
        <Bot size={13} className="text-slate-200" />
      </div>
      <div className="bg-[#18243d] border border-[#2a3a5a] px-3.5 py-3 rounded-2xl rounded-tl-md">
        <div className="flex gap-1 items-center">
          <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:0ms]" />
          <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:150ms]" />
          <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:300ms]" />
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
    <aside className="w-[360px] min-w-[340px] h-screen bg-[#0f172a]/70 backdrop-blur-xl border-l border-[#26324a] flex flex-col overflow-hidden">
      <div className="px-4 py-4 border-b border-[#26324a]">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-900/30">
              <Sparkles size={15} className="text-white" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white">Document Assistant</h2>
              <p className="text-[11px] text-slate-400">Grounded answers with citations</p>
            </div>
          </div>
          <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20">
            <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full" />
            <span className="text-[10px] text-emerald-300 font-medium">Online</span>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {!hasMessages && (
          <div className="h-full flex flex-col items-center justify-center text-center px-4">
            <div className="w-14 h-14 bg-[#18243d] border border-[#2a3a5a] rounded-2xl flex items-center justify-center mb-4">
              <MessageSquare size={22} className="text-slate-400" />
            </div>
            <p className="text-sm font-medium text-slate-100">Ask your documents anything</p>
            <p className="text-xs text-slate-500 mt-1.5 leading-relaxed max-w-[240px]">
              Upload a document, then ask a question. I’ll answer using the most relevant chunks and show sources.
            </p>
            <div className="mt-5 w-full space-y-2">
              {['Summarize the key points', 'What does this document say about...?', 'List important action items'].map((hint) => (
                <button key={hint} onClick={() => setInput(hint)} className="w-full text-left px-3 py-2 rounded-lg bg-[#121c31] border border-[#26324a] text-[11px] text-slate-400 hover:text-slate-200 hover:border-[#35507a] transition-colors">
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

      <div className="px-4 py-4 border-t border-[#26324a] bg-[#0f172a]/40">
        <div className={`flex items-center gap-2 bg-[#0f172a] rounded-xl px-3 py-2.5 border transition-colors ${input.length > 0 ? 'border-blue-500/50' : 'border-[#2a3a5a]'}`}>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask a question..."
            disabled={ragMutation.isPending}
            className="flex-1 bg-transparent text-sm text-slate-200 placeholder-slate-500 outline-none disabled:cursor-not-allowed"
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || ragMutation.isPending}
            className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center hover:bg-blue-500 transition-colors disabled:opacity-40 disabled:cursor-not-allowed shadow-md shadow-blue-900/20"
          >
            {ragMutation.isPending ? <Loader2 size={14} className="text-white animate-spin" /> : <Send size={14} className="text-white" />}
          </button>
        </div>
        <div className="mt-2 flex items-center justify-between text-[10px] text-slate-600">
          <span>Enter to send</span>
          <span>{conversationId ? 'Conversation active' : 'New conversation'}</span>
        </div>
      </div>
    </aside>
  )
}
