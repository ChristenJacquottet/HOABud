# HOA Bud Architecture

HOA Bud lets community association managers upload governing documents (CC&Rs, bylaws, rules, amendments) per property and ask questions that are answered only from those documents, with links to the cited pages.

## Stack

| Concern | Choice |
| --- | --- |
| Web app and API | Next.js 16 App Router on Vercel (Node runtime) |
| Auth, Postgres, Storage | Supabase (`@supabase/ssr`, RLS on every table) |
| Vector search | pgvector HNSW index, `match_document_chunks` RPC |
| LLM and embeddings | Vercel AI SDK v7 + `@ai-sdk/openai` (`streamText`, tool calls); OpenAI embeddings |
| Chat UI | assistant-ui (`@assistant-ui/react` + `@assistant-ui/ai-sdk`), shadcn/Tailwind v4 components |
| PDF text | `unpdf` text layer per page |
| OCR | Mistral OCR (recommended) or an OpenAI-vision fallback, only for pages without a text layer |
| Billing | Stripe Checkout, Customer Portal, webhooks |

Everything runs on Vercel functions; there is no separate worker host.

## Request flows

### Upload and indexing

```mermaid
sequenceDiagram
  participant B as Browser
  participant API as Next.js API
  participant S as Supabase Storage
  participant DB as Postgres
  B->>API: POST /api/documents (propertyId, name, size)
  API->>DB: check owner/admin role + plan limit, insert document (uploading)
  API-->>B: signed upload URL
  B->>S: upload PDF directly (no 4.5 MB function body limit)
  B->>API: POST /api/documents/:id/complete
  API->>DB: document -> processing, enqueue job
  API-->>B: 202 Accepted
  Note over API: after(): claim job, download PDF, text layer + OCR,<br/>chunk by page, embed, insert chunks, mark ready
```

- `lib/ingestion/pdf.ts` reads each page's text layer. Pages with almost no text are treated as scanned and sent to OCR (`lib/ingestion/ocr.ts`).
- `lib/ingestion/chunking.ts` chunks across pages, prefers to end chunks at page breaks, and records `page_start`/`page_end` for citations.
- `lib/ingestion/jobs.ts` runs a job: claim → parse → embed → replace chunks → `complete_document_ingestion_job`, or `fail_document_ingestion_job` on error.

### Job queue

`document_ingestion_jobs` is a small Postgres queue (migration `20261119000000_ingestion_queue_v2.sql`):

- `claim_document_ingestion_job(worker_id, target_job_id?, lock_timeout_seconds)` uses `FOR UPDATE SKIP LOCKED`. It claims due `pending` jobs, or `running` jobs whose lock is older than the timeout (the function that held it crashed or timed out).
- `fail_document_ingestion_job` retries with exponential backoff (30s, 60s, ...) up to `max_attempts`, then marks the job `failed` and the document `error`. Permanent errors (missing file, no readable text) skip retries.
- `complete_document_ingestion_job` marks the job succeeded and the document `ready` in one transaction.
- All three are executable by `service_role` only.

Uploads start processing immediately in `after()`. `/api/jobs/ingest` (Vercel Cron, bearer `CRON_SECRET`) sweeps retries and stale jobs. The included cron runs daily so it works on the Hobby plan; on Pro, change it to every few minutes.

### Chat

```mermaid
sequenceDiagram
  participant UI as assistant-ui Thread
  participant API as /api/chat
  participant DB as Postgres
  participant LLM as OpenAI
  UI->>API: {propertyId, conversationId, message}
  API->>DB: authorize, check monthly question limit, load last 12 messages, save user message
  API->>LLM: streamText (forced first step: searchDocuments tool)
  LLM->>API: tool call (standalone query)
  API->>DB: embed query, match_document_chunks (user-scoped client, RLS)
  API-->>UI: source parts [S1..Sn] (links to /api/documents/:id/view#page=N)
  LLM-->>UI: streamed answer citing [S1]
  API->>DB: save assistant message (text, citations, UI parts)
```

- The client sends only the newest message (`prepareSendMessagesRequest`); the server owns history, so a browser cannot inject fake prior turns.
- Retrieval is a tool. The first step is forced to call it, so every answer is grounded, and follow-ups ("what about fines?") get a rewritten standalone query.
- `consumeSseStream` keeps the answer streaming server-side and saves it even if the browser disconnects.
- Citations are AI SDK `source-url` parts rendered by `components/chat/citation-source.tsx`. The view route checks membership and redirects to a short-lived signed URL; the `#page=N` fragment opens the PDF at the cited page.

## Authorization model

- Browser and user-scoped server clients use the publishable key, so RLS applies.
- The service-role client (`createSupabaseAdminClient`) is used only after an explicit check in `lib/auth/access.ts` (`getPropertyAccess`, `getOrgRole`, `isManagerRole`) or for trusted background work.
- Roles: `owner` (everything, changes roles), `admin` (properties, documents, invitations, billing, remove members), `member` (read documents, chat).
- Conversations are listed per user; RLS lets members read org conversations, but only the owner of a conversation can append to or rename it.

## Plan limits

`lib/billing/entitlements.ts` derives the plan from `billing_customers.status` (`active`/`trialing` = paid) and enforces document and monthly-question limits (env-configurable) in the upload and chat routes.

## Framework decisions

- **AI SDK v7 over LangChain/LangGraph or Pi.** The chat path is one tool loop, which `streamText` handles directly, and assistant-ui's primary integration is the AI SDK. For later multi-step workflows (violation letters, maintenance escalation, human approval), AI SDK v7 provides `ToolLoopAgent`, tool approval policies, and durable `WorkflowAgent`. LangGraph.js is the fallback if a workflow outgrows that. Pi (`@earendil-works/pi-agent-core`) is a capable agent loop, but its assistant-ui adapter targets a long-running coding-agent process, which does not fit Vercel functions.
- **TypeScript ingestion over the previous Python LlamaIndex worker.** The worker only parsed, chunked, and embedded, and it required a second runtime and host. The pipeline is now about 300 lines of TypeScript that runs in the same deployment.
- **OCR only where needed.** Born-digital pages use the free text layer; only image-only pages cost OCR. Mistral is recommended (page-indexed, roughly $2–4 per 1,000 pages). The OpenAI fallback works with the existing key but is slower: about 35 seconds for 20 pages locally, so very large scanned documents can approach the 300-second function limit.
