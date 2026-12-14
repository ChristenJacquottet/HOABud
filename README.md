<p align="center"><img src="public/assets/hoa-bud-logo.png" width="200px" alt="HOA Bud Logo" /></p>

HOA Bud helps community association managers answer questions from their governing documents. Upload a property's CC&Rs, bylaws, rules, and amendments (scanned PDFs included); then ask questions and get answers grounded only in those documents, with links to the cited pages.

## Features

- Workspaces with owner/admin/member roles, invitations, and member management
- Multiple properties per workspace, each with its own documents and conversations
- Direct-to-storage PDF uploads (up to 20 MB) with background indexing, retries, and status
- Text-layer extraction plus OCR for scanned pages (Mistral, or an OpenAI-vision fallback)
- Page-aware chunking and pgvector search, isolated per tenant with RLS
- assistant-ui chat on the Vercel AI SDK: grounded tool-based retrieval, follow-up questions, saved history, citations that open the PDF at the cited page
- Plan limits (documents, monthly questions) and Stripe billing

## Tech stack

Next.js 16 (App Router) · React Bits Pro blocks for the landing page · Supabase (Auth, Postgres + pgvector, Storage) · Vercel AI SDK v7 + OpenAI · assistant-ui + shadcn/Tailwind v4 · unpdf + Mistral OCR · Stripe. Everything deploys to Vercel; there is no separate worker.

## Getting started

Requires Node 22+ and Docker (for local Supabase).

```bash
npm install
npm run db:start                # local Supabase + migrations
npx supabase status -o env      # copy URL / keys into .env.local
cp .env.example .env.local      # add OPENAI_API_KEY
npm run dev
```

Then sign up at http://localhost:3200/signup, create a workspace and community, and upload a PDF. `node scripts/make-sample-pdf.mjs ./sample.pdf` generates a small test document.

Checks:

```bash
npm run check     # typecheck + lint + unit tests
npm run test:db   # queue and RLS integration tests against local Supabase
npm run build
```

See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for how ingestion, the job queue, chat, and authorization work, and [`docs/ENVIRONMENT.md`](docs/ENVIRONMENT.md) for configuration and Vercel deployment.

## Roadmap

See [`Roadmap.md`](Roadmap.md).

## License

[GNU Affero General Public License v3.0 (AGPL)](./LICENSE)
