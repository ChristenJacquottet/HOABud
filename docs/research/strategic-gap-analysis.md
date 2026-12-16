# HOA Bud — Pre-Launch Strategic Gap Analysis & Go-Live Gate

**Prepared for:** Founder, HOA Bud  
**Audit Date:** December 15, 2026  
**Codebase Audited:** `ChristenJacquottet/bold-buddy-app` (`HEAD` at `6871479`)  
**Target Stack:** Next.js 16 on Vercel + Hosted Supabase + Mistral/OpenAI + Stripe + Resend + Sentry

---

## Executive Verdict

Since the earlier `feat/v2-rebuild` reviews (`docs/research/ux-review-codex.md`, `docs/research/ux-review-fable.md`, `docs/research/gtm-strategy.md`), the product has made major leaps: the Bold Buddy UI redesign is live, landing CTAs now route to `/signup`, `lib/billing/plans.ts` implements real pricing (`$49 / $149 / $399 / $699+`), `app/privacy/page.tsx` and `app/terms/page.tsx` exist, and `components/documents/pdf-viewer.tsx` + `lib/ingestion/chunking.ts` now deliver page-locked citations with passage highlighting.

**However, HOA Bud is NOT ready to accept real customer credit cards.** Today, production environment secrets are mostly unconfigured (`docs/ENVIRONMENT.md`), `vercel.json` runs the retry/recovery sweeper only once a day, large scanned PDFs can hit Vercel's 300-second timeout or burn uncapped OCR spend during a no-card trial, the Terms and Privacy pages contain literal `[Company legal name]` placeholders, first-time users hit an empty library without a sample community, and there is zero AI cost telemetry or RAG accuracy evaluation harness.

With parallel engineers actively building **(1) OAuth + Email Magic Link**, **(2) Draft a reply / Save for the board / Still to check**, and **(3) Document type & effective-date hierarchy + real-data operational notices**, this report audits **everything else still missing** before charging real HOA boards and property management companies.

---

## 1. Top 8 Gaps Still Missing (Ranked by Launch / Revenue / Retention Risk)

### Rank 1 — Production Environment, Hosted Auth/Email Confirmation, Legal Placeholders & Live Stripe Readiness *(Critical Launch Blocker)*
**Why it blocks revenue:** You cannot safely process a signup, team invite, password reset, or subscription payment in production today.

- **Unconfigured Production Secrets (`docs/ENVIRONMENT.md`, `.env.example`):** `docs/ENVIRONMENT.md` explicitly states *"Today only `OPENAI_API_KEY` is set on the `hoa-bud` project."* Hosted Supabase (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`), `MISTRAL_API_KEY`, `CRON_SECRET`, `RESEND_API_KEY`, `EMAIL_FROM`, `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_SENTRY_DSN`, and all 8 Stripe live variables are absent or local-only.
- **Email Confirmation & Custom SMTP (`supabase/config.toml`, `docs/EMAIL.md`, `app/invite/actions.ts`, `app/welcome/page.tsx`):** Local `supabase/config.toml` sets `enable_confirmations = false`, whereas `app/invite/actions.ts` and `app/welcome/page.tsx` strictly require `user.email_confirmed_at` before an invited teammate can see or accept workspace invitations. Hosted Supabase must have **Confirm email ON**, **Resend Custom SMTP configured**, the four templates in `supabase/templates/` uploaded, and Auth email rate limits raised beyond Supabase's testing-only defaults.
- **Live Legal Template Placeholders (`app/privacy/page.tsx`, `app/terms/page.tsx`):** Both live public routes ship with `[Company legal name]`, `[Mailing address]`, `[State]`, and `[County, State]` bracketed placeholders in rendered HTML. Charging cards under unsigned template placeholders creates immediate legal and Stripe underwriting risk.
- **Stripe Webhook & Portal Fragility (`app/api/stripe/webhook/route.ts`, `app/api/billing/checkout/route.ts`, `components/settings/billing-settings.tsx`):**
  - `app/api/stripe/webhook/route.ts` handles `checkout.session.completed` and `customer.subscription.created/updated/deleted`, but ignores `invoice.payment_failed` / `invoice.paid` (no owner dunning notification when a card fails during `past_due`).
  - `syncSubscription()` does not guard against out-of-order Stripe event delivery using event timestamps, so an earlier webhook retry could overwrite newer status.
  - `app/api/billing/checkout/route.ts` returns `409` for `past_due` subscriptions, forcing users into `/api/billing/portal`; if the Stripe Customer Portal default configuration isn't manually enabled for plan switches, payment-method updates, and cancellations (`docs/ENVIRONMENT.md`), *"Switch in billing portal"* in `components/settings/billing-settings.tsx` fails.
  - `supabase/migrations/20260531004113_initial_hoa_bud_schema.sql` grants `insert, update, delete` on `billing_customers` and `billing_events` to `authenticated` (RLS blocks writes because there are no permissive write policies, and `billing_events` has RLS enabled with zero policies, which should be verified in Supabase Database Advisors alongside `supabase link` / `supabase db push`).

---

### Rank 2 — 100+ Page Scanned PDF Timeouts, 24-Hour Cron Gap & Uncapped OCR Cost/Latency *(Critical Launch Blocker)*
**Why it blocks reliability & margins:** HOA CC&Rs from the 1980s–1990s are frequently 80–200+ page image scans. A single large upload can silently stall for 24 hours, crash at 300 seconds, or exhaust trial margins.

- **Once-Daily Cron Recovery (`vercel.json`, `supabase/migrations/20261119000000_ingestion_queue_v2.sql`):** `vercel.json` schedules `/api/jobs/ingest` at `"0 6 * * *"` (once every 24 hours). If `after()` in `app/api/documents/[id]/complete/route.ts` crashes or hits Vercel's `maxDuration = 300`, exponential backoff (`30s`, `60s`) means nothing—the job sits stuck in `processing` until 06:00 UTC the next day (and `claim_document_ingestion_job` sets `lock_timeout_seconds = 900`, preventing reclamation for 15 minutes even on manual retry).
- **Single-Shot Mistral Request & Catastrophic OpenAI Fallback (`lib/ingestion/ocr.ts`, `docs/ARCHITECTURE.md`):**
  - `mistralOcr()` sends all `scannedPageNumbers` in a single `fetch` to `https://api.mistral.ai/v1/ocr` with a `240_000` ms timeout (`lib/ingestion/ocr.ts`). Large 150–250 page PDFs risk hitting Mistral's payload/request timeouts or Vercel's 300s ceiling when combined with PDF download, `unpdf`, embedding batches (`lib/ai/embeddings.ts`), and DB inserts. Chunking OCR into page batches (or moving multi-page jobs to resumable page-batch steps) is missing.
  - Worse, if Mistral returns `401/402/403` (expired key or spent credits), `HOABUD_OCR_PROVIDER=auto` silently falls back to `openAiOcr()` (`lib/ingestion/ocr.ts`), which `docs/ARCHITECTURE.md` benchmarks at ~35s per 20 pages. Any 175+ page scanned PDF on OpenAI fallback will deterministically time out at `maxDuration = 300` on every attempt until marked permanently failed.
- **No OCR Page Cap or Per-PDF Page Cap (`lib/billing/plans.ts`, `lib/documents/storage.ts`, `app/api/documents/route.ts`):** Uploads are capped at 20 MB and workspace document count (`50` on trial, `250` on Portfolio), with **zero cap on total pages or OCR pages**. A zero-card trial user can upload 50 scanned 200-page PDFs (10,000 OCR pages), creating uncapped Mistral/OpenAI bills before paying $1.
- **Client-Side Browser OCR Dependency for Scan Highlighting (`components/documents/pdf-viewer.tsx`, `lib/ingestion/pdf.ts`):** `lib/ingestion/pdf.ts` saves bounding-box `document_pages` layouts **only** for born-digital `text_layer` pages. When a user opens a citation on a **scanned** page for the first time, `components/documents/pdf-viewer.tsx` renders the page at `2x` canvas scale and boots `tesseract.js` in the browser. Because no `tesseract.js` worker/WASM/`eng.traineddata` files are self-hosted in `public/` (only `pdf.worker.min.mjs` and `pdfjs-wasm/` exist in `public/`), older CAMs on locked-down corporate networks or low-memory iPads face slow highlight delays, external CDN failures, or browser crashes.
- **Failed Chat Requests Burn Monthly Question Quota (`app/api/chat/route.ts`, `lib/billing/entitlements.ts`):** `app/api/chat/route.ts` inserts the `user` message into `messages` *before* calling `streamText()`, and `getEntitlements()` counts all `messages` with `role = 'user'`. If OpenAI fails or aborts before generating an answer, the customer still loses a question from their monthly allowance.

---

### Rank 3 — Cold First-Run Empty States, Zero Day-1 Sample Community, No Ungated `/demo` & Invite Friction *(Severe Conversion & Activation Leak)*
**Why it kills Day-1 retention:** Non-technical CAMs and older volunteer board members do not always have clean CC&R PDFs on the device they sign up with—and cold visitors won't endure 4 auth/setup gates just to test whether citations work.

- **No Ungated Live `/demo` Sandbox (`app/page.tsx`, `components/landing/bold-landing.tsx`):** The landing page's `#ask` block (`SAMPLE_QA` in `components/landing/bold-landing.tsx`) is a hardcoded 4-button static switcher, not a live AI query or real split-pane PDF viewer. Visitors cannot type a real question or click into an actual 1987 scanned PDF page with passage highlighting before creating an account.
- **Blank-Screen Onboarding Trap (`app/welcome/page.tsx`, `app/welcome/actions.ts`, `components/auth/welcome-forms.tsx`, `components/documents/empty-states.tsx`, `app/(app)/chat/no-community.tsx`):**
  - Step 0 (`WorkspaceForm`) asks *"Management company name"*, alienating self-managed HOA board buyers.
  - Step 1 (`CommunityForm`) redirects to `/documents` (`app/welcome/actions.ts`), landing the user on a completely empty dropzone (`Dropzone large`), or—if they click *"Skip for now"*—drops them onto `/dashboard` showing `<NoCommunity>` (*"Add your first community"*), a frustrating loop.
  - There is **no pre-seeded, read-only sample community** (e.g., *Magnolia Creek HOA* with a real scanned CC&R + superseding amendment) in a new workspace so a user can experience a cited answer and split-pane PDF click within 10 seconds of signing up.
- **Invite Email Delivery & Multi-Device Confirmation Pitfalls (`app/invite/[id]/page.tsx`, `app/invite/actions.ts`, `lib/email/templates/invitation.ts`, `docs/EMAIL.md`):**
  - If `RESEND_API_KEY` or `EMAIL_FROM` is unset or unverified, `app/(app)/settings/actions.ts` silently falls back to manual copy-link (`"email isn't set up yet"`).
  - `lib/email/templates/invitation.ts` still uses old blue/slate styling (`#f6f8fb`, `#1d79a7`) instead of the Bold Buddy visual identity.
  - In `app/invite/[id]/page.tsx`, if an older board member accepts an invite on a phone or signs up with their personal Gmail instead of the invited HOA address, they hit a masked email dead end (`Sent to t•••••@o•••••••.org`) with no clear recovery, and PKCE confirmation links opened in a second browser/mail app fail code exchange (`docs/EMAIL.md`), losing the `/invite/[id]` redirect path. *(Note for the parallel OAuth/Magic Link team: Apple Private Relay emails and unverified-email OAuth providers must not break `invitation.email === userEmail` matching!)*

---

### Rank 4 — Older-Audience Accessibility, Tablet/Mobile Readability & Board-Packet Print/PDF Export *(High Retention & Usability Gap)*
**Why it hurts adoption with 55–75+ board members & busy CAMs:** HOA boards and senior CAMs frequently review packets on iPads, print briefings for monthly board meetings, and rely on legible contrast and persistent large text.

- **Zero Print Styles or Board-Packet PDF Export (`app/globals.css`, `components/assistant-ui/elements/thread.aui.tsx`):** Searching the codebase finds zero `@media print` or `print:` rules and zero PDF/print export actions. `AssistantActionBar` offers only raw `Copy` and `Retry`. Printing a chat thread prints the navigation sidebar, composer box, dark borders, and raw layout without a formal header (community name, date, cited document versions, and legal disclaimer). *(While parallel engineers are adding "Draft a reply" and "Save for the board," neither replaces a clean one-click **Print / Save Board Briefing PDF** and Outlook-safe rich-text/plain-text copy that strips raw markdown/brackets.)*
- **Premature Breakpoint Destroys iPad Split-Screen (`components/chat/document-panel.tsx`, `components/app/app-sidebar.tsx`):** `useIsNarrowViewer()` in `components/chat/document-panel.tsx` collapses the split-pane PDF viewer into a full-screen modal below `1180px`, eliminating side-by-side verification on 1024px–1179px iPads and compact laptops. Above `1180px`, the expanded `16rem` sidebar leaves a cramped chat column unless the user notices the icon toggle.
- **Community Context Hidden on Mobile Saved Chats (`app/(app)/chat/[id]/page.tsx`, `components/app/page-header.tsx`):** `PageHeader` wraps `subtitle` in `hidden ... sm:inline`. On saved chats (`/chat/[id]`), `headerTitle` is the conversation title and `headerSubtitle` is `propertyName`—meaning on phones (`<640px`), **the community name disappears completely**, risking a CAM answering for the wrong HOA.
- **Ephemeral, Narrow "Larger Text" & Small UI Chrome (`components/chat/property-chat.tsx`, `components/assistant-ui/elements/markdown-text.tsx`, `components/app/app-sidebar.tsx`, `components/documents/pdf-viewer.tsx`):**
  - The `Aa Larger text` toggle (`components/chat/property-chat.tsx`) uses local `useState(false)` (lost on reload or navigation) and enlarges only `.aui-md-p`/`.aui-md-li` to `19px`—leaving blockquotes (`text-[15px]`), citations, sidebar items, Documents library, and Settings unchanged.
  - Key status pills and metadata (`PdfViewer` highlight badge `text-[11px]`, `UploadQueue` metadata `text-xs`, `AppSidebar` subtitles `text-xs`) sit at `11px–12px`, and `ChatHistory` rename/delete triggers use `showOnHover` (`components/app/app-sidebar.tsx`), which is invisible on touch tablets and difficult for older mouse users.

---

### Rank 5 — Evaluation Harness, Hybrid Retrieval & UPL / Privacy Guardrails *(Critical Competitive & Liability Moat)*
**Why it defends against ChatGPT/NotebookLM & HOA attorneys:** If HOA Bud cites the wrong page or misses a short amendment, a CAM loses trust on Day 1. If it sounds like an AI lawyer or leaks executive-session PII, HOA attorneys will ban it.

- **Zero RAG Evaluation Harness (`tests/`, `Roadmap.md`):** `tests/` contains only unit tests and one DB RLS/queue test. There is **no automated 30–50 question benchmark** testing real scanned CC&Rs, superseded amendments, exact page accuracy, and mandatory abstention on out-of-scope questions. Changing `OPENAI_CHAT_MODEL`, `HOABUD_CHUNK_SIZE`, or the parallel team's document-hierarchy prompts currently happens without regression scores.
- **Pure Vector Search Misses Exact Citations & Short Amendments (`lib/rag/retrieval.ts`, `app/api/chat/route.ts`, `supabase/migrations/20261119000000_ingestion_queue_v2.sql`):** `match_document_chunks` runs dense cosine similarity only (`MIN_SIMILARITY = 0.2`, `matchCount = 6` in `app/api/chat/route.ts`). There is **no lexical/BM25 hybrid search** (`tsvector`/FTS) for exact section references (`§7.3`, `Article IV`), dollar limits, or statutory terms (`HB 1203`), and a top-6 cutoff can easily miss a 1-page Amendment buried beneath a 120-page Declaration. *(Coordinate directly with the parallel engineers building document type & effective-date hierarchy.)*
- **Missing State-Law Override & Upload PII Guardrails (`lib/rag/prompt.ts`, `components/documents/upload-controls.tsx`):**
  - `lib/rag/prompt.ts` instructs Bud not to play lawyer and to flag document conflicts, **but never warns users that state/federal laws (e.g., FL HB 1203 pickup truck/flag protections, FHA assistance animals, OTARD satellite rules) can override older CC&Rs**.
  - `components/documents/upload-controls.tsx` has **no upload warning** against uploading attorney-client privileged memos, executive-session minutes, delinquency ledgers, or resident SSNs, nor any reminder that all workspace members can view uploaded files.
- **Workspace Chats Are Private Silos (`lib/app/context.ts`, `lib/app/chat.ts`):** Even though database RLS allows org members to read conversations (`20260531004113_initial_hoa_bud_schema.sql`), `lib/app/context.ts` filters `.eq("user_id", user.id)` and `lib/app/chat.ts` returns `null` if `conversation.user_id !== userId`. Teammates cannot view or pick up a colleague's community Q&A thread when someone is out of office. *(Verify how the parallel "Save for the board" feature complements or resolves shared visibility.)*

---

### Rank 6 — Per-Workspace AI/OCR Cost Observability, Rate Limiting & Funnel Analytics *(High Margin & Growth Risk)*
**Why you're flying blind post-launch:** Without per-workspace COGS telemetry and activation analytics, a single abusive trial workspace or broken onboarding step stays invisible until the OpenAI/Mistral/Stripe invoices arrive.

- **Zero AI/OCR Cost Tracking (`app/api/chat/route.ts`, `lib/ingestion/jobs.ts`, `lib/ai/embeddings.ts`, `Roadmap.md`):** Neither `streamText` token usage (`promptTokens`, `completionTokens`), `embedTexts` token usage, nor Mistral/OpenAI OCR page counts are logged to a `usage_events` ledger per `org_id`. You cannot measure contribution margin per workspace (target ≥70% per `docs/research/competitors-and-pricing.md`) or trigger runaway-spend alerts.
- **No API Rate Limiting (`app/api/chat/route.ts`, `app/api/documents/route.ts`, `app/api/billing/checkout/route.ts`, `proxy.ts`):** No per-user or per-IP burst rate limiting protects OpenAI chat/embedding endpoints or signed upload URL generation against script loops or compromised sessions.
- **Zero Product Funnel Telemetry (`package.json`, `app/layout.tsx`):** Sentry (`@sentry/nextjs`) is wired for errors (`sentry.server.config.ts`, `lib/sentry-options.ts` cleanly disables PII), but there is **no PostHog, Vercel Analytics, or event table** measuring `signup → workspace → first PDF ready → first question → citation click → checkout`.

---

### Rank 7 — Multi-Workspace Creation, Portfolio-Scale Search, Audit Trail & Self-Serve Data Export/Deletion *(Retention & Trust Moat)*
**Why it blocks Firm ($399) / Scale ($699+) retention and privacy compliance:**

- **Users Cannot Create a Second Workspace (`app/welcome/page.tsx`, `components/app/app-sidebar.tsx`):** `CommunitySwitcher` already includes a conditional `Workspaces` list when `workspaces.length > 1`, **but `app/welcome/page.tsx` immediately redirects to `/chat` if `memberships.length > 0`**, and there is no "Create workspace" button in the sidebar or Settings. Fractional CAMs, attorneys, or board members serving on two associations cannot create a second workspace.
- **Unsearchable Dropdowns at Portfolio Scale (`components/app/app-sidebar.tsx`, `lib/app/context.ts`, `components/settings/communities-settings.tsx`):** A `Portfolio` (15 communities) or `Firm` (50 communities) buyer gets a flat unsearchable `DropdownMenu` in `CommunitySwitcher`, a flat unsearchable sidebar chat list hard-capped at `50` (`lib/app/context.ts`), and **no bulk multi-community onboarding or cross-community view** (*"Which of our 30 communities allow short-term rentals?"*).
- **Unfulfilled Privacy/Terms Promises & Missing Audit Trail (`app/privacy/page.tsx`, `app/terms/page.tsx`, `app/(app)/settings/`, `supabase/migrations/`):**
  - Both `/privacy` and `/terms` state users can delete their workspace and export documents + conversations within 30 days, yet **no self-serve workspace/account deletion, no workspace data-export button, and no `audit_logs` table** (tracking uploads, deletions, role changes, member removals) exist.
  - Deleting an organization row via SQL cascades DB tables (`20260531004113_initial_hoa_bud_schema.sql`), **leaving orphaned PDFs in Supabase Storage** unless Storage paths are swept beforehand.

---

### Rank 8 — Technical SEO, Social Previews, Landing Pricing Parity & Repo Cleanup *(Discoverability & Conversion Polish)*
**Why outbound & search leak trust before signup:**

- **Missing Technical SEO Files (`app/`):** No `app/robots.ts` (needed to block indexing of `/login`, `/signup`, `/chat`, `/documents`, `/settings`, `/welcome`, `/api/`), no `app/sitemap.ts`, no JSON-LD structured data (`SoftwareApplication`, `FAQPage`, `Organization`), and no `metadataBase`, `openGraph`, `twitter`, or `app/opengraph-image.tsx` in `app/layout.tsx` or `app/page.tsx`—meaning sharing `https://hoabud.com` in LinkedIn DMs or cold emails produces no preview card.
- **Landing Page vs. App Pricing Mismatch (`components/landing/bold-landing.tsx` vs `lib/billing/plans.ts` & `components/settings/billing-settings.tsx`):**
  - `bold-landing.tsx` omits the **Annual ("2 months free") toggle** and **omits the `Scale ($699+/mo)` plan** visible in `billing-settings.tsx`.
  - `bold-landing.tsx` hardcodes trial limits (`"5 communities, 50 PDFs and 150 questions"`) in `FAQ_ITEMS` instead of deriving from `TRIAL_LIMITS` in `lib/billing/plans.ts`.
  - `bold-landing.tsx` makes the entire 635-line homepage a `"use client"` component solely for the 4-button sample Q&A widget, while unused pre-redesign blocks in `components/blocks/` and `components/landing/citation-proof.tsx` / `problem-bento.tsx` / `public/assets/product-chat.png` remain in the repository.

---

## 2. Pricing & Packaging Reconciliation

### Side-by-Side Comparison

| Dimension | `docs/research/competitors-and-pricing.md` | `docs/research/gtm-strategy.md` (Body vs. Council Review) | Current Code (`lib/billing/plans.ts`) |
| :--- | :--- | :--- | :--- |
| **Free / Trial** | **Free Forever** ($0: 1 comm, 1 seat, 5 PDFs, 30 q/mo, 100 OCR trial) + 14-day Pro trial falling back to Free | Body: 14-day trial (3 comm / 25 docs / 100 Qs) → read-only.<br>**Council:** 14-day no-card trial (5 comm / 50 PDFs / 150 Qs) → **read-only lock** | **14-day no-card trial** (`TRIAL_LIMITS`: 5 comm, 5 seats, 50 PDFs, 150 total Qs) → **read-only lock** |
| **Entry Tier** | **Starter $29/mo** ($290/yr): 3 comm, 2 seats, 30 PDFs/comm, 300 q/mo, 300 OCR/mo | Body: Single Community **$39/mo**<br>**Council:** **Board $49/mo** ($490/yr): 1 comm, 5 seats, 25 PDFs, 250 q/mo | **Board $49/mo** ($490/yr): 1 comm, 5 seats, 25 PDFs, 250 q/mo |
| **Core Manager Tier** | **Pro $79/mo** ($790/yr): 10 comm, 5 seats, 50 PDFs/comm, 1,000 q/mo, 1,000 OCR/mo | Body: Portfolio **$149/mo**<br>**Council:** **Portfolio $149/mo** ($1,490/yr): 15 comm, 5 seats, 250 PDFs, 2,000 q/mo | **Portfolio $149/mo** ($1,490/yr): 15 comm, 5 seats, 250 PDFs, 2,000 q/mo (`popular: true`) |
| **Multi-Team Tier** | **Management Co. $249/mo** ($2,490/yr): 40 comm, 15 seats, 100 PDFs/comm, 4,000 q/mo, 4,000 OCR/mo | Body: Firm **$349/mo**<br>**Council:** **Firm $399/mo** ($3,990/yr): 50 comm, 15 seats, 800 PDFs, 6,000 q/mo | **Firm $399/mo** ($3,990/yr): 50 comm, 15 seats, 800 PDFs, 6,000 q/mo |
| **Enterprise / Scale** | None (manual quote above 40 communities) | **Scale $699+/mo** ($6,990+/yr, manual invoice): 51–100+ comm, 30+ seats | **Scale from $699/mo** ($6,990/yr, `selfServe: false`): 150 comm, 30 seats, 3,000 PDFs, 20,000 q/mo |
| **Add-ons & Meters** | 4 meters (per-comm PDFs, Qs, *new* OCR pages/mo, seats) + `$10` Q-packs + `$5–$9` extra comm + `$8` extra seats | **Council:** Cut Free Forever, `$29`/`$79`, monthly OCR caps, Q-packs, and prorated add-on SKUs; monitor OCR internally | 4 pooled workspace meters (`communities`, `seats`, `documents`, `questions`); **no OCR meter, no add-on SKUs** |

### Brutally Honest Diagnosis
1. **Your code (`lib/billing/plans.ts`) already implements the superior `gtm-strategy.md` Council Review pricing**, while `competitors-and-pricing.md` reflects an older, superseded `$29 / $79 / $249` + Free Forever proposal.
2. **Why `lib/billing/plans.ts` (`$49 / $149 / $399 / $699+`) wins:**
   - **Free Forever is a solo-founder trap:** Single self-managed boards only ask 5–15 questions/month on 3–5 PDFs, so `competitors-and-pricing.md`'s Free Forever gives them 100% of the product permanently at $0.
   - **Monthly OCR metering sabotages onboarding:** A 30-community CAM firm uploads 2,000+ historical scanned pages in **Month 1** and almost none in Months 2–12. Hard monthly OCR caps block Day-1 onboarding, whereas pooled document/community caps stay simple.
   - **B2B pricing headroom:** Relative to Vantaca HOAi (~$0.54/door/mo = ~$1,728/mo on 40 avg 80-door communities) and TownSq AI ($20/community/mo = $800/mo), `$149` (15 communities) and `$399` (50 communities) remain 3x–5x cheaper while hitting $5k MRR with just ~18 firms instead of 172 `$29` accounts.
3. **Three pricing/packaging holes remaining in the current implementation:**
   - **Unprotected Trial COGS:** `TRIAL_LIMITS` allows 50 PDFs with **no page/OCR guardrail** before a card is entered.
   - **The `$49 → $149` 2–4 Community Gap:** A brand-new CAM with 3 communities pays `$149/mo` (`$50/community`). Rather than adding a messy 5th tier, use Stripe promotion codes (`allow_promotion_codes: true` is already wired in `app/api/billing/checkout/route.ts`) for 50%-off founding pilots (`$74.50/mo` on Portfolio for Year 1).
   - **Landing Page Consistency:** `components/landing/bold-landing.tsx` hides both the Annual toggle and the `Scale` tier, breaking consistency with `components/settings/billing-settings.tsx`.

### Single Clear Pricing Recommendation
**Lock `lib/billing/plans.ts` (`Board $49`, `Portfolio $149`, `Firm $399`, `Scale $699+`, plus the 14-day read-only trial) as the single source of truth**, update `docs/research/competitors-and-pricing.md` as superseded on SKU structure while keeping its ≥70% gross-margin cost discipline, **surface Annual billing + `Scale` on `components/landing/bold-landing.tsx`**, and add a **silent safety guardrail** (max 250 pages/PDF and a workspace fair-use ceiling of 500 OCR pages during trial / 5,000/mo Portfolio / 15,000/mo Firm) instead of complex Day-1 overage billing.

---

## 3. Strict 10-Point "Launch Gate Checklist" (Go / No-Go Before Merging to `main` & Charging Cards)

Every item below must be verified green in staging/production before opening Stripe checkout to real customers:

1. **Hosted Supabase + RLS Advisors Clean:** Link production Supabase (`supabase db push`), verify all 6 migrations apply cleanly, run Supabase Database Advisors (resolve security/RLS warnings including `billing_events`), and confirm cross-tenant RLS isolation via `npm run test:db` against staging.
2. **Auth Confirmation & Resend Deliverability Verified:** Turn **Confirm email ON** in hosted Supabase Auth, configure Resend Custom SMTP (`docs/EMAIL.md`), raise Auth email rate limits, upload all 4 templates from `supabase/templates/`, verify SPF/DKIM/DMARC, and run an end-to-end test on Gmail + Outlook/Microsoft 365 (signup confirmation, password reset, magic link, and teammate invitation + accept).
3. **Production Env Vars & Domain Alignment:** Set all required Vercel Production env vars (`NEXT_PUBLIC_APP_URL=https://hoabud.com`, Supabase keys, `OPENAI_API_KEY`, `MISTRAL_API_KEY`, `CRON_SECRET`, `RESEND_API_KEY`, `EMAIL_FROM`, `NEXT_PUBLIC_SENTRY_DSN`), matching Supabase Redirect URLs (`/auth/callback`).
4. **OCR Resilience & Cron Recovery Verified on Real Scanned CC&Rs:** Set `MISTRAL_API_KEY` (`HOABUD_OCR_PROVIDER=mistral` or batch-chunked `mistralOcr()`), move `/api/jobs/ingest` cron in `vercel.json` from daily (`0 6 * * *`) to every 5 minutes (`*/5 * * * *` on Vercel Pro or `pg_cron` + `pg_net`), add a hard per-PDF page/OCR ceiling, and successfully index + query a real **100+ page scanned 1980s CC&R PDF** in production without hitting `maxDuration = 300`.
5. **Stripe Live Mode, 6 Price IDs & Portal Tested with Real $1/100%-Off Live Test:** Create live Stripe products/prices for all 6 `STRIPE_PRICE_*` env vars, configure the Stripe Customer Billing Portal (allow plan switching, payment method updates, cancellation), register `/api/stripe/webhook` in Stripe Live mode, verify signature + idempotency + subscription sync (`active` → `past_due` → `canceled` → `readOnly`), and ensure failed `/api/chat` requests do not burn user quota.
6. **Legal Placeholders & UPL/PII Guardrails Shipped:** Replace every `[Company legal name]`, `[Mailing address]`, `[State]`, and `[County, State]` in `app/privacy/page.tsx` and `app/terms/page.tsx`; add the state-law override notice to `lib/rag/prompt.ts`; and add the PII/privileged-document warning to `components/documents/upload-controls.tsx`.
7. **Day-1 Guided Sample Community + Clean Empty States:** Seed a clearly labeled read-only sample community (with a real scanned PDF + conflicting amendment) for every new workspace so users never land on a blank dead end, and make `WorkspaceForm` copy board-friendly (not *"Management company name"* only).
8. **30-Question Real-HOA Accuracy Eval Passing:** Run a scripted 30-question benchmark across real CC&Rs, bylaws, amendments, and unanswerable questions (including scans); verify ≥95% exact page citation accuracy, 100% abstention on unanswerable prompts, and 0 cross-community leaks.
9. **Observability, Rate Limits & Technical SEO Baseline Live:** Confirm Sentry captures errors cleanly *without* PII (`lib/sentry-options.ts`), log token + OCR usage per `org_id`, add basic API rate limiting on `/api/chat` & `/api/documents`, and deploy `app/robots.ts`, `app/sitemap.ts`, `metadataBase`, and `opengraph-image.tsx` (matching Annual + `Scale` pricing on `bold-landing.tsx`).
10. **Quality Checks & Production Build Green:** `npm run check` (`tsc --noEmit`, `eslint .`, unit tests) and `npm run build` pass cleanly on the exact release commit, with `vercel.json` and `proxy.ts` verified on a real desktop browser + real iPhone/iPad Safari (confirming PDF viewer, highlighting, and mobile headers).

---

## 4. Next-Wave Roadmap (Weeks 1–4 Post-Launch)

Ranked by **customer retention / conversion impact vs. solo-founder effort** (assuming the 3 parallel workstreams—OAuth/Magic Link, Draft/Save/Still-to-check, and Doc-Type/Effective-Date/Operational Notices—land at or just after launch):

| Priority | Initiative | Impact | Solo-Founder Effort | Concrete Scope & Grounding |
| :-: | :--- | :---: | :---: | :--- |
| **W1 · #1** | **Ungated Live `/demo` Sandbox + Hero Embed** | **Very High** *(lifts cold conversion & outbound replies)* | **Medium** *(2–3 days)* | Turn `bold-landing.tsx`'s static `SAMPLE_QA` into a real `/demo` workspace (4-doc Magnolia Creek packet including scanned CC&R + conflicting amendment), real clickable `[S1]` → `PdfViewer` highlight, rate-limited by IP. |
| **W1 · #2** | **Server-Cached Scan Layouts + Print / PDF Board Briefing** | **Very High** *(fixes iPad/firewall scan highlights + core board workflow)* | **Medium** *(2–3 days)* | Extract word bounding boxes during Mistral/server ingestion into `document_pages` (removing runtime CDN `tesseract.js` dependency in `pdf-viewer.tsx`); add `@media print` CSS + clean **Print / Export Board Briefing PDF** alongside the parallel *"Save for the board"* flow. |
| **W1 · #3** | **Mobile/Tablet Ergonomics & Persistent Accessibility** | **High** *(55+ board usability & zero wrong-HOA replies)* | **Small** *(1 day)* | Fix `PageHeader` hiding `subtitle` (`propertyName`) on `<640px` mobile chats; lower `useIsNarrowViewer()` split threshold from `1180px` to `960px` (or collapsible rail) so iPads keep side-by-side verification; persist `Aa Larger text` in user profile/cookie across all app views; replace hover-only `SidebarMenuAction` on touch devices. |
| **W2 · #4** | **Hybrid Lexical + Vector Search (`tsvector` + `pgvector`)** | **Very High** *(prevents missed section numbers & short amendments)* | **Medium** *(2 days)* | Upgrade `match_document_chunks` to combine Postgres `tsvector` keyword ranking with pgvector cosine similarity and boost/prioritize `Amendment` / `Resolution` docs alongside base CC&Rs (`matchCount` expanded before re-ranking). |
| **W2 · #5** | **Cost Ledger, Usage Alerts & Activation Funnel Telemetry** | **High** *(protects margin & diagnoses trial dropoff)* | **Small–Medium** *(1–2 days)* | Add `usage_events` table recording `org_id`, Mistral/OpenAI OCR pages, embedding tokens, and `streamText` prompt/completion tokens + PostHog events (`signup → doc_ready → first_q → citation_click → checkout`). |
| **W2 · #6** | **Resend Lifecycle Onboarding Sequence (4 High-Leverage Triggers)** | **High** *(cuts Day-1 abandonment)* | **Small** *(1 day)* | Extend `lib/email/index.ts` beyond invitations: (1) T+0 founder welcome, (2) Instant *"Your PDF is indexed — try these 3 questions"*, (3) Day 2 *"Invite a teammate/board member"*, (4) Day 12 trial ROI summary (`N` pages indexed, `M` questions answered). |
| **W3 · #7** | **Portfolio-Scale Switcher, Multi-Workspace Creation & Team Chat Sharing** | **High** *(unlocks $149–$399 CAM firms & multi-board members)* | **Medium** *(2–3 days)* | Add searchable `Cmd+K` community switcher + location tags in `app-sidebar.tsx`, searchable/date-grouped chat history beyond 50 rows, a *"Create workspace"* action, and optional *"Visible to team"* toggle on conversations (`lib/app/chat.ts`). |
| **W3 · #8** | **Free Lead-Magnet Tool (`/tools/ccr-ocr-checker`) + 4 BOFU Pages** | **Med–High** *(fuels outbound P.S. links & AI-search citations)* | **Medium** *(2–3 days)* | Ephemeral PDF upload showing `% unsearchable scanned pages` + 3 free cited Q&As, plus `SoftwareApplication`/`FAQPage` JSON-LD and 4 hand-crafted BOFU comparison/ERP pages (`Vantaca HOAi Alternative`, `NotebookLM vs HOA Bud`, `AI for CINC`, `AI for Buildium`). |
| **W4 · #9** | **Self-Serve Export, Workspace Deletion & Audit Log** | **Medium** *(fulfills `/privacy` & `/terms`, builds Firm trust)* | **Medium** *(2–3 days)* | Add `audit_logs` table (doc upload/delete, invites, role changes), one-click JSON/PDF-ZIP workspace export, and self-serve *"Delete workspace"* in Settings that purges Supabase Storage blobs before cascading DB rows. |
| **W4 · #10** | **Expanded 50-Question CI Eval + Pre-Launch Cleanup** | **Medium** *(prevents accuracy regressions as features ship)* | **Small–Medium** *(1–2 days)* | Expand the 30-question eval suite to 50 adversarial HOA questions (including hierarchy conflicts & blurry scans), audit AGPL `LICENSE` intent for commercial SaaS, and remove unused `components/blocks/*` / `product-chat.png` dead code. |
