# HOA Bud (`hoabud.com`) — Scalable Content/SEO, GEO & Mini Video Series Playbook

**Prepared for:** Founder, HOA Bud (`hoabud.com`)  
**Date:** December 15, 2026  
**Codebase Baseline Inspected:** `components/landing/bold-landing.tsx`, `components/bud.tsx`, `components/documents/pdf-viewer.tsx`, `lib/billing/plans.ts`, `app/layout.tsx`, `app/globals.css`, `next.config.js`, `proxy.ts`, `package.json` (`next ^16.2.6`), `Roadmap.md`, `docs/research/gtm-strategy.md`, `docs/research/competitors-and-pricing.md`  
**Scope & Evidence Standard:** Verified facts (repo code, published 2024–2026 research studies, statutory citations) are explicitly distinguished from directional estimates (search volume ranges, projected CTR/trial curves, and solo-founder effort budgets).

---

## Executive Summary & Repo Reality Check

Since `docs/research/gtm-strategy.md` was written, the v2 rebuild already resolved several urgent conversion blockers:
- **Pricing & trial are now live in code (`lib/billing/plans.ts` & `components/landing/bold-landing.tsx`):** `Board` (**$49/mo**, 1 community), `Portfolio` (**$149/mo**, 15 communities — *"For managers"*), `Firm` (**$399/mo**, 50 communities), and `Scale` (**$699+/mo**, manual invoice), backed by a **14-day no-card trial** (5 communities, 5 seats, 50 PDFs, 150 questions).
- **Broken `/login` CTAs and missing legal pages are fixed:** Landing CTAs point to `/signup`, and `/terms` + `/privacy` routes exist (still carrying `[Company legal name]` placeholders in `app/terms/page.tsx` and `app/privacy/page.tsx`).
- **Passage-level highlighting is now implemented in-app:** `components/documents/pdf-viewer.tsx` replaces the old browser PDF iframe with `pdfjs-dist` + `tesseract.js` + `findHighlightBoxes`, matching the promise made on the landing page.
- **HOA Bud now has a distinct visual moat:** The Bold Buddy aesthetic (`#FAF8F4` cream, `#152232` ink, `#4198CE` blue, `#86B16C` green, `#FEF08A` marker yellow, `Archivo` + `Courier Prime`) and `<Bud />` (`components/bud.tsx`), an **11-mood stop-motion SVG mascot** (`logo`, `idle`, `wink`, `wave`, `thinking`, `found`, `notfound`, `shy`, `peek`, `sleep`, `oops`) with CSS `steps(...)` animations.

**What is still missing on the web acquisition layer:**
1. Zero organic search infrastructure (`app/robots.ts`, `app/sitemap.ts`, `metadataBase`, `opengraph-image.tsx`, and JSON-LD structured data do not exist yet).
2. No ungated full-experience `/demo` route (the landing `"Go on, ask."` section covers 4 preset Magnolia Creek answers, not free-form split-pane PDF proof) and no interactive free tools (`/tools/ccr-ocr-checker`).
3. No `/for/[pms]`, `/compare/[competitor]`, `/compliance/[state]`, `/templates/[slug]`, `/blog`, `/resources`, or `/security` routes.

**Core Strategic Verdict:**
- **Question 1 (Hundreds/thousands of AI blog posts?):** **Hard NO.** Publishing 100s–1,000s of generic AI HOA blog posts in late 2026 collides with Google's **Scaled Content Abuse** policy, suffers massive zero-click compression from **Google AI Overviews** (58%–61% CTR drops on informational head terms), attracts **angry homeowners** instead of **$149–$399/mo B2B CAM firms**, and loses to entrenched domains (`PayHOA`, `Condo Control`, `Nolo`, `Hopb.co`, `Davis-Stirling.com`). Build instead a **high-signal 50–300 page product-led content & utility architecture** anchored by PMS companion pages, statutory CAM compliance hubs, downloadable clause templates with live Bud previews, and free interactive tools.
- **Question 2 (Mini Video Series?):** **Hard YES — on a 2-hour/week solo-founder cadence.** Combine HOA Bud's two unfair visual advantages — **Bud's 11-mood stop-motion expressions** and **visceral screen recordings of ugly 1980s scanned CC&Rs snapping to the highlighted clause in 5 seconds** — across three repeatable 30–60s video series that double-dip across LinkedIn, YouTube Shorts/Search, cold-email Looms, and community groups.

---

## Part 1: Direct Verdict on Publishing 100s–1,000s of SEO Blog Posts

### The Brutally Honest Verdict: Don't Do It

If a founder in 2026 spins up an LLM pipeline to publish 500 or 2,000 HOA articles (*"Can an HOA ban pickup trucks in Ohio?"*, *"What are HOA bylaws in Arizona?"*, *"How to fight an HOA fine in Florida"*), three forces will kill the ROI before a single B2B buyer converts:

#### 1. Google's Scaled Content Abuse Policy (Method-Agnostic Enforcement)
- Introduced in March 2024 and tightened through 2025–2026 spam updates (via SpamBrain), Google defines **Scaled Content Abuse** as *"when many pages are generated for the primary purpose of manipulating search rankings and not helping users."*
- **Crucially, Google does not care whether pages were written by an LLM, a pSEO script, or cheap human writers.** What triggers demotion or index suppression is:
  - Cookie-cutter templates swapping only `{state}`, `{city}`, or `{rule_topic}` while keeping 85%+ of the structure and advice identical.
  - Unedited AI batch publishing lacking original datasets, unique tools, verifiable citations, or human editorial review.
  - Doorway clusters created to trap long-tail traffic or manipulate AI Overview snippets ("GEO snippet spam") without distinct user utility.
- **Domain Authority Reality:** `hoabud.com` starts near **DR 0** with zero backlink history. High-DR incumbents can sometimes survive mediocre bulk publishing for months; a brand-new DR 0 domain dumping 500 AI articles gets stuck in `"Crawled — currently not indexed"` or hit with a sitewide helpfulness/spam classifier before gaining traction.

#### 2. The Zero-Click & AI Overview Collapse (Verified 2025–2026 Data)
Even if an informational post ranks page one, the click economics have permanently compressed:
- **SparkToro / Datos Clickstream Data (U.S.):** **68.01% of Google searches end without a click** to any external site (fewer than 280 open-web clicks per 1,000 searches).
- **Ahrefs (300,000-keyword study):** Google AI Overviews reduced #1 organic CTR by **34.5%** in initial 2025 tracking and by **~58%** in updated 2026 data.
- **Seer Interactive (multi-phase brand/query study):** Informational queries with AI Overviews saw organic CTR fall up to **61%** (and paid CTR ~68%) — with one critical exception: **brands explicitly cited inside the AI Overview achieved ~35% higher organic CTR** than non-cited competitors.
- **Pew Research Center (user browsing telemetry):** Users clicked a traditional organic link in only **8% of visits** when an AI summary appeared vs. **15% without**.
- **Princeton / Georgia Tech GEO-Bench Research (Aggarwal et al., ACM SIGKDD 2024):** Across ~10,000 queries, traditional SEO keyword stuffing and superficial word-count bloat *hurt* visibility in generative answers, whereas **Statistics Addition, Authoritative Citations, Direct Quotations, and Fluency Optimization** increased AI answer visibility by **30%–40%** overall (and up to **+115.1%** for sites ranked #5 organically).

**Implication:** Writing 1,000 generic *"What are CC&Rs?"* articles feeds Google's and ChatGPT's training/RAG index while delivering almost zero qualified B2B clicks back to `hoabud.com`.

#### 3. Severe Buyer-Intent & Brand-Positioning Mismatch
Look at who searches high-volume HOA informational keywords vs. who actually pays HOA Bud:

| Dimension | Generic HOA Blog Traffic (*"HOA rules in [State]"*) | HOA Bud's Target B2B Buyer (`Portfolio` $149 / `Firm` $399) |
| :--- | :--- | :--- |
| **Who is searching?** | Angry homeowners, homebuyers in escrow, tiny 12-unit boards | Owners, Directors of Operations, and CAMs at **10–75 community management companies** |
| **Core intent** | *"Can I sue my HOA / beat this violation?"* | *"How do my 6 staff stop wasting 15 hrs/wk Ctrl+F'ing 40 sets of scanned CC&Rs?"* |
| **Willingness to pay** | **$0–$9** (cancel after 1 dispute) | **$149–$399/mo** sticky workspace subscription |
| **Competitive SERP moat** | Owned by `PayHOA`, `Condo Control`, `Nolo`, `Hopb.co`, `Davis-Stirling.com`, `.gov` statutes | Wide open — few incumbents build deep PMS-companion, OCR-tool, or CAM-ops workflow pages |
| **Strategic collateral risk** | Looking like a "homeowner weapon" alienates CAM principals & HOA attorneys (especially under Florida UPL rule **SC13-889** / **Fla. Stat. § 454.23**) | Positioning as a compliance-safe **retrieval & verification desk** makes attorneys and VA agencies referral partners |

---

## Part 2: The SMART Scalable Architecture That Works in 2026 (50 → 300+ Pages Safely)

You *can* scale to **50–120 high-converting pages in Months 1–6** (and **200–300+ pages in Months 6–18**) without triggering Scaled Content Abuse — **if every single programmatic or editorial page passes the "Anti-Spam Value Test":**

> **The Value Test:** *If Google Search vanished tomorrow, would a CAM principal, board secretary, or partner attorney bookmark or share this exact page because it contains a unique workflow matrix, statutory table, downloadable DOCX template, benchmark dataset, or interactive tool?*

### The 5-Tier Content & Utility Hub Architecture

Instead of one monolithic `/blog` dumping ground, split `hoabud.com` into **5 purpose-built content engines**, ordered strictly by proximity to revenue:

| Hub & URL Pattern | Target Scale (Mo 1–4 → Mo 12) | Buyer Intent | Why AI Overviews Can't Kill It & Google Won't Penalize It | Primary Conversion CTA |
| :--- | :---: | :--- | :--- | :--- |
| **1. ERP Companion & Switcher Pages**<br>`/for/[pms]` & `/compare/[competitor]` | **14 pages → 25 pages** | **BOFU / Commercial** | Buyers click to evaluate tools, compare side-by-side economics, and test compatibility with their current PMS (`CINC`, `Buildium`, `AppFolio`, `Enumerate`, etc.). | Ungated `/demo` + `Start 14-day Portfolio trial` |
| **2. Interactive Micro-Tools**<br>`/tools/[slug]` | **2 tools → 5 tools** | **Acute Tool / Problem-Aware** | AI Overviews **cannot parse a CAM's local scanned PDF** or calculate their portfolio's OCR failure rate and time savings. Highest trial conversion + natural backlinks. | Instant result on page → save/ask more via `/signup` |
| **3. State CAM Compliance & Record Hubs**<br>`/compliance/[state]` & `/compliance/[state]/[topic]` | **6 states (12 pages) → 25–50 states (60+ pages)** | **Compliance / Trigger-Event** | Grounded in exact statutory section numbers (FL **HB 1203 / HB 1021**, CA **Civil Code §§ 4525/5200**, TX **SB 1588 / Ch. 209**), mandatory retention timelines, and UPL rules written *for managers*, not homeowners. | Download State Checklist + Try `/demo` |
| **4. Governing-Doc Clause & Notice Templates**<br>`/templates/[slug]` | **10 pages → 80–120 pages** | **Operational Workflow** | Even when AI summarizes a notice, CAMs still click to download clean `.docx` templates, copy CC&R citation blocks, and preview how Bud pulls the clause from a scan. | 1-click `.docx` download + `Live Bud Clause Preview` |
| **5. Original Data Studies & Scan Teardowns**<br>`/blog/[slug]` | **6 posts → 24–36 posts/yr** | **Authority / GEO Citations / Social** | Original proprietary experiments (*"We OCR'd 100 real FL CC&Rs"*) supply the exact **Statistics + Primary Data** that ChatGPT, Perplexity, and Google AIO cite (per Princeton GEO research). | Embedded short video + `/tools/ccr-ocr-checker` |

*Total safe, high-intent footprint:* **~45 foundational pages in Quarter 1**, expanding thoughtfully to **150–300+ genuinely distinct pages** by Month 12–18 — *never* 1,000 thin AI-spun articles.

---

### Deep Blueprint for Each Scalable Hub

#### Hub 1: ERP Companion & Competitive Comparison Pages (`/for/[pms]` & `/compare/[competitor]`)
- **Strategic Angle:** Vantaca + HOAi ($1.25B+ valuation, ~$0.54/door/mo publicly referenced in Vantaca's June 2026 blog — note package scope/minimums require quote) forces an ERP relationship. **80% of the ~9,000–10,000 U.S. CAM companies** run CINC, Enumerate/TOPS, Buildium, AppFolio, Caliber, Village Management, PayHOA, TownSq, FRONTSTEPS, or QuickBooks + SharePoint/Google Drive.
- **Launch Set (15 Pages):**
  - **10 `/for/[pms]` pages:** `cinc-systems`, `enumerate-tops`, `buildium`, `appfolio`, `caliber`, `village-management`, `townsq`, `payhoa`, `frontsteps`, `sharepoint-google-drive`
  - **5 `/compare/[competitor]` pages:** `vantaca-hoai-alternative`, `chatgpt-projects-for-hoa`, `google-notebooklm-for-hoa`, `hoa-ai-vs-hoa-bud`, `ctrl-f-shared-drive-vs-hoa-bud`
- **Mandatory Unique Elements Per Page (So Zero Pages Look Cloned):**
  1. **40–60 word GEO direct answer block** at top (*"HOA Bud works alongside [PMS] in 5 minutes with zero accounting migration..."*).
  2. **PMS-specific reality table:** What `[PMS]` already handles natively (accounting, lockbox, violations, or native AI add-on per verified public product docs like CINC `Cephai` or Enumerate `Numa AI`) vs. where it stops (1980s faxed declaration OCR, cross-community isolated clause verification, transparent SMB bundle pricing). *Strict honesty rule from `competitors-and-pricing.md`: never claim a competitor lacks OCR or citations without testing; anchor on HOA Bud's narrower, zero-migration scope and verifiable transparent pricing.*
  3. **5-Minute Side-by-Side Workflow Guide:** Exact steps to export governing docs from `[PMS]`'s document library/portal into an isolated HOA Bud community workspace.
  4. **Embedded `<LiveBudPreview />` + 45s Loom/Clip** showing a scanned CC&R lookup paired with that PMS workflow.

#### Hub 2: Free Interactive Utilities (`/tools/*`) — Your Un-Scrapable AI-Overview Shield
Build these directly using packages **already in `package.json`** (`pdfjs-dist`, `unpdf`, `tesseract.js`, `pdf-lib`) so infrastructure overhead is near zero:

1. **`/tools/ccr-ocr-checker` — Free Scanned CC&R Searchability Audit (Priority #1)**
   - **How it works:** Runs **100% client-side in the browser** via `pdfjs-dist` (`getTextContent()` character count per page) — zero server OCR cost and zero privacy fear because the PDF never even has to leave the visitor's browser for the initial scan audit!
   - **Instant Output (in <5 seconds):**
     - Total pages vs. **unsearchable image-only pages** (e.g., *"37 of 52 pages (71%) have zero searchable text — Ctrl+F fails on 71% of this declaration"*).
     - Page-by-page visual heatmap (Green = native text, Yellow = low/broken text layer, Ink/Dark = pure scanned image).
     - Estimated manual staff hours wasted vs. 1-click OCR time.
   - **Conversion Bridge:** *"Want Bud to OCR all 37 scanned pages and let you ask 3 questions right now?"* → Upload to 14-day no-card trial (or instant ephemeral preview if enabled).
2. **`/tools/cam-roi-calculator` — Portfolio Lookup Cost & Plan Calculator**
   - **Inputs:** `# of Communities`, `# of Staff (CAMs + Admins)`, `Avg. Rules/CC&R Emails per Community/Week`, `Avg. Minutes per Manual Lookup`, `Staff Hourly Cost`.
   - **Output:** Monthly hours wasted + dollar labor cost vs. exact HOA Bud tier (`Board $49` / `Portfolio $149` / `Firm $399`) + conditional comparison note against per-door tools (explicitly flagging public reference assumptions).
3. **`/tools/hoa-doc-hierarchy-checker` — Governing Document Conflict & UPL Triage Helper**
   - **Inputs:** Select state (`FL`, `CA`, `TX`, `IL`, `GA`, `Other`), document types in conflict (`Declaration/CC&Rs`, `Articles`, `Bylaws`, `Rules & Regs`, `Recent Amendment`, `Board Resolution`, `State Statute`), and issue category (`Parking/Vehicles`, `Rentals`, `Pets`, `Architectural`, `Fines/Notice`).
   - **Output:** Displays standard governing-doc priority hierarchy (`Federal/State Statute > Recorded Declaration/CC&Rs > Articles > Bylaws > Rules & Regs`), flags statutory override watchouts (e.g., FL HB 1203 pickup-truck/flag/first-responder protections, FCC OTARD, FHA), and prints an attorney-escalation checklist (*never* legal advice!).
4. **`/tools/fl-hb1203-hb1021-readiness` — Florida Official Records & Website Audit Scorer**
   - Interactive checklist for **FL HOA HB 1203** (≥100 parcels, Jan 1, 2025 deadline) and **FL Condo HB 1021** (≥25 units, Jan 1, 2026 deadline + 30-day upload window + SIRS/milestone inspection records). Generates a clean printable readiness report for board packets.

#### Hub 3: State CAM Compliance, Record-Retention & UPL Hubs (`/compliance/[state]` & `/compliance/[state]/[topic]`)
- **Do NOT write generic consumer law posts.** Write strictly as **Operational & Document-Management Compliance Guides for Licensed CAMs, Principals, and Board Secretaries.**
- **Phase 1 (Top 6 High-Signal States — ~45%+ of U.S. HOAs / Licensed CAM Markets):**
  1. **Florida (`/compliance/florida` + spokes for `hb-1203-hoa-records`, `hb-1021-condo-records`, `cam-upl-sc13-889`):** Cover Ch. 720 (HB 1203 ≥100 parcels portal rule), Ch. 718 (HB 1021 ≥25 units, 30-day posting deadline, SIRS/milestone reports), and **Fla. Bar Case No. SC13-889 / Fla. Stat. § 454.23** explaining ministerial retrieval vs. UPL.
  2. **California (`/compliance/california` + spokes for `davis-stirling-civil-code-5200-records`, `civil-code-4525-resale-disclosures`):** Cover Davis-Stirling Act (Civil Code §§ 4000–6150), § 4525 transfer/resale disclosures, § 5200/5210 official record inspection (current + 2 prior fiscal years), and retention tiers (permanent CC&Rs/bylaws/minutes, 10-yr maintenance, 7-yr financial, 1–3-yr election).
  3. **Texas (`/compliance/texas` + spoke for `sb-1588-management-certificates`):** Cover Property Code Ch. 209, **SB 1588** / § 209.004 county recording + mandatory TREC electronic filing (`hoa.texas.gov`), and fee-recovery penalties for unfiled management certificates.
  4. **Illinois (`/compliance/illinois`):** IDFPR CAM licensing context, Condominium Property Act / CICAA record inspection rules.
  5. **Georgia (`/compliance/georgia`):** GREC community association manager context, Georgia POA Act / Condominium Act record access.
  6. **North Carolina (`/compliance/north-carolina`):** Planned Community Act (Ch. 47F) & Condo Act (Ch. 47C) governing-doc access & hierarchy.
- **How to Scale Beyond 6 States Without Scaled Content Abuse:**
  - **Only unlock a state page (States #7–50)** when a verified data file (`content/data/state-statutes/[state].json`) passes strict editorial checks: exact statutory chapter/code citation, mandatory governing-document types, statutory records response window (in days), retention schedule table, CAM licensing authority (if any), and at least one human-reviewed practical workflow note (or partner HOA attorney review sign-off). Any state lacking verified statutory research stays `noindex` or unpublished.

#### Hub 4: HOA Document Clause, Resolution & Notice Template Library (`/templates/[slug]`)
This is the **smartest programmatic scaling wedge** (`40 → 120 pages` over 12 months) because it maps directly onto HOA Bud's **Workflow Output Moat** (citing clauses into manager-reviewed communications) while giving AI Overviews a reason to link out (users need a formatted `.docx` file and interactive clause preview!).
- **Safe Template Taxonomy (40 High-Intent Manager & Board Templates):**
  - **Notices & Letters (15):** Boat/RV/Trailer Driveway Notice, Commercial Vehicle Notice, Unapproved Paint/Fence ARC Notice, Short-Term Rental (STR) Covenant Reminder, Pet Count/Leash Rule Notice, Trash Bin/Common Area Notice, Fine Committee Hearing Notice (with statute citation placeholder), Architectural Approval Letter, Architectural Conditional Denial Letter, Governing-Doc Inspection Request Fulfillment Cover Letter.
  - **Checklists & SOPs (15):** New Community Onboarding Governing-Doc Intake Checklist, Prior-Manager Handoff Document Audit, 1980s Scanned CC&R Digitization SOP, Annual Rule-and-Amendment Reconciliation Checklist, Board Packet Governing-Doc Appendix Checklist, New CAM Day-1 Community Cheat Sheet Template, FL HB 1203 Portal Upload Checklist, FL HB 1021 Condo Portal Checklist, TX SB 1588 Management Certificate Audit Checklist, CA § 4525 Resale Packet Document Checklist.
  - **Amendment & Resolution Helpers (10):** Board Rule-Making Resolution Template (for counsel review), Document Hierarchy Summary Sheet (CC&Rs > Bylaws > Rules), Conflict-Log Spreadsheet for Amended Covenants, Attorney Escalation Brief Template (*exact page + quoted clause pre-filled for counsel*).
- **Mandatory Per-Page Differentiation (Prevents Thin/Duplicate Flags):**
  - Actual downloadable `.docx` (or `.md`/copyable rich text) tailored to that exact template.
  - Real sample clause excerpt rendered in `Courier Prime` (`.font-doc`) with `#FEF08A` marker highlight + **interactive `<BudSampleWidget />`** showing Bud answering that exact rule question (or saying `"Not in your documents"` when missing).
  - **"Verify Before Sending" Guardrail Box:** Explains where amendments or state statutes override base CC&Rs + explicit UPL/attorney-review reminder.

#### Hub 5: Editorial Blog — Scanned-Doc Teardowns & Original Benchmarks (`/blog/[slug]`)
Keep `/blog` **deliberately small and lethal (1–2 posts per month, ~15–24 posts/year)**:
- **Category A — Original Benchmark Datasets (GEO Citation Magnets):**
  1. *"We Audited 100 Public Florida HOA CC&R PDFs: X% Failed Ctrl+F Completely"* (Publish real stats from running `/tools/ccr-ocr-checker` across 100 public county-recorded declarations: % image-only scans, average page count, % containing handwritten/skewed pages, % missing bookmarks).
  2. *"We Asked ChatGPT, NotebookLM, and HOA Bud 25 Real CC&R & Amendment Questions — Here Is Where Generic AI Hallucinated"* (Publish exact pass/fail evaluation methodology & failure screenshots — grounded in `Roadmap.md`'s 30–50 question eval suite).
- **Category B — Real "Ugly Scan" Teardowns & Case Studies (Video + Post Pairings):**
  3. *"Anatomy of a 1987 Thermal-Fax Declaration: Why Ctrl+F Misses 100% of Boat-Trailer Rules"*
  4. *"The 2023 Amendment Trap: Why One 2-Page Addendum Overrules 80 Pages of CC&Rs"*
  5. *"How a 30-Community CAM Principal Trains a New Admin Assistant in 48 Hours Without Memorizing 30 Binders"* (once first pilot customer metrics/quotes are collected).

---

## Part 3: Next.js 16.2.6 Technical SEO, MDX & GEO Implementation Blueprint

This blueprint is engineered specifically for the current repository (`next ^16.2.6`, `package.json`, `next.config.js`, `proxy.ts`, `app/layout.tsx`, `app/globals.css`, `components/bud.tsx`, `lib/billing/plans.ts`).

### 1. Target Public Route Map

```txt
app/
├── robots.ts                        # NEW: Allow public hubs; disallow /chat, /documents, /settings, /welcome, /invite, /api/, /auth/
├── sitemap.ts                       # NEW: Typed MetadataRoute.Sitemap across static + MDX + pSEO datasets
├── opengraph-image.tsx              # NEW: Branded 1200x630 Bold Buddy OG card using next/og
├── layout.tsx                       # UPDATE: metadataBase, title template, canonical defaults, OG/Twitter defaults
├── page.tsx                         # EXISTING: / (add SoftwareApplication + Organization + FAQPage JSON-LD)
├── demo/
│   └── page.tsx                     # NEW: Full ungated interactive split-pane PDF demo (Magnolia Creek + conflicting 2023 Amendment)
├── security/
│   └── page.tsx                     # NEW: Dedicated privacy/RLS/subprocessor/non-training trust page for CAM principals & attorneys
├── blog/
│   ├── page.tsx                     # NEW: Editorial hub (Benchmarks & Teardowns)
│   └── [slug]/page.tsx              # NEW: Server-rendered MDX posts + Article JSON-LD + Bud interactive callouts
├── resources/
│   └── page.tsx                     # NEW: Master index linking Tools, Templates, Compliance Hubs, and PMS Guides
├── for/
│   └── [pms]/page.tsx               # NEW: ERP companion pages (cinc-systems, buildium, appfolio, enumerate-tops, etc.)
├── compare/
│   └── [competitor]/page.tsx        # NEW: Honest BOFU comparisons (vantaca-hoai-alternative, notebooklm, chatgpt-projects, etc.)
├── compliance/
│   └── [state]/
│       ├── page.tsx                 # NEW: State CAM compliance & official-records hub (FL, CA, TX, IL, GA, NC...)
│       └── [topic]/page.tsx         # NEW: High-urgency statute spokes (e.g. /compliance/florida/hb-1203-hoa-records)
├── templates/
│   ├── page.tsx                     # NEW: Searchable/filterable CAM & board template directory
│   └── [slug]/page.tsx              # NEW: Individual template + .docx download + live Bud citation preview
└── tools/
    ├── ccr-ocr-checker/page.tsx     # NEW: Client-side pdfjs-dist Searchability Audit tool
    ├── cam-roi-calculator/page.tsx  # NEW: Portfolio time/cost ROI calculator
    └── hoa-doc-hierarchy-checker/page.tsx
```

> **Important `proxy.ts` Check:** Currently `proxy.ts` limits its `matcher` to `["/dashboard/:path*", "/chat/:path*", "/documents/:path*", "/settings/:path*", "/welcome/:path*", "/login"]`. Keep all new public routes (`/blog`, `/resources`, `/for`, `/compare`, `/compliance`, `/templates`, `/tools`, `/demo`, `/security`) **outside** `PROTECTED_PREFIXES` and `config.matcher` so crawlers and cold visitors hit static/cached HTML with zero Supabase Auth latency.

---

### 2. MDX & Content Architecture for Next.js 16.2.6 (Two Safe Options for This Repo)

Per `node_modules/next/dist/docs/01-app/02-guides/mdx.md`, Next.js 16 natively supports `@next/mdx` + `mdx-components.tsx` + `generateStaticParams` (`dynamicParams = false`). **However, look closely at `next.config.js` and `package.json`:**
- `next.config.js` is currently **CommonJS** wrapping `withSentryConfig` (`@sentry/nextjs/config`), while `npm run dev` passes `--webpack` and `nextConfig` declares `turbopack: { root: __dirname }`.
- `remark-gfm` (`^4.0.1`) is already installed in `package.json`, and `remark-gfm` is **ESM-only**.

**Choose the cleanest setup path:**
- **Option A (Official Next.js 16 `@next/mdx` Guide — Recommended if converting `next.config.js` → `next.config.mjs`):**
  - Rename `next.config.js` to `next.config.mjs` (ESM), install `@next/mdx @mdx-js/loader @mdx-js/react @types/mdx`, add root `mdx-components.tsx`, set `pageExtensions: ['js', 'jsx', 'md', 'mdx', 'ts', 'tsx']`, and configure `remarkPlugins: ['remark-gfm']` as serializable string names if running Turbopack (per Next.js 16 docs) or ESM imports under webpack. Export typed `export const metadata` directly from each `.mdx` file and import dynamically in `app/blog/[slug]/page.tsx`.
- **Option B (Zero-Config-Churn Server MDX — Recommended if you want zero risk to `next.config.js` + Sentry):**
  - Keep `next.config.js` untouched. Store content in `content/blog/*.mdx` (with YAML frontmatter validated at build time via `zod`, already in `package.json` `^4.4.3`), parse metadata with `gray-matter`, and compile per-post in a React Server Component using `next-mdx-remote/rsc` (with `remark-gfm`) passing your Bold Buddy component map (`BudCallout`, `CitedClauseBox`, `LiveDemoPrompt`, `ComparisonTable`, `VideoEmbed`).

**Recommended Content Directory & Frontmatter Contract:**
```txt
content/
├── blog/                  # 1-2 deep teardowns / original data benchmarks per month
├── data/
│   ├── pms-companions.ts  # Typed structured dataset for /for/[pms]
│   ├── competitors.ts     # Typed dataset for /compare/[competitor]
│   ├── compliance/        # Per-state JSON/TS records (FL, CA, TX, IL, GA, NC...)
│   └── templates/         # Template copy, CC&R sample clause, .docx asset path, UPL notes
└── downloads/
    └── templates/*.docx   # Served from public/downloads/templates/ for instant download
```

**Mandatory Frontmatter / Record Schema (Validated with `zod` in CI):**
```ts
import { z } from "zod";

export const ContentFrontmatterSchema = z.object({
  title: z.string().min(20).max(70),
  description: z.string().min(80).max(160),
  slug: z.string().regex(/^[a-z0-9-]+$/),
  publishedAt: z.string().date(),
  updatedAt: z.string().date(),
  author: z.object({
    name: z.string(),
    role: z.string(), // e.g., "Founder, HOA Bud" or "Reviewed by [Attorney Name, Esq.]"
  }),
  reviewer: z.string().optional(), // E-E-A-T reviewer for /compliance/* pages
  targetAudience: z.enum(["cam-firm", "board", "both"]),
  geoDirectAnswer: z.string().min(120).max(420), // 40-60 word direct summary box for AIO/GEO
  primaryCtaDemoQuestion: z.string(), // Pre-fills /demo?q=... link!
  faqs: z.array(z.object({ q: z.string(), a: z.string() })).min(2),
  draft: z.boolean().default(false),
  noindex: z.boolean().default(false),
});
```

---

### 3. Server Components vs. Client Islands (Fixing the `"use client"` Trap)

Currently `components/landing/bold-landing.tsx` is marked `"use client"` for the entire landing page. For `/blog`, `/for/[pms]`, `/compliance/[state]`, and `/templates/[slug]`:
- **Make every content route a pure React Server Component (`page.tsx`)** that renders semantic HTML (`<article>`, `<header>`, `<section>`, `<table>`, `<dl>`, `<details>`, `<blockquote>`) immediately in the initial HTML stream for fast LCP, clean crawlability by GPTBot/PerplexityBot/Googlebot, and zero hydration bloat.
- **Isolate only genuinely interactive widgets as leaf `"use client"` components:**
  - `<Bud mood="found" />` (`components/bud.tsx`) — tiny SVG reaction badges next to callouts.
  - `<BudClausePreview />` — lightweight interactive switcher showing `"Bud's cited answer"` vs. `"Highlighted PDF excerpt"` (adapted from `BoldLanding`'s Magnolia Creek widget, parameterized per page!).
  - `<CopyTemplateButton />` — copies `.docx`/text notice with `CC&R Section [X], p. [Y]` placeholder.
  - `/tools/ccr-ocr-checker` client analyzer using `pdfjs-dist`.

---

### 4. Exact Next.js 16 SEO Files (`layout.tsx`, `robots.ts`, `sitemap.ts`, `json-ld.tsx`)

#### A. Root Metadata Upgrade (`app/layout.tsx`)
Add `metadataBase`, a structured `title` template, canonical URLs, and OpenGraph/Twitter defaults:
```ts
// app/layout.tsx (metadata addition)
export const metadata: Metadata = {
  metadataBase: new URL("https://hoabud.com"),
  title: {
    default: "HOA Bud — Page-Cited AI for HOA Governing Documents",
    template: "%s | HOA Bud",
  },
  description:
    "Upload CC&Rs, bylaws, rules, and amendments—including 1980s scans—and get plain-English answers cited to the exact PDF page. Built for HOA managers and boards.",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: "HOA Bud",
    locale: "en_US",
    url: "https://hoabud.com",
  },
  twitter: { card: "summary_large_image" },
  icons: {
    icon: "/assets/hoa-bud-logo.png",
    shortcut: "/assets/hoa-bud-logo.png",
    apple: "/assets/hoa-bud-logo.png",
  },
};
```
Also pair with `app/opengraph-image.tsx` (using `ImageResponse` from `next/og`, matching Bold Buddy `#FAF8F4` cream background, `#152232` hard-border card, `#FEF08A` highlighted quote, and Bud SVG) so every link shared in LinkedIn DMs, cold emails, or Slack/iMessage previews cleanly.

#### B. `app/robots.ts` (Grounded in `node_modules/next/dist/docs/.../robots.md` & `proxy.ts`)
```ts
import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/demo",
          "/blog/",
          "/resources",
          "/for/",
          "/compare/",
          "/compliance/",
          "/templates/",
          "/tools/",
          "/security",
          "/privacy",
          "/terms",
        ],
        disallow: [
          "/api/",
          "/auth/",
          "/chat/",
          "/documents/",
          "/settings/",
          "/dashboard/",
          "/welcome",
          "/invite/",
          "/login",
          "/signup",
          "/forgot-password",
          "/reset-password",
          "/sentry-tunnel",
        ],
      },
    ],
    sitemap: "https://hoabud.com/sitemap.xml",
    host: "https://hoabud.com",
  };
}
```
*Note on AI crawlers:* Keeping `User-Agent: *` open on public marketing/blog/compliance/tool routes ensures ChatGPT search (`OAI-SearchBot`), Perplexity (`PerplexityBot`), and Google (`Googlebot` / `Google-Extended`) can ingest and cite HOA Bud with canonical attribution links. Never block AI search crawlers on public content you *want* cited in GEO answers.

#### C. `app/sitemap.ts` (Grounded in `node_modules/next/dist/docs/.../sitemap.md`)
```ts
import type { MetadataRoute } from "next";
import { getAllPublishedPosts } from "@/lib/content/blog";
import { PMS_PAGES } from "@/content/data/pms-companions";
import { COMPETITOR_PAGES } from "@/content/data/competitors";
import { COMPLIANCE_PAGES } from "@/content/data/compliance";
import { TEMPLATE_PAGES } from "@/content/data/templates";

const BASE = "https://hoabud.com";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await getAllPublishedPosts(); // filters out draft & noindex!

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: BASE, changeFrequency: "weekly", priority: 1.0 },
    { url: `${BASE}/demo`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${BASE}/tools/ccr-ocr-checker`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${BASE}/tools/cam-roi-calculator`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${BASE}/tools/hoa-doc-hierarchy-checker`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${BASE}/resources`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${BASE}/blog`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${BASE}/templates`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${BASE}/security`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE}/privacy`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${BASE}/terms`, changeFrequency: "yearly", priority: 0.3 },
  ];

  const dynamicRoutes: MetadataRoute.Sitemap = [
    ...PMS_PAGES.filter((p) => !p.noindex).map((p) => ({
      url: `${BASE}/for/${p.slug}`,
      lastModified: p.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.85,
    })),
    ...COMPETITOR_PAGES.filter((p) => !p.noindex).map((p) => ({
      url: `${BASE}/compare/${p.slug}`,
      lastModified: p.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.85,
    })),
    ...COMPLIANCE_PAGES.filter((p) => !p.noindex).map((p) => ({
      url: `${BASE}/compliance/${p.slug}`,
      lastModified: p.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    ...TEMPLATE_PAGES.filter((p) => !p.noindex).map((p) => ({
      url: `${BASE}/templates/${p.slug}`,
      lastModified: p.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.75,
    })),
    ...posts.map((post) => ({
      url: `${BASE}/blog/${post.slug}`,
      lastModified: post.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.75,
    })),
  ];

  return [...staticRoutes, ...dynamicRoutes];
}
```
*Note:* Once video pages/embeds are live, Next.js `MetadataRoute.Sitemap` natively supports a `videos: [{ title, thumbnail_loc, description, content_loc }]` array per URL so Google indexes your embedded product demos directly alongside the article!

#### D. JSON-LD Structured Data Component (Per Next.js 16 `json-ld.md`)
Per `node_modules/next/dist/docs/01-app/02-guides/json-ld.md`, render native `<script type="application/ld+json">` tags directly in Server Components (never `next/script`) and sanitize `<` to `\u003c`:

```tsx
// components/seo/json-ld.tsx
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}
```
- **On `/` (`app/page.tsx`):**
  - `Organization` (`name: "HOA Bud"`, `url: "https://hoabud.com"`, `logo`, `sameAs: [LinkedIn, YouTube]`)
  - `SoftwareApplication` (`applicationCategory: "BusinessApplication"`, `operatingSystem: "Web"`, `offers` mapped dynamically from `PLANS` in `lib/billing/plans.ts` (`$49`, `$149`, `$399`) so prices never drift out of sync!)
  - `FAQPage` mapped dynamically from `FAQ_ITEMS` (or shared constant).
- **On `/blog/[slug]`, `/compliance/[state]`, `/for/[pms]`, `/templates/[slug]`:**
  - `Article` / `TechArticle` (`headline`, `datePublished`, `dateModified`, `author`, `reviewedBy` when attorney-reviewed, `publisher`) + `BreadcrumbList` + `FAQPage` (matching visible Q&As on the page).
- **On `/tools/*` and `/demo`:**
  - `WebApplication` (`offers: { price: "0", priceCurrency: "USD" }`, `featureList`) + `HowTo`.

---

### 5. Internal Linking & Conversion Plumbing (Content → `/demo` → `/signup`)

Every article, template, compliance hub, and tool must pass visitors into a **zero-friction conversion corridor**:
1. **Context-Aware `/demo?q=...` Links:** Every page ends and mid-breaks with a bold callout card featuring `<Bud mood="found" />` and a pre-filled demo CTA: e.g., on `/templates/hoa-trailer-parking-notice`, the button links to `/demo?q=Can+a+homeowner+park+a+boat+trailer+in+the+driveway&doc=magnolia-ccrs`. When `/demo` loads, it automatically runs or opens that question side-by-side against Magnolia Creek's scanned PDF with Page 14 highlighted in `#FEF08A`!
2. **Hub-and-Spoke Mesh:** Every `/compliance/florida` hub links to its Florida templates (`/templates/fl-hb1203-records-checklist`), FL video teardowns (`/blog/1987-florida-scanned-ccr-test`), and `/tools/ccr-ocr-checker`. Every `/for/[pms]` page links to `/compare/vantaca-hoai-alternative` and `/tools/cam-roi-calculator`.
3. **Header/Footer Wiring:** Add concise top-level navigation links in `PublicFooter` (`components/landing/bold-landing.tsx`) to `/demo`, `/tools/ccr-ocr-checker`, `/resources`, `/blog`, and `/security` — keeping the primary hero uncluttered for paid/outbound landing traffic while giving search crawlers shallow 1-click crawl depth to every hub.

---

### 6. Automated Quality Gates (Preventing Accidental Thin/Spam Publishing)

Before any programmatic or editorial batch ships, enforce a **Content Quality Gate script** (`scripts/check-content-quality.ts`, wired into CI alongside `npm run check`):
1. **Uniqueness / Shingle Similarity Gate:** Compare 5-gram text similarity across every pair of pages inside `/for/*`, `/compliance/*`, and `/templates/*`. **Hard fail build (or auto-set `noindex: true`) if pairwise body similarity exceeds 40%** (preventing "city/state swap" cookie-cutter spam).
2. **Substantive Data Gate:**
   - `/for/[pms]` must have ≥ 600 unique words + verified PMS comparison rows + custom workflow steps.
   - `/compliance/[state]` must have ≥ 700 unique words + ≥ 3 verified statutory citations + records retention table + `reviewer` or verified source links.
   - `/templates/[slug]` must include a real downloadable `.docx` / copyable template body + sample governing-doc excerpt + UPL guardrail.
3. **UPL & Accuracy Linter:** Fail CI if public copy uses forbidden claims (*"legal advice"*, *"interprets the law for you"*, *"replaces your HOA attorney"*, or unverified competitor pricing claims without source/caveat).
4. **GEO Readiness Check:** Verify every page defines a 40–60 word `geoDirectAnswer`, ≥ 1 Markdown/HTML table or numbered list, ≥ 2 FAQ pairs, valid canonical URL, and matching JSON-LD schema.

---

## Part 4: Mini Video Series Strategy (Unfair Advantage Playbook)

Most B2B prop-tech software videos look like lifeless enterprise webinars: blue gradient slides, robotic stock music, and vague buzzwords. **HOA Bud has two visceral visual advantages that stop scrolls instantly:**

1. **Advantage A — Bud (`components/bud.tsx`):** A high-contrast, thick-inked neubrutalist house mascot with **11 animated CSS `steps(...)` expressions** (`idle` bob, `thinking` reading eyes + pulsing dots, `found` hop + yellow sparkles, `notfound` tilted head + `?`, `sleep` Zzzs, `oops` head-shake, `wink`, `shy`, `peek`). In a LinkedIn feed where **70%+ of B2B buyers watch muted**, Bud communicates emotion, honesty, and relief without needing a single spoken word.
2. **Advantage B — Ugly 1980s Scanned PDFs vs. 5-Second Highlighted Proof (`PdfViewer`):** Watching `Ctrl+F` fail with `0 of 0 matches` on a crooked, yellowed, photocopied 1987 CC&R PDF — then watching Bud flip to `found` and snap the exact clause open in marker yellow (`#FEF08A`) on page 14 — delivers an instant, unmistakable *"Oh, I deal with that every Tuesday"* gut punch.

---

### The 3 Repeatable Mini Video Series Formats

#### Series 1: *"5-Second Clause"* (Hero Product Proof — Screen + Bud Reaction)
- **Strategic Job:** Visceral "show, don't tell" proof that kills skepticism about ugly scans and AI accuracy. Converts CAM principals, Ops Directors, and cold outbound prospects.
- **Length & Aspect:** 30–45 seconds | Recorded in 16:9 or 4:5 (cropped cleanly for 9:16 Reels/Shorts + 1:1/4:5 LinkedIn).
- **Fixed 4-Beat Script Structure:**
  1. **0–4s (The Ctrl+F Failure Hook):** Split screen or tight zoom on a crooked 1987 scanned CC&R PDF. Red-ink/bold text overlay: `"Homeowner emails: Can I park a boat trailer in my driveway?"` Finger/cursor hits `Cmd+F` → `"trailer"` → **`0 of 0 matches`**. Bud in corner = `sleep` or `oops` mood.
  2. **4–14s (Upload & Question):** Drop the ugly PDF into HOA Bud (or open Magnolia Creek / public HOA workspace). Type the plain-English question. Bud shifts to `thinking` mood (eyes scanning left-right, `...` dots).
  3. **14–28s (The 5-Second Highlight Payoff):** Bud hops into `found` mood (yellow sparkles!). Click citation `[S1]` → split-pane `PdfViewer` snaps directly to **Page 14** and sweeps marker yellow `#FEF08A` across *"Section 7.3: forty-eight (48) consecutive hours."*
  4. **28–38s (Boundary + CTA):** Quick flash of the `"Not in your documents"` guardrail (`notfound` Bud) + bold end card: `"Test your ugliest 1980s scan free at hoabud.com/tools/ccr-ocr-checker"` (or `/demo`).
- **5 Exact Episode Titles & Hooks:**
  1. **"Why Ctrl+F fails on 70% of 1980s HOA documents (and how Bud reads them in 5s)"** — *Hook:* `"Watch Cmd+F return ZERO results on a rule that's literally right here on page 14."`
  2. **"Boat trailer in the driveway? Let's test a crooked 1987 photocopy."** — *Hook:* `"Every HOA manager gets this email on Friday at 4:45 PM."`
  3. **"The 2-page 2023 Amendment that quietly broke a 90-page CC&R"** — *Hook:* `"If you only checked the 1998 Declaration, you just sent an illegal fine notice."`
  4. **"What happens when you ask Bud a rule that ISN'T in the PDF?"** — *Hook:* `"Watch ChatGPT guess vs. what Bud does when a pool policy is missing."` (Showcase `notfound` mood!)
  5. **"From homeowner email to cited reply draft in 22 seconds"** — *Hook:* `"Stop rewriting the same pet-limit paragraph 14 times a week."`

#### Series 2: *"Ask Bud (Without Getting Sued)"* (Mascot Personality + CAM Ops / UPL / Anti-Hallucination)
- **Strategic Job:** Differentiation & trust-building. Directly answers *"Why not just use ChatGPT or NotebookLM?"* and neutralizes **Unauthorized Practice of Law (UPL)** paranoia among CAMs and HOA attorneys.
- **Length & Aspect:** 40–60 seconds | Storyboarded around Bud + bold comic/paper cards (`#FAF8F4`, `#152232`, `#FEF08A`) + quick product flashes.
- **Fixed 4-Beat Script Structure:**
  1. **0–5s (Relatable Nightmare Hook):** Bold card + Bud reaction (`oops` shaking or `shy` squinting). e.g., `"Your new admin just used ChatGPT to answer a fine-notice question..."`
  2. **5–20s (The Trap Visualized):** Show why generic AI breaks at portfolio scale (wrong community uploaded into one ChatGPT thread, hallucinated statute, no split-pane page verification, UPL warning).
  3. **20–45s (Bud's 3 Rules — From `BoldLanding`):** Cut to Bud's `Three things I won't do` (`Guess`, `Play lawyer`, `Train on your docs`) with quick clips of isolated workspaces (`Magnolia Creek` vs `Harbor Point` vs `Cedar Ridge`) and the exact verbatim quote block.
  4. **45–55s (Warm CTA):** Bud `wink` → `"Never quote the wrong clause again. Try Magnolia Creek ungated at hoabud.com/demo."`
- **5 Exact Episode Titles & Hooks:**
  6. **"3 things HOA Bud refuses to do (Guess, Play Lawyer, Train on your PDFs)"** — *Hook:* `"If an AI tool answers HOA questions without showing the exact page, close the tab."`
  7. **"Why ChatGPT & NotebookLM break once you manage 15+ HOAs"** — *Hook:* `"Try keeping 40 communities, 200 scanned PDFs, and 6 staff straight in one ChatGPT sidebar."`
  8. **"Florida CAMs: Retrieval vs. Unauthorized Practice of Law (SC13-889 in 45 seconds)"** — *Hook:* `"Never ask AI 'Can we fine this homeowner?' Ask where the notice clause sits—then verify."`
  9. **"Day 1 as a new HOA admin assistant: 30 binders vs. 1 search bar"** — *Hook:* `"97% of CAM firms can't find enough managers. Here's how a $20/hr admin stops interrupting your senior CAMs."`
  10. **"Wait — can I paint my front door chartreuse? (Testing Bud on real weird rules)"** — *Hook:* `"The strangest real HOA rules we've found in public CC&Rs—and the exact page they live on."`

#### Series 3: *"Scan Roulette / Public CC&R Audit"* (Interactive Tool + Outbound Loom Crossover)
- **Strategic Job:** Double-duty growth engine! Every week you already record personalized 60-second outbound Looms for target Florida/Texas/Illinois CAM firms (`gtm-strategy.md` Channel #1). Whenever you audit a **publicly recorded county CC&R** or run an ugly scan through `/tools/ccr-ocr-checker`, you strip out any private/firm info and turn that exact recording into a 45-second social episode.
- **Length & Aspect:** 45–60 seconds | Fast-paced screen capture + live `/tools/ccr-ocr-checker` score + Bud reaction.
- **Fixed 4-Beat Script Structure:**
  1. **0–5s (The Roulette / Audit Hook):** Drop a real public 1970s/1980s county-recorded HOA PDF into `/tools/ccr-ocr-checker`. *"Let's see how much of this 64-page 1984 Florida Declaration is completely invisible to Ctrl+F."*
  2. **5–18s (The Audit Reveal):** Progress bar fills → **`89% Unsearchable Image Scan (57 of 64 pages)`**. Bud goes `oops`!
  3. **18–45s (The Rescue):** Upload into HOA Bud → ask 2 classic CAM questions (*"Rental waiting period?"*, *"Special assessment quorum?"*) → click `[S1]` → highlight snaps onto blurry typewritten scan. Bud swaps `thinking` → `found`.
  4. **45–55s (Interactive CTA):** *"Check your ugliest community PDF in 5 seconds — free, no signup at hoabud.com/tools/ccr-ocr-checker."*
- **5 Exact Episode Titles & Hooks:**
  11. **"Scan Roulette #1: Testing a 68-page 1982 Florida Condo Declaration"** — *Hook:* `"57 pages of pure fax static. Let's see if Ctrl+F finds a single word."`
  12. **"Florida HB 1203 / HB 1021 Check: Are your uploaded HOA records actually searchable?"** — *Hook:* `"Putting a scanned 1991 PDF on your portal checks a legal box—until owners and staff try to search it."`
  13. **"Scan Roulette #2: Handwritten margin notes + rotated pages from 1993"** — *Hook:* `"Wait until you see page 29 of this Texas POA Declaration—someone scanned it sideways."`
  14. **"How fast can we find the roof vs. owner plumbing line in a 110-page condo doc?"** — *Hook:* `"A reserve analyst or CAM gets asked 'who pays for this leak?' twice a week."`
  15. **"Send me your ugliest HOA PDF (if Bud fails to read it, I'll tell you live)"** — *Hook:* `"Drop a link or upload your worst scan at hoabud.com/tools/ccr-ocr-checker—let's try to break it."`

*(15 ready-to-shoot episode concepts across 3 repeatable formats.)*

---

### Solo-Founder Production Stack (2 Hours / Week Total)

Do **not** buy studio gear, hire an agency, or learn After Effects. Use the SVG mascot and UI you already built:

| Component | Recommended Tool | Cost | Why It Works for HOA Bud |
| :--- | :--- | :---: | :--- |
| **Bud Animation Capture** | Simple local `/internal/bud-stage` React route (or static HTML preview) rendering `<Bud mood={...} />` + speech bubbles on `#FAF8F4` cream paper at 2× zoom | **$0** | Reuses `components/bud.tsx` + `app/globals.css` directly! Gives crisp, pixel-sharp stop-motion frames in Bold Buddy colors with zero designer bottleneck. |
| **Screen Recording** | **Screen Studio** (macOS) or **OBS Studio** (free) + **Loom** (outbound) | **$0–$29/mo** (or $229 once) | Screen Studio adds automatic smooth zoom onto `[S1]` citation clicks and `#FEF08A` highlighted text — huge visual polish for 5 minutes of effort. |
| **Editing & Sound-Off Captions** | **CapCut Desktop** or **Descript** | **$0–$24/mo** | Export one 16:9 or 4:5 master, apply Bold Buddy caption template (`Archivo` ExtraBold, `#152232` text on `#FEF08A` yellow pill), crop cleanly to 9:16 + 1:1. |
| **Voiceover / Audio** | Founder's real mic (AirPods/USB mic) + optional light dry-paper Foley click sounds | **$0** | For B2B CAM principals, a calm, plain-spoken human voice beats synthetic AI voiceovers on trust — while punchy text overlays carry the 70%+ sound-off feed viewers. |

#### The Exact 2-Hour Weekly Batch Routine (e.g., Every Friday 9:00–11:00 AM)
- **0:00–0:30 (Prep):** Pick 3 real questions from the week's outbound Looms, demos, or `r/HOA` research; queue 1–2 public messy CC&R PDFs and set Bud moods for each beat.
- **0:30–1:15 (Record):** Record all 3 screen + Bud scenes back-to-back in Screen Studio/OBS (2 takes max per clip — perfection kills shipping!). Read the 4-beat voiceover scripts cleanly.
- **1:15–2:00 (Edit & Schedule):** Drop into CapCut/Descript template, auto-generate captions, inspect sound-off legibility on mobile, export `4:5` (LinkedIn) + `9:16` (Shorts/Reels/TikTok), write captions, schedule for Tuesday / Wednesday / Thursday mornings.

---

### Channel-by-Channel Distribution & Measurement Matrix

| Channel | Posting Cadence | Format & Aspect | Link Placement Rule (Crucial!) | Audience & Primary Goal |
| :--- | :---: | :--- | :--- | :--- |
| **LinkedIn (Founder Profile + HOA Bud Page)** | **3x / week** | Native `4:5` vertical or `1:1` square, burned-in captions | **NEVER put links in post body** (suppresses reach). Put `/demo` or `/tools/ccr-ocr-checker` in the **1st comment** or `"Visit my website"` profile link. | **#1 B2B CAM Channel.** Benchmarks show 81% of high-performing B2B video teams prioritize LinkedIn (1.5%–3.5% avg engagement; dark-social lift makes cold outbound replies jump!). Connect with 20 FL/TX/IL CAM principals/day so they see Bud in their feed while receiving your emails. |
| **YouTube Shorts + 1x/mo Horizontal Walkthrough** | **3x / wk Shorts** + **1–2x / mo 3-min video** | `9:16` (<55s) + `16:9` (2–4m search tutorials) | Link Shorts directly to the horizontal tutorial via YouTube `"Related Video"`, and pin `/demo` + `/tools/ccr-ocr-checker` in description + top comment. | **Compounding Search Asset.** Unlike LinkedIn's 48-hour feed decay, YouTube videos rank in Google Video carousels and YouTube Search for *"how to search scanned HOA CC&Rs"* or *"Florida HB 1203 documents"* for years. |
| **Cold-Email Looms & LinkedIn DMs** | **15–25 / week** (Whale CAMs) | 45–60s personalized Loom on **their** public CC&R | Animated GIF thumbnail linking directly to Loom + `/demo` P.S. | **Fastest Cash Bridge.** B2B outbound studies show personalized video lifts reply rates **2x–3x** and boosts multi-channel meeting conversion (~3.4% vs ~1.1% email-only), with sharp viewer drop-off past 45–60s. |
| **Facebook HOA Board & CAM Groups** | **2–3x / week comments** + Page shares | Answer questions natively; share clip **only** when admins allow or when asked | **Zero cold link-dropping** (instant ban). Answer genuinely first; share a non-gated Bud screenshot or offer the free OCR checker when someone complains about unreadable scans. | **Inbound `Board $49/mo` + Discovery.** Volunteer boards hang out here daily; high goodwill creates organic word-of-mouth referrals. |
| **TikTok & Instagram Reels** | **3x / week** (exact Shorts export) | `9:16` (<45s), punchier hook first 2s | Bio link (`hoabud.com/demo`) + visual domain watermark (`hoabud.com`). | **Zero-incremental-effort awareness + hook lab.** Tests which hooks (*"Weirdest 1987 CC&R clause"* vs *"Ctrl+F fail"*) earn highest 3-second retention before boosting/featuring on LinkedIn. |

---

## Part 5: Unified 30-Day Launch Calendar (Outbound + Video + Content + Tools)

*Assumes solo-founder capacity (~10–15 hrs/wk on growth alongside core launch/eval work from `gtm-strategy.md` & `Roadmap.md`), ensuring every video feeds the website and every outbound email has live proof behind it.*

| Week | Technical / Product / Content Ship | Video & Loom Production | Outbound & Distribution Execution | Weekly Success Check |
| :--- | :--- | :--- | :--- | :--- |
| **Week 1: Proof & Plumbing** | • Ship `app/robots.ts`, `app/sitemap.ts`, `metadataBase`, `opengraph-image.tsx`, JSON-LD (`Organization`, `SoftwareApplication`, `FAQPage`)<br>• Fill legal placeholders in `/terms` & `/privacy`; ship `/security`<br>• Build ungated `/demo` split-pane sandbox (`?q=` prefill support)<br>• Deploy `gtag`/PostHog + `"How did you hear about us?"` on `/signup` | • **2-hr Batch #1:** Shoot **Series 1 Ep 1–2** (*Ctrl+F fails on 1987 scan*, *Boat trailer 48h rule*) + **Series 2 Ep 6** (*3 things Bud won't do*)<br>• Record **15 personalized 45s Looms** on FL CAM firms' public CC&Rs | • Pull **FL DBPR CAB CSV**; filter 300 active non-Vantaca firms<br>• Warm secondary outbound domains<br>• Publish Videos #1–2 on LinkedIn + Shorts/Reels/TikTok<br>• Send first 15 whale Looms + 50 LinkedIn connects to FL CAM owners | • `/demo` live & tested mobile/desktop<br>• `sitemap.xml` & Rich Results validator green<br>• 15 Looms sent; ≥2–3 replies |
| **Week 2: Free Utility + First BOFU Hubs** | • Ship **`/tools/ccr-ocr-checker`** (100% client-side `pdfjs-dist` searchability audit)<br>• Publish **First 4 BOFU Pages:** `/compare/vantaca-hoai-alternative`, `/compare/chatgpt-projects-for-hoa`, `/for/cinc-systems`, `/for/buildium`<br>• Publish **Series 1 & 2** videos embedded inside matching BOFU pages | • **2-hr Batch #2:** Shoot **Series 3 Ep 11** (*Scan Roulette #1 testing `/tools/ccr-ocr-checker` live*), **Series 1 Ep 3** (*2023 Amendment trap*), **Series 2 Ep 7** (*Why ChatGPT breaks at 15+ HOAs*)<br>• Record **15 more whale Looms** | • Launch cold email Wave 1 (50/day on warmed inboxes) with P.S. linking `/tools/ccr-ocr-checker`<br>• Post Videos #3–5 across LinkedIn, Shorts, Reels, TikTok<br>• Share Scan Roulette #1 inside 2 friendly CAM LinkedIn threads | • Google Search Console & Bing Webmaster verified<br>• 1st organic/outbound visitors running `/tools/ccr-ocr-checker`<br>• 3–5 live CAM demos booked |
| **Week 3: FL Compliance + Templates** | • Ship **Resources Hub (`/resources`)**<br>• Publish **FL Compliance Hub (`/compliance/florida`)** + spokes `hb-1203-hoa-records`, `hb-1021-condo-records`, `cam-upl-sc13-889`<br>• Publish **First 4 Templates (`/templates/*`):** Violation Notice w/ Citation Block, ARC Denial, New Community Intake Checklist, FL HB 1203 Checklist | • **2-hr Batch #3:** Shoot **Series 3 Ep 12** (*HB 1203/1021 searchability test*), **Series 2 Ep 8** (*FL UPL SC13-889 in 45s*), **Series 1 Ep 4** (*Pool hours `notfound` refusal*)<br>• Shoot **1st 3-min YouTube horizontal tutorial** (*"Search Scanned Florida HOA Docs in 5 Seconds"*) | • Outreach to **10 FL HOA law firms & 5 CAM VA agencies** attaching the 45s SC13-889/UPL video + co-webinar pitch<br>• Post Videos #6–9; comment thoughtfully in 5 HOA Board / CAM Facebook groups (zero link spam) | • 2–3 paying founding CAM firms closed (`Portfolio` / `Firm` pilot)<br>• 1st law-firm or VA agency partner call booked |
| **Week 4: Benchmark Data + Month-1 Audit** | • Run `ccr-ocr-checker` script across 100 public FL/TX/CA county CC&Rs; publish **Original Benchmark Study** at `/blog/100-hoa-ccrs-ctrl-f-study`<br>• Publish **2 more ERP pages** (`/for/appfolio`, `/for/enumerate-tops`) + `/tools/cam-roi-calculator`<br>• Wire CI Content Quality Gate (`scripts/check-content-quality.ts`) | • **2-hr Batch #4:** Shoot **Series 1 Ep 5** (*Email reply in 22s*), **Series 2 Ep 9** (*New admin Day 1*), **Series 3 Ep 15** (*Send me your ugliest PDF challenge*)<br>• Convert benchmark stats into animated LinkedIn video/carousel | • Expand cold email list to **TX, IL, GA** (non-Vantaca Google Maps + state registries)<br>• Pitch original 100-CC&R study to `FLCAJ`, `HOA Leader`, and HOA podcasts/newsletters for **high-DR backlinks & GEO entity citations**<br>• Attend 1 local CAI mixer using `/demo` on phone | • **Day-30 Review:** Audit top-performing video hook, `/demo` → `/signup` conversion, GSC impressions, & Loom reply rate; double down on winning format in Month 2 |

---

## Part 6: Tracking & Attribution Setup (Without Vanity-Metric Traps)

In B2B SaaS, short-form video and GEO rarely show neat single-session Google Analytics attribution (CAM principals watch 2–3 LinkedIn clips, receive a cold email, search `"HOA Bud"`, test `/demo`, then sign up a week later). Track **four concrete metrics** starting Day 1:

1. **Self-Reported Attribution on `/signup`:** Single optional select + text field (`"How did you hear about HOA Bud?"`: *LinkedIn video / Cold email or Loom / Google or ChatGPT search / HOA attorney or partner / YouTube / Facebook group*). This catches 60%+ of "dark social" video influence that UTMs miss.
2. **UTM & Deep-Link Discipline:**
   - LinkedIn profile/comments → `?utm_source=linkedin&utm_medium=video&utm_campaign=s1_ep1`
   - YouTube Shorts/Search → `?utm_source=youtube&utm_medium=video&utm_campaign=yt_search`
   - Cold Looms → `?utm_source=outbound&utm_medium=loom`
3. **Interactive Funnel Events (PostHog / Analytics):**
   - `demo_question_asked` → `demo_citation_clicked` → `demo_to_signup_clicked`
   - `ocr_tool_pdf_scanned` (plus % image pages logged anonymously in aggregate for benchmark updates!) → `ocr_tool_to_signup_clicked`
   - `template_downloaded` → `template_demo_clicked`
4. **GEO / Search Share-of-Voice Monthly Spot-Check (15 mins/mo):**
   - Manually query ChatGPT Search, Perplexity, and Google for 10 target prompts (*"best AI tool for HOA management documents"*, *"Vantaca HOAi alternative for small CAM firms"*, *"how to search scanned HOA CC&Rs"*) and log whether `hoabud.com` is cited alongside your primary benchmark data.

---

## Sources & Grounding Notes

- **Repository Evidence (Verified `2026-12-15`):** `components/landing/bold-landing.tsx`, `components/bud.tsx`, `components/documents/pdf-viewer.tsx`, `components/chat/document-panel.tsx`, `lib/billing/plans.ts`, `lib/rag/prompt.ts`, `app/layout.tsx`, `app/globals.css`, `app/privacy/page.tsx`, `app/terms/page.tsx`, `next.config.js`, `proxy.ts`, `package.json`, `Roadmap.md`, `docs/research/gtm-strategy.md`, `docs/research/competitors-and-pricing.md`, and local Next.js 16 documentation in `node_modules/next/dist/docs/`.
- **Google Scaled Content Abuse & Spam Enforcement:** Google Search Spam Policies (March 2024 Scaled Content Abuse update and 2025–2026 SpamBrain updates targeting unedited AI batches, cookie-cutter pSEO templates, doorway clusters, and GEO manipulation).
- **AI Overviews & Zero-Click CTR Data:** SparkToro / Datos U.S. clickstream study (68.01% zero-click searches; <280 clicks per 1,000 searches); Ahrefs AI Overviews CTR studies (300k keywords: 34.5% → ~58% top-position organic CTR decline); Seer Interactive AIO R&D studies (up to 61% organic / 68% paid CTR compression on informational AIO queries; ~35% higher organic CTR when cited inside AIO); Pew Research Center user browsing study (8% organic click rate with AI summaries vs. 15% without).
- **GEO Citation Optimization:** Aggarwal et al. (Princeton University, Georgia Tech, Allen Institute for AI, IIT Delhi), *GEO: Generative Engine Optimization* (ACM SIGKDD 2024, GEO-bench 10k queries: 30%–40% overall visibility lift; +115.1% for #5-ranked sources via Statistics Addition, Authoritative Citations, Direct Quotations, and Fluency Optimization; keyword stuffing negatively impacts visibility).
- **B2B Video & Outbound Benchmarks:** Industry B2B SaaS video & multi-channel outbound aggregation reports (81% B2B LinkedIn video adoption; 1.5%–3.5% LinkedIn video engagement; 70%+ sound-off social feed consumption; personalized Loom/video cold touches yielding ~2x–3x reply lifts and ~3.4% multi-channel meeting rates vs ~1.1% email-only, with sharp drop-off after 45–60 seconds).
- **HOA Market & State Statutory Frameworks:** CAI *Community Association Fact Book* (2024–2025); Florida DBPR CAB registry; Florida **HB 1203** (Fla. Stat. Ch. 720, ≥100 parcels website mandate Jan 1, 2025) & **HB 1021** (Fla. Stat. Ch. 718, ≥25 condo units website/30-day upload/SIRS mandate Jan 1, 2026); *The Florida Bar re: Advisory Opinion – Activities of Community Association Managers* (Case No. **SC13-889**) & **Fla. Stat. § 454.23**; California Davis-Stirling Act (**Civil Code §§ 4000–6150**, **§ 4525** resale disclosures, **§§ 5200/5210** inspection/retention); Texas Property Code **Ch. 209** & **SB 1588** (**§ 209.004** TREC electronic management certificate filing at `hoa.texas.gov`).
- **Estimates Explicitly Marked as Estimates:** Projected monthly search volume tiers, target page expansion counts (`50 → 300+`), 2-hour weekly production batch timings, and Day-30 pipeline/demo targets are directional planning hypotheses to be validated via Google Search Console, PostHog, and outbound CRM telemetry in Weeks 1–4.
