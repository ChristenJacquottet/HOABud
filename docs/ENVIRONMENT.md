# Environment Setup

Copy `.env.example` to `.env.local` for local development.

## Required For Core App

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `OPENAI_API_KEY`

The service role key is server-only. Never prefix it with `NEXT_PUBLIC_`.

## Supabase

Project ref: `pmqnnqlycruzjefhamav`

Create the schema locally or in Supabase with:

```bash
npx supabase db push
```

If using a remote project, authenticate the Supabase CLI first and link the project:

```bash
npx supabase login
npx supabase link --project-ref pmqnnqlycruzjefhamav
npx supabase db push
```

For unattended CLI use, set `SUPABASE_ACCESS_TOKEN` before running `supabase link`
or `supabase db push`. The Codex Supabase MCP login does not automatically
authenticate the standalone Supabase CLI.

The migration creates the private `hoa-documents` storage bucket and pgvector-backed tables.
It also creates profile, membership, and invitation tables for owner/admin/member
workspace access.

## LlamaIndex Worker

The upload route delegates document parsing, chunking, embedding, and chunk
insertion to `workers/ingest_document.py`.

The dashboard reads `document_ingestion_jobs` so managers can see pending,
running, succeeded, and failed indexing jobs. Failed jobs can be retried by
owners and admins; retry creates a fresh pending job and moves the document back
to `processing`.

Install worker dependencies into an isolated virtualenv:

```bash
python3 -m venv .venv
.venv/bin/pip install -r workers/requirements.txt
```

The worker needs these server-only values:

- `SUPABASE_DATABASE_URL`, `DIRECT_URL`, or `DATABASE_URL`
- `NEXT_PUBLIC_SUPABASE_URL` or `SUPABASE_URL`, required by the standalone queue worker for Storage downloads
- `SUPABASE_SERVICE_ROLE_KEY`, required by the standalone queue worker for private Storage downloads
- `OPENAI_API_KEY`
- `OPENAI_EMBEDDING_MODEL`

Optional tuning:

- `HOABUD_INGESTION_MODE`, `sync` for local development and `async` for production uploads
- `HOABUD_JOB_SECRET` or `CRON_SECRET`, required for `/api/jobs/ingest`
- `HOABUD_PYTHON_PATH`, default `python3`
- `HOABUD_CHUNK_SIZE`, default `1400`
- `HOABUD_CHUNK_OVERLAP`, default `220`

Production async ingestion:

1. Set `HOABUD_INGESTION_MODE=async`.
2. Set `HOABUD_JOB_SECRET` or `CRON_SECRET` to a long random value.
3. Deploy a Python worker container or background service with the worker dependencies installed.
4. Run one queued job per invocation:

```bash
.venv/bin/python workers/run_queue.py --limit 1
```

For a persistent worker process, use:

```bash
.venv/bin/python workers/run_queue.py --loop --limit 1000000
```

If the web deployment environment also includes the Python worker dependencies,
you may instead configure a scheduler to call `GET /api/jobs/ingest` with:

```text
Authorization: Bearer <secret>
```

The included `vercel.json` configures Vercel Cron for `/api/jobs/ingest` every five minutes. Vercel Cron sends HTTP `GET` requests to the configured path and uses UTC cron syntax. Frequent schedules require a Vercel plan that supports the chosen interval. Use this cron route only when the deployment image can run `workers/ingest_document.py`; otherwise run `workers/run_queue.py` on a Python-capable worker host.

The initial pgvector migration is sized for `text-embedding-3-small` at 1536
dimensions. If the embedding model changes to a different dimension, update the
`document_chunks.embedding` column and `match_document_chunks` RPC signature in a
new migration.

## OpenAI

The app uses:

- `OPENAI_EMBEDDING_MODEL`, default `text-embedding-3-small`
- `OPENAI_CHAT_MODEL`, default `gpt-4.1-mini`

Both are called only from server routes.

## Stripe

Billing is org-scoped. Owners and admins can start Checkout for the active
workspace. Existing Stripe customers can open the Stripe-hosted billing portal.
Webhooks update the `billing_customers` row with customer, subscription, price,
status, and current period end values.

- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `STRIPE_PRICE_ID_STARTER`
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`

Webhook endpoint:

```text
/api/stripe/webhook
```

Recommended webhook events:

- `checkout.session.completed`
- `customer.subscription.created`
- `customer.subscription.updated`
- `customer.subscription.deleted`

For local webhook testing with Stripe CLI:

```bash
stripe listen --events checkout.session.completed,customer.subscription.created,customer.subscription.updated,customer.subscription.deleted --forward-to localhost:3000/api/stripe/webhook
```

Use the printed `whsec_...` value as `STRIPE_WEBHOOK_SECRET`.

## Twilio

Twilio is intentionally not wired into the first document-search slice. Reserve these for the SMS/voice phase:

- `TWILIO_ACCOUNT_SID`
- `TWILIO_API_KEY_SID`
- `TWILIO_API_KEY_SECRET`
- `TWILIO_AUTH_TOKEN`
- `TWILIO_MESSAGING_SERVICE_SID`

## Vercel

Set the same environment variables in Vercel for Preview and Production. Use Node.js 22 or newer for Supabase library compatibility.

For production document ingestion with the web app on Vercel, set:

- `HOABUD_INGESTION_MODE=async`
- `CRON_SECRET` or `HOABUD_JOB_SECRET`

Then run `workers/run_queue.py` from a Python-capable worker host, or set
`HOABUD_PYTHON_PATH=python3` only if the Vercel deployment image includes the
Python dependencies from `workers/requirements.txt`.
