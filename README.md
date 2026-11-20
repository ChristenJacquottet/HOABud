<p align="center"><img src="public/assets/hoa-bud-logo.png" width="200px" alt="HOA Bud Logo" /></p>


HOA Bud is a platform for HOA property managers to create AI-backed document search and assistant workflows tailored to their properties.

## Overview

HOA Bud allows property managers to manage multiple HOA properties, upload governing documents for AI indexing, ask document-grounded questions with citations, and preserve conversation history. The current rebuild focuses on the core SaaS wedge: secure bylaw/policy search for managers.

## Features

- Marketing landing page
- Supabase authentication
- Organization and property dashboard
- Owner/admin/member team roles with invitation acceptance
- Private PDF upload to Supabase Storage
- Database-backed background indexing jobs
- LlamaIndex PDF ingestion worker
- Standalone Python queue worker for production ingestion
- Document indexing status and retry controls
- Postgres + pgvector document chunks with RLS
- Streaming AI chat with citations
- Conversation and message persistence
- Org-scoped Stripe checkout, billing portal, and subscription webhook sync

## Tech Stack

- Front-end and API: Next.js App Router
- Database, auth, storage: Supabase
- Embeddings: OpenAI + pgvector
- Chat model: OpenAI
- Billing: Stripe
- Future SMS/voice: Twilio

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```
2. Install worker dependencies:
   ```bash
   python3 -m venv .venv
   .venv/bin/pip install -r workers/requirements.txt
   ```
3. Copy `.env.example` to `.env.local` and fill in the core Supabase/OpenAI values.
4. Apply Supabase migrations:
   ```bash
   npx supabase link --project-ref pmqnnqlycruzjefhamav
   npx supabase db push
   ```
5. Run local checks:
   ```bash
   npm run typecheck
   npm run test
   npm run build
   ```
6. Start development:
   ```bash
   npm run dev
   ```

For production async ingestion, deploy the web app with `HOABUD_INGESTION_MODE=async`
and run `workers/run_queue.py` from a Python-capable worker host.

See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) and [`docs/ENVIRONMENT.md`](docs/ENVIRONMENT.md) for implementation and deployment notes.

## Roadmap

See [`Roadmap.md`](Roadmap.md) for the detailed development plan.

## License

This project is licensed under the [GNU Affero General Public License v3.0 (AGPL)](./LICENSE)
