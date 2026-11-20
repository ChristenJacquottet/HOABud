# Roadmap

HOA Bud is now structured as a Next.js SaaS MVP backed by Supabase. The first production wedge is secure HOA document search: managers create a workspace, add properties, upload governing PDFs, and ask grounded questions with citations.

## Current Architecture

```mermaid
flowchart TB
  subgraph APP ["Next.js App Router"]
    Landing["Marketing landing page"]
    Auth["Supabase Auth pages and protected dashboard"]
    Dashboard["Organization, team, property, document, and chat UI"]
    ApiUpload["/api/documents/upload"]
    ApiJobs["/api/jobs/ingest"]
    ApiChat["/api/chat"]
    ApiBilling["Stripe checkout and webhook routes"]
  end

  subgraph WORKER ["Python LlamaIndex Worker"]
    Parser["PDFReader"]
    Chunker["SentenceSplitter"]
    Embeddings["OpenAIEmbedding"]
    QueueRunner["run_queue.py"]
  end

  subgraph SUPABASE ["Supabase"]
    SAuth["Auth"]
    DB["Postgres + pgvector + RLS"]
    Storage["Private Storage bucket"]
  end

  subgraph EXTERNAL ["External Services"]
    OpenAI["OpenAI"]
    Stripe["Stripe"]
    Twilio["Twilio future phase"]
  end

  Landing --> Auth
  Auth --> SAuth
  Dashboard --> DB
  Dashboard --> Storage
  ApiUpload --> Storage
  ApiUpload --> DB
  ApiJobs --> Storage
  ApiJobs --> WORKER
  QueueRunner --> Storage
  WORKER --> OpenAI
  WORKER --> DB
  ApiChat --> OpenAI
  ApiChat --> DB
  ApiBilling --> Stripe
  ApiBilling --> DB
```

## Completed MVP Slices

- Next.js App Router and TypeScript foundation.
- Supabase SSR auth and protected dashboard routing.
- Organization, property, membership, invitation, and role schema.
- Owner/admin/member role checks for property creation and team invitations.
- Private Supabase Storage bucket for PDFs.
- Postgres `pgvector` document chunk schema and retrieval RPC.
- Database-backed ingestion job queue with a protected worker endpoint.
- LlamaIndex Python ingestion worker for PDF parsing, chunking, embeddings, and chunk persistence.
- Standalone Python queue worker for production ingestion outside the Next.js runtime.
- Streaming document-grounded chat with citations.
- Conversation and message persistence.
- Document indexing status display with failed-job retry.
- Org-scoped Stripe checkout, billing portal entry point, webhook event persistence, and subscription status sync.
- Environment and architecture documentation.

## Remaining Production Work

1. Apply migrations to the remote Supabase project and run Supabase database advisors.
2. Verify a live auth flow with two users:
   - owner creates organization
   - owner invites member
   - invited user accepts
   - member can read documents and chat
   - member cannot invite users or create properties
3. Verify live PDF ingestion with real Supabase Storage, Postgres, and OpenAI credentials.
4. Verify production async ingestion with the standalone worker host, or with the protected Vercel Cron route only if the deployment image includes Python worker dependencies.
5. Configure Stripe products, prices, customer portal settings, and production webhook endpoint.
6. Add observability for API failures, ingestion failures, token usage, latency, and Stripe webhooks.
7. Add Twilio SMS/voice only after the document-search wedge is stable.

## Verification Gates

Run locally before deployment:

```bash
npm run typecheck
npm run test
npm run build
npm audit --json
.venv/bin/pip check
python3 -m py_compile workers/ingest_document.py workers/run_queue.py
```

Run against staging before production:

```bash
npx supabase db push
npx supabase db advisors
```

Then complete the live workflow checks listed above.
