# HOA Bud Architecture

HOA Bud is being rebuilt as a Next.js SaaS app backed by Supabase. The first production wedge is document search for HOA managers: authenticate, create an organization, create properties, upload governing PDFs, index them into pgvector, and chat with cited answers.

## Current Slice

- **Frontend:** Next.js App Router with TypeScript.
- **Auth:** Supabase Auth through `@supabase/ssr` and the Next.js `proxy.ts` session refresh pattern.
- **Tenancy:** Organizations, profiles, memberships, invitations, properties, and role checks in Postgres.
- **Storage:** Private Supabase Storage bucket `hoa-documents`.
- **Indexing:** The upload route stores the PDF, creates a `document_ingestion_jobs` row, and either runs the Python LlamaIndex worker immediately in local `sync` mode or returns quickly in production `async` mode. Queued work can be processed by the protected Next.js job endpoint in environments that include Python dependencies, or by the standalone Python queue worker in `workers/run_queue.py`.
- **Index recovery:** The dashboard shows latest ingestion job status, attempts, and error text per document. Owners and admins can queue a retry for failed documents.
- **Retrieval:** Chat embeds the user question, calls the `match_document_chunks` RPC, streams the OpenAI answer, and stores the conversation and assistant citations.
- **Conversation history:** The dashboard lists recent property conversations and reloads stored user/assistant messages when a conversation is selected.
- **Billing:** Stripe checkout is scoped to the active organization, Stripe Customers are mapped to `billing_customers`, the billing portal is available for existing customers, and webhooks reconcile subscription status, price, and period-end metadata.

## Framework Decision

Use LlamaIndex for document-heavy ingestion, parsing, chunking, metadata, and retrieval plumbing. It fits the first wedge because HOA Bud starts as a property document-search product, and the quality of page-aware document processing matters more than multi-step tool orchestration.

Keep the chat request path intentionally small: one embedding call, one Supabase RPC, and one streaming chat completion. This keeps latency predictable and avoids routing every question through a general agent framework.

Reserve LangChain/LangGraph for later workflows that actually need stateful multi-step agents, such as violation letter drafting, maintenance escalation, board packet preparation, resident message triage, and human-in-the-loop approvals.

## Target Production Shape

The worker uses LlamaIndex Python because the TypeScript `llamaindex` package currently pulls native `tree-sitter` bindings that failed to compile in this local Node 24 environment. The worker owns:

- PDF parsing and OCR fallback.
- Page-aware document nodes.
- Semantic chunking with metadata.
- Batched embeddings.
- Inserts into Supabase Postgres + pgvector.
- Status transitions for `documents.status`.

For production, set `HOABUD_INGESTION_MODE=async`. The preferred deployment is a separate Python worker process running `workers/run_queue.py`, because managed Next.js hosts do not always install Python LlamaIndex dependencies into the Node function runtime. If the web deployment image does include those dependencies, `/api/jobs/ingest` can also claim jobs and run the worker; that route requires `Authorization: Bearer <HOABUD_JOB_SECRET>` or `Authorization: Bearer <CRON_SECRET>`.

The hot chat path should stay simple and fast: direct OpenAI embeddings, direct Supabase RPC retrieval, and streaming model output. LangChain or LangGraph should be introduced later only for multi-step operational workflows such as violation letters, resident routing, maintenance escalation, or board-prep agents.

## Data Model

The initial migration creates:

- `organizations`
- `profiles`
- `memberships`
- `membership_invitations`
- `properties`
- `documents`
- `document_ingestion_jobs`
- `document_chunks`
- `conversations`
- `messages`
- `faqs`
- `billing_customers`
- `billing_events`

Every public table has RLS enabled. Browser clients use the Supabase publishable key only. Server routes use the service role key only after authenticating the user and verifying property membership through the user-scoped Supabase client.

Owners and admins can prepare workspace invitations. Invited users accept from the dashboard only when the pending invitation email matches their authenticated Supabase user email. Owners can update non-owner member roles.

## Verification Gates

Run these before deployment:

```bash
npm run typecheck
npm run test
npm run build
```

Then apply the Supabase migration in a staging project and verify:

- A signed-in user can create an organization.
- The owner can invite another user as `admin` or `member`.
- The invited user can accept only an invitation addressed to their authenticated email.
- The organization owner can create a property.
- The owner can upload a PDF.
- In async mode, upload returns a queued document without waiting for embeddings.
- A protected ingestion job run moves the document to `ready` with nonzero chunks.
- Failed indexing shows an actionable error and can be retried by an owner or admin.
- A chat answer streams and stores citations.
- Owners/admins can start Stripe Checkout for their organization.
- Stripe webhooks update `billing_customers` after checkout and subscription changes.
- Another user outside the organization cannot read the property, documents, chunks, conversations, or storage objects.
