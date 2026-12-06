# What Next: Backend Features to Make the Frontend More Appealing

These backend additions will unlock richer, more polished UI in KnowledgePilot (`knowledge-pilot` + `smart_backend`).

## 1. Dashboard & Analytics APIs
- **Feature:** `GET /stats/overview` returning totals (documents, ready/processing/failed, chunks, conversations, questions asked), storage used, and recent activity.
- **Backend work:** Aggregate queries over `documents`/chunks tables; optionally track query events in DB/Redis.
- **Frontend payoff:** Real dashboard cards, trends, activity timeline, and "workspace health" widgets instead of placeholders.

## 2. Rich Document Processing Status
- **Feature:** Processing stages + progress (`uploaded`, `extracting`, `chunking`, `embedding`, `ready`, `failed`) with percent and error reason.
- **Backend work:** Add `processing_stage`, `progress`, `error_message` fields; update them in `index_document` pipeline.
- **Frontend payoff:** Progress bars, stepper UI, and clearer failure messages (looks much more professional than a static "processing" badge).

## 3. Document Metadata & Auto-Summary
- **Feature:** On ingest, generate/store `title`, `page_count`/`line_count`, `word_count`, `language`, `summary`, and `key_points`.
- **Backend work:** Extract metadata during processing; add an LLM summarization step; expose in document detail/list responses.
- **Frontend payoff:** Document preview cards, "At a glance" panel, summary chips, and better document detail pages.

## 4. Document Preview / Download Endpoint
- **Feature:** `GET /documents/{id}/preview` (text/snippet or rendered pages) and `GET /documents/{id}/download`.
- **Backend work:** Store original file (local disk/S3) or retain safe preview text; stream file with correct content type.
- **Frontend payoff:** In-app preview modal, "Open original" action, and a more complete document experience.

## 5. Chunk Explorer with Highlights
- **Feature:** Return chunk positions/offsets and matched snippet highlights in search/RAG responses.
- **Backend work:** Store `start_offset/end_offset` (or page/section) per chunk; include highlighted snippets in retrieval results.
- **Frontend payoff:** Highlighted search results, "why this matched" UI, and clickable citations that jump to the exact source text.

## 6. Smarter Search API
- **Feature:** Search filters/sort + suggestions (`/documents/search/suggestions`, recent queries, typo-tolerant query handling).
- **Backend work:** Add sort (`relevance`, `newest`), filters (date/type/status), and suggestion endpoint (from filenames/common terms/history).
- **Frontend payoff:** Polished search page with autocomplete, filters, empty states, and result cards that feel fast and useful.

## 7. Chat Streaming (SSE/WebSocket)
- **Feature:** Stream RAG answers token-by-token (`/rag/ask/stream`).
- **Backend work:** Add Server-Sent Events or WebSocket endpoint; stream LLM output while keeping final citations payload.
- **Frontend payoff:** Live typing effect, perceived speed boost, and a modern chat experience.

## 8. Conversation History Management
- **Feature:** Endpoints to list/get/rename/delete conversations and their messages.
- **Backend work:** Persist conversation metadata/messages (Redis + DB or DB-backed store); expose CRUD/list APIs.
- **Frontend payoff:** Chat history sidebar, resume past chats, rename sessions, and "recent conversations" UI.

## 9. Suggested Questions & Follow-ups
- **Feature:** `POST /rag/suggestions` or include `suggested_questions` in RAG response.
- **Backend work:** Generate 3–5 relevant follow-up questions from document/context using LLM or retrieval heuristics.
- **Frontend payoff:** Clickable suggestion chips under chat/search, improving engagement and guiding users.

## 10. Document Organization Features
- **Feature:** Tags, collections/folders, favorites/pin, and bulk actions.
- **Backend work:** Add tables/fields (`tags`, `document_tags`, `collection_id`, `is_favorite`); support bulk delete/reindex.
- **Frontend payoff:** Filters, colored tags, pinned items, folder views, and cleaner document management UI.

## 11. Reindex / Retry & Notifications
- **Feature:** `POST /documents/{id}/reindex` and retry failed jobs; optional notification/event endpoint.
- **Backend work:** Reset status and requeue background indexing; track job attempts/timestamps.
- **Frontend payoff:** "Retry" button on failed docs, toast updates, and a more reliable/trustworthy UX.

## 12. User/Auth Foundation (Multi-user Ready)
- **Feature:** Real user accounts (JWT/session), per-user documents/conversations.
- **Backend work:** User model, auth routes, ownership checks on all document/chat endpoints.
- **Frontend payoff:** Profile avatar/menu, personal workspaces, secure sharing potential, and a product-ready feel.

## Suggested Priority (High Impact, Low Effort First)
1. **Stats overview API** (quick win for Dashboard)
2. **Processing stage/progress + error message** (big UX upgrade)
3. **Conversation history APIs** (makes chat feel complete)
4. **Document summary/key points** (makes detail page impressive)
5. **Streaming RAG responses** (premium chat feel)
