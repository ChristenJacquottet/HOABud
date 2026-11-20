# Roadmap

## Done (verified locally against Supabase in Docker)

- Next.js App Router app with Supabase auth, workspaces, roles, invitations, and member management
- Migrations that apply cleanly, with RLS on every table; integration tests for tenant isolation
- Direct-to-storage uploads, TypeScript ingestion (text layer + OCR), page-aware chunks
- Postgres job queue with retries and backoff, recovery from crashed workers, and expiry; integration-tested
- assistant-ui chat on AI SDK v7 with tool-based retrieval, saved history, and page citations
- Plan limits for documents and monthly questions; Stripe checkout, portal, and webhook code
- Tested end to end in a browser: sign up, upload, index (including 19 scanned Arbor Creek pages via OCR), cited answers, follow-up questions

## Next: get it live

1. Create a hosted Supabase project, `supabase link`, `supabase db push`, and run the advisors. Turn on **email confirmation**: invitations are matched by email.
2. Configure Vercel env vars (see `docs/ENVIRONMENT.md`), set `CRON_SECRET`, and merge to `main` (which auto-deploys).
3. Add `MISTRAL_API_KEY` for production OCR.
4. Set up Stripe: product, price, portal settings, and the production webhook. Decide on pricing per property or per workspace.
5. Retries: the Hobby cron is daily. Move to Pro (cron every 5 minutes), or trigger `/api/jobs/ingest` from Supabase `pg_cron` + `pg_net`.

## Product gaps before charging

- Invitation emails (today an invitee only sees the invite after signing in with that address)
- Better citations: highlight the cited passage, and show only sources the answer actually cites
- Document types and effective dates (amendment X supersedes CC&R section Y)
- Observability: Sentry for errors, plus token and OCR cost tracking per workspace
- Evaluation set: 30–50 real manager questions with expected answers and pages, run on every prompt or model change
- Organization switcher for users in more than one workspace

## Later workflows (AI SDK `ToolLoopAgent` / `WorkflowAgent`, human approval)

- Violation letter drafting with cited rules and board approval
- Resident question triage by SMS or email (Twilio)
- Board packet and meeting-minutes preparation
- Maintenance request escalation
