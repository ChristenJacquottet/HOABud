# Environment Setup

## Local development (no hosted Supabase needed)

Requires Docker (OrbStack or Docker Desktop) and Node 22+.

```bash
npm install
npm run db:start          # starts local Supabase and applies supabase/migrations
npx supabase status -o env  # prints API_URL, PUBLISHABLE_KEY, SECRET_KEY
cp .env.example .env.local  # fill in the values below
npm run dev
```

`.env.local` for the local stack:

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | `API_URL` (usually `http://127.0.0.1:54321`) |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `PUBLISHABLE_KEY` |
| `SUPABASE_SERVICE_ROLE_KEY` | `SECRET_KEY` |
| `OPENAI_API_KEY` | your key |

Local auth has email confirmation off, so sign-up logs you straight in. Local Studio is at http://127.0.0.1:54323 and the email inbox (Mailpit) at http://127.0.0.1:54324.

Useful scripts:

- `npm run check`: typecheck, lint, and unit tests
- `npm run test:db`: queue and RLS integration tests against the local stack (only runs against a localhost Supabase URL)
- `npm run db:reset`: re-apply all migrations from scratch
- `npm run db:types`: regenerate `lib/supabase/database.types.ts` after schema changes
- `node scripts/make-sample-pdf.mjs ./sample.pdf`: create a small born-digital HOA rules PDF for testing

## Hosted Supabase

```bash
npx supabase login
npx supabase link --project-ref <project-ref>
npx supabase db push
```

The migrations create the private `hoa-documents` bucket (20 MB, PDF only), pgvector tables, RLS policies, and the queue RPCs. After pushing, run the database advisors from the Supabase dashboard.

## Variables

Required:

- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`: server only; never prefix it with `NEXT_PUBLIC_`
- `OPENAI_API_KEY`

Models:

- `OPENAI_CHAT_MODEL` (default `gpt-4.1-mini`)
- `OPENAI_EMBEDDING_MODEL` (default `text-embedding-3-small`; the schema stores 1536-dim vectors, so a different dimension needs a migration)

OCR for scanned PDFs:

- `HOABUD_OCR_PROVIDER`: `auto` (default: Mistral if `MISTRAL_API_KEY` is set, otherwise OpenAI), `mistral`, `openai`, or `none`
- `MISTRAL_API_KEY`, `MISTRAL_OCR_MODEL` (default `mistral-ocr-latest`)
- `OPENAI_OCR_MODEL` (default `gpt-4.1-mini`)

Background sweeper:

- `CRON_SECRET`: Vercel Cron sends `Authorization: Bearer $CRON_SECRET` to `/api/jobs/ingest`
- `HOABUD_JOB_SECRET`: alternative secret for another scheduler
- `HOABUD_CHUNK_SIZE` (1400), `HOABUD_CHUNK_OVERLAP` (220)

Plans and trial:

- Plans, prices and limits are defined in `lib/billing/plans.ts`: Board ($49/mo, 1 community, 5 seats, 25 PDFs, 250 questions/mo), Portfolio ($149/mo, 15 / 5 / 250 / 2,000), Firm ($399/mo, 50 / 15 / 800 / 6,000) and Scale (from $699/mo, invoiced manually). Annual prices are 10× monthly.
- `HOABUD_TRIAL_DAYS` (14): every workspace gets a no-card trial from its creation date with 5 communities, 5 seats, 50 PDFs and 150 questions in total. When it ends without an active subscription the workspace is read-only (no new questions, uploads, communities or invites).
- Scale customers: set `billing_customers.status = 'active'` and `plan = 'scale'` for the workspace (no Stripe checkout).

Stripe:

- Set `STRIPE_SECRET_KEY` to the secret key for the intended Stripe account and mode, and the six recurring price ids for that mode: `STRIPE_PRICE_BOARD_MONTHLY`, `STRIPE_PRICE_BOARD_ANNUAL`, `STRIPE_PRICE_PORTFOLIO_MONTHLY`, `STRIPE_PRICE_PORTFOLIO_ANNUAL`, `STRIPE_PRICE_FIRM_MONTHLY`, `STRIPE_PRICE_FIRM_ANNUAL`. A plan/interval without a price shows "Available soon". The webhook maps the billed price back to a plan and stores it on `billing_customers.plan`. Keep sandbox and live values separate.
- Register the public `/api/stripe/webhook` endpoint for `checkout.session.completed` and `customer.subscription.created`/`updated`/`deleted`; set `STRIPE_WEBHOOK_SECRET` to that endpoint's signing secret. Configure the account's default Customer Billing Portal as well: the app creates portal sessions without specifying a configuration.
- For local testing, run `stripe listen --forward-to localhost:3200/api/stripe/webhook` and use the CLI's signing secret locally. It differs from the hosted endpoint's signing secret.
- Store secrets only in `.env.local` or the appropriate host environment. Use matching sandbox keys, price, and webhook secret together; use separate live-mode values when ready for production.

`NEXT_PUBLIC_APP_URL` is the public app origin, without a trailing slash. It is used for Stripe redirects, invitation links, and auth callbacks. For Resend, set server-only `RESEND_API_KEY` and `EMAIL_FROM` on a verified sending domain; see [EMAIL.md](EMAIL.md) for DNS, Supabase Auth SMTP, and templates.

Sentry (optional):

- `NEXT_PUBLIC_SENTRY_DSN`: the project's public DSN. Set it at build time for each environment; leaving it blank disables delivery.
- `SENTRY_ORG`, `SENTRY_PROJECT`, `SENTRY_AUTH_TOKEN`: optional build-time settings for source map uploads. Keep the auth token secret and server-side. Without it, source maps are not uploaded.
- The SDK captures errors and samples 10% of traces. Structured Sentry logs can be sent explicitly with `Sentry.logger`; existing console output is not automatically forwarded. Session Replay is not enabled. Automatic collection of request bodies, headers, cookies, query values, AI inputs and outputs, database data, and user identity is disabled; review any explicitly logged data before sending it.

React Bits Pro (landing page blocks):

- `REACTBITS_LICENSE_KEY`: read by the shadcn CLI for the `@reactbits-pro` / `@reactbits-starter` registries in `components.json`. CLI-only, so never prefix it with `NEXT_PUBLIC_` and don't add it to Vercel. Install a block with `npx shadcn@latest add @reactbits-pro/<block>`.

## Vercel

1. Set the variables above for Preview and Production. Today only `OPENAI_API_KEY` is set on the `hoa-bud` project.
2. Set `CRON_SECRET`. `vercel.json` schedules the sweeper daily, which the Hobby plan allows; on Pro, use `*/5 * * * *` for faster retries.
3. Function limits: upload completion and the sweeper use `maxDuration = 300`. With the OpenAI OCR fallback, a 100+ page scanned document can approach that limit. Use Mistral OCR for large scanned documents.
4. The `hoa-bud` project deploys `main` automatically, so merging this branch deploys to production. Configure the environment first.
