# HOA Bud — Go-to-Market, SEO & First-Customers Strategy (Skeptical Advisor Plan)

**Prepared for:** Founder, HOA Bud (`hoabud.com`)  
**Date:** December 2026  
**Horizon:** 90-Day Solo-Founder Execution Plan  
**Status:** Pre-launch, pre-revenue (audited against `feat/v2-rebuild`)

---

## Executive Verdict & The 5 Biggest Disagreements with the Obvious Plan

HOA Bud has genuinely clean engineering: tenant-isolated Postgres/pgvector RLS, direct-to-storage PDF uploads, OCR for scanned pages, forced-retrieval tool calling, and a slick split-pane PDF citation viewer (`components/chat/document-panel.tsx`). **That is not why it could fail.** It could fail because the *obvious* GTM plan — *"launch a freemium 'chat with your HOA docs' app, write 50 state HOA law SEO pages, post on Reddit, sell to self-managed boards, and try to beat HOAi"* — walks straight into five structural traps.

Here are the **5 biggest disagreements** with the obvious plan:

1. **Disagreement #1 — "Beating HOAi" is the wrong goal (and fighting Vantaca head-on is suicide).**  
   Vantaca acquired YC-backed HOAi in November 2024 and raised **$300M+ at a $1.25B–$1.3B valuation in October 2025** (Cove Hill Partners / JMI Equity) to turn HOAi into an *autonomous agentic ERP workforce* embedded inside Vantaca's accounting, banking, voice-agent, and action-item engine ([PR Newswire / Vantaca](https://www.vantaca.com), [SiliconANGLE](https://siliconangle.com)). HOAi is not a standalone "chat with CC&Rs" tool; it is locked inside Vantaca's ERP. Most of the **9,000–10,000 U.S. HOA management companies** do *not* run Vantaca — they run CINC, Enumerate/TOPS, Buildium, AppFolio, Caliber, or QuickBooks + shared drives, and migrating accounting ERPs takes 6–12 months. **Do not compete with Vantaca; win the non-Vantaca 80% as the 5-minute, ERP-agnostic governing-document intelligence layer.**

2. **Disagreement #2 — "Chat with your HOA PDFs" alone is a feature, not a defensible $150–$350/mo product.**  
   In 2026, tech-savvy managers and board members on `r/HOA` already upload CC&Rs to **Google NotebookLM (free, source-grounded, inline citations)** or **ChatGPT Plus ($20/mo)**. Dedicated vertical clones already exist (`AskMyHOA`, `HOA AI`, `HOALife`, `PropMIS`, `RealtyOps`). Pure Q&A is a vitamin. To charge real B2B money fast and resist churn, HOA Bud must cross two product bars inside 90 days:
   - **Accuracy moat:** Document hierarchy & effective-date awareness (`Amendment 2023` overrides `CC&Rs 1998` — already an open gap in `Roadmap.md`) plus passage-level highlighting (currently promised in `CitationProof` on the homepage, not yet built in the PDF viewer).
   - **Workflow output moat:** One-click **"Draft resident email / board summary / violation-notice copy with exact cited clause"** (strictly human-reviewed, never auto-sent). Managers spend 20+ hours/week in their inbox ([FCAR / industry surveys](https://www.caionline.org)); cutting inbox + junior-staff training time pays for the product in week one.

3. **Disagreement #3 — Self-managed HOA boards are a trap as your first buyer; sell to independent boutique CAM firms (10–75 communities) first.**  
   Self-managed boards represent ~35% of the ~373,000 U.S. associations (~130,000 communities) ([CAI 2025 Fact Book](https://www.caionline.org)), which makes them look tempting on paper. In reality, they are a solo-founder revenue graveyard:
   - Volunteer boards meet monthly/quarterly and must **vote by committee** to approve even a $39/mo software line item.
   - Boards rotate every 1–2 years (high involuntary churn when the tech-savvy treasurer leaves).
   - A single HOA only has 3–5 governing documents and asks 5–15 questions/month — meaning **HOA Bud's current Free plan (5 documents, 50 questions/mo forever) gives away the entire product to self-managed boards for $0.**
   - By contrast, an **independent CAM firm managing 10–75 associations** has a single decision-maker (Owner / Managing Principal), feels the rules-lookup pain *daily* across portfolios no human can memorize, suffers from a **71% CAM burnout rate and 97% executive-reported manager shortage** ([CAI/FCAR surveys](https://www.caionline.org)), and can swipe a corporate card for **$149–$349/mo** on a 20-minute demo. One closed CAM firm equals 5–10 self-managed boards in MRR with 1/10th the support drag.

4. **Disagreement #4 — Programmatic "State HOA Laws" SEO will not pay your bills in 2026 (especially inside 90 days).**  
   Ahrefs' early-2026 study (300,000 keywords) found **Google AI Overviews cut #1 organic CTR by 58%**; Pew Research found users click an organic link only **8% of the time** when an AI summary appears vs. 15% without; and **88%–91% of AI Overviews trigger on informational queries** ([Ahrefs](https://ahrefs.com), [Pew Research](https://www.pewresearch.org), [Seer Interactive](https://www.seerinteractive.com)). Worse, people Googling *"Florida HOA laws"* or *"can my HOA fine me"* are overwhelmingly **angry homeowners fighting their board**, not CAM company owners buying B2B SaaS — and entrenched giants (`Nolo`, `Hopb.co`, `Davis-Stirling.com`, `PayHOA`, `Condo Control`) already own page one. Cap SEO at **15%–20% of solo-founder time** in Days 1–90 and focus strictly on **bottom-of-funnel B2B comparison pages, compliance-trigger pages (FL HB 1203/1021), and interactive free tools AI Overviews cannot replicate.**

5. **Disagreement #5 — Your current funnel and legal surface are silently leaking conversions and creating real risk.**  
   Auditing the actual repository revealed four immediate blockers before spending a single dollar or hour on traffic:
   - **Broken CTAs:** Every `"Start free"` button in `components/blocks/hero-15.tsx`, `pricing-1.tsx`, `comparison-6.tsx`, `cta-1.tsx`, and `footer-1.tsx` links to **`/login`** ("Welcome back") instead of `/signup`, and submitting a question in the hero dumps cold visitors into a login screen before showing a live result.
   - **Pricing vacuum:** `pricing-1.tsx` displays `"Set at launch"` and gives away 5 docs / 50 questions forever on Free, while offering a single flat "Starter" tier of 500 docs / 5,000 questions that under-monetizes larger CAM firms.
   - **Missing legal/privacy floor:** `footer-1.tsx` has **no Terms of Service, no Privacy Policy, no AI Subprocessor/Data-Handling page**, and the upload flow lacks a PII/privileged-document guardrail.
   - **UPL landmine:** Under *The Florida Bar re: Advisory Opinion – Activities of Community Association Managers* (SC13-889) and **Fla. Stat. § 454.23**, unlicensed legal interpretation or covenant drafting by a CAM is a **third-degree felony** ([Florida Bar / Kelley Grant Law](https://www.kelleygrantlaw.com)). If HOA Bud sounds like an "AI HOA lawyer," HOA attorneys will tell every board and CAM firm to ban it.

---

## 1. ICP & Beachhead Strategy

### Market Reality Check (CAI 2024–2025 Fact Book)
- **Total U.S. Community Associations:** ~369,000 (2024) to **373,000** (2025), housing ~78.1M residents across ~29.6M units (~58–63% HOAs, 35–40% condos, 2–4% co-ops) ([CAI Fact Book 2024–2025](https://www.caionline.org)).
- **Management Split:** ~**65%** professionally managed (~242,000 associations) vs. ~**35%** self-managed (~130,000 associations).
- **Management Companies:** **9,000–10,000** U.S. community association management firms (highly fragmented despite PE roll-ups).
- **Top 5 States by Association Count:** California (~51.7k–52.3k), **Florida (~50.1k–50.6k)**, Texas (~22.9k–23.5k), Illinois (~19.8k), North Carolina (~15.1k) — CA + FL alone exceed 25% of the entire U.S. market ([CAI Fact Book](https://www.caionline.org)).
- **Manager Workload:** The modal full-time CAM manages **8–10 communities** (~35% of firms), with ~20% managing 11–13 and ~17% managing 14+ ([FCAR surveys](https://www.caionline.org)). Management fees run **$10–$50/unit/month** or **$1,500–$5,000/month** per community — meaning a 25-community firm grosses ~$45k–$125k/month and can trivially justify $149–$349/mo if it saves even 5 hours/week of CAM/admin labor.

### Primary Beachhead ICP (Days 1–90)

| Dimension | Exact Target Specification | Why This Wins Now |
| :--- | :--- | :--- |
| **Segment** | **Independent, locally owned Community Association Management (CAM) companies** | Single owner/principal approves spend on a call; daily multi-community lookup pain; high ACV ($149–$349/mo) & low churn once docs are uploaded. |
| **Firm Size** | **10 to 75 associations managed** (2–15 total staff: principal + 1–8 CAMs + 1–4 admin assistants/VAs) | Large enough that *nobody* remembers every CC&R rule and onboarding new staff is painful; small enough to have **zero IT procurement committee** and not be locked into Vantaca enterprise contracts. |
| **Current Tech Stack** | Running **CINC, Enumerate/TOPS, Buildium, AppFolio, Caliber, Village Management, or QuickBooks + SharePoint/Google Drive** (specifically **NOT** Vantaca + HOAi) | Actively seeing Vantaca/HOAi marketing at CAI events and feeling FOMO, but terrified of a 9-month accounting ERP migration. |
| **Geography (Phase 1)** | **Florida first** (South FL, Tampa Bay, Orlando, Jacksonville, SWFL), then **Illinois & Georgia** (licensed states) + **Texas** (huge SMB CAM base) | **Florida is the single best beachhead in America:** (1) ~50,600 associations (#2 in US); (2) **Free official bulk CSV of every licensed CAB firm and CAM** from Florida DBPR (`myfloridalicense.com/sto/file_download/cam.asp`); (3) **HB 1203** (HOAs ≥100 parcels, Jan 1, 2025) and **HB 1021** (Condos ≥25 units, Jan 1, 2026) just forced every FL firm to digitize and wrangle massive piles of governing documents, minutes, and SIRS reports ([FL Statutes Ch. 718 / 720](https://www.flsenate.gov)). |
| **Buyer Title** | **Owner / President / Managing Principal** (10–35 HOAs) or **Director of Operations / VP of Management** (35–75 HOAs) | Controls P&L, feels the 97%-reported CAM hiring crunch directly, and buys tools that let a $20/hr admin assistant safely prep answers for a $75k/yr licensed CAM. |
| **Trigger Events** | Hiring a new CAM/admin assistant; onboarding a newly won community with 1980s scanned PDFs; dealing with FL HB 1203/1021 document clean-up; receiving angry board complaints about slow email response times. | Creates immediate, concrete urgency ("upload your worst 1985 scanned CC&R on our call and watch it work"). |

### Secondary Opportunistic Segment (Inbound Self-Serve Only — Zero Outbound Time)
- **Larger Self-Managed HOA/Condo Boards (75–300+ units)** with an annual budget >$150k, active architectural/violation workload, and a tech-forward Board President/Secretary who finds HOA Bud via search, tools, or referrals. Serve them with a clean **$39/mo Single-Community plan** (self-serve Stripe, zero sales calls).

### Who NOT to Target Yet (Explicit Anti-ICP for Days 1–90)
1. **National/PE-backed mega-firms (Associa, FirstService Residential, RealManage, CCMC, 200+ HOAs):** 9–18 month security/legal/procurement cycles, SOC 2 Type II mandatory on day one, building internal AI or already on Vantaca/custom stacks. They will burn 60 days of your life and say "circle back Q4."
2. **Current Vantaca + HOAi customers:** They are already paying for native ERP-integrated AI. Don't waste outbound touches trying to convince them to add a separate tab.
3. **Tiny self-managed HOAs (<50 units):** Too price-sensitive (baulking at $49/mo for full accounting like PayHOA/EasyHOA), low query frequency, board-vote friction, high officer-turnover churn.
4. **Individual homeowners & homebuyers (B2C):** Huge volume on Reddit/Google, tiny willingness to pay (one-time $9 curiosity, immediate cancel), high support burden, and **selling directly to angry homeowners actively alienates CAM firms and boards** (who view "homeowner AI" as arming litigious residents). *Exception: Only consider a separate consumer resale-packet analyzer brand if the B2B CAM thesis hits Day-90 kill criteria.*

### Recommended Pricing Architecture (Replace `"Set at launch"` Immediately)

Current `lib/billing/entitlements.ts` defaults (`Free: 5 docs / 50 Qs`, `Paid: 500 docs / 5,000 Qs`) cannibalize single-community buyers and leave huge money on the table with multi-community firms. Switch to **community + workspace scaling** (which matches how CAM firms already price and think):

| Tier | Price | Target | Limits | Unit Economics Check* |
| :--- | :--- | :--- | :--- | :--- |
| **14-Day Free Trial** *(replace Free Forever)* | **$0 for 14 days** (no card) | Evaluation for any buyer | Up to **3 communities**, **25 docs**, **100 questions**, full OCR + side-by-side citations | Max trial COGS ~$1–$3 (Mistral OCR ~$2–4/1k pages + `gpt-4.1-mini`). Eliminates eternal free-riders while letting a CAM test 3 real communities. |
| **Single Community** | **$39/mo** ($390/yr) | Inbound self-managed boards | 1 community, 30 docs, 300 Qs/mo, up to 5 board seats | COGS ~$1–$3/mo → **>90% gross margin**. Under PayHOA ($49–$54/mo) & EasyHOA ($49–$99/mo). |
| **Portfolio (Core Beachhead)** | **$149/mo** ($1,490/yr) | Small CAM firms (up to 15 HOAs) | 15 communities, 200 docs, 2,000 Qs/mo, 5 team seats | COGS ~$8–$18/mo → **~88–94% gross margin**. Less than **$10/community/mo** (less than 15 minutes of a CAM's time). |
| **Firm** | **$349/mo** ($3,490/yr) | Mid-sized CAM firms (up to 50 HOAs) | 50 communities, 750 docs, 6,000 Qs/mo, 15 team seats, priority OCR | COGS ~$25–$55/mo → **~84–92% gross margin**. **$7/community/mo**; pays for itself if it saves 1 admin 45 min/week. |
| **Scale** | **$699+/mo** (annual) | 50–150 HOA firms | 150 communities, custom limits, founder concierge upload | High-touch close once Firm tier proves out. |

*\*Based on `lib/env.ts` (`gpt-4.1-mini` + `text-embedding-3-small`) and `docs/ARCHITECTURE.md` (Mistral OCR at ~$2–$4 per 1,000 scanned pages; born-digital pages cost $0 for OCR).*  
**Founding Customer Offer (First 10 CAM Firms Only):** *"Upload up to 10 communities with me live; lock in 50% off Portfolio ($79/mo) or Firm ($175/mo) for 12 months in exchange for two 15-minute feedback calls and a quote if it works."* Never discount to $0 — unpaid pilots don't test willingness to pay.

---

## 2. Positioning, Pitch & Homepage Copy

### Competitive Landscape (Honest Teardown)

| Competitor | What They Actually Are | Pricing | Where They Beat HOA Bud | Where HOA Bud Wins |
| :--- | :--- | :--- | :--- | :--- |
| **Vantaca + HOAi** | $1.25B+ full ERP + agentic AI workforce (voice calls, AP invoices, action items) | Custom enterprise per-door | Deep system-of-record automation inside Vantaca | **Zero ERP migration.** Works alongside CINC, Buildium, AppFolio, Enumerate, or Drive in 5 minutes; transparent SMB pricing. |
| **AppFolio Realm-X / TownSq AI / HOALife** | Native AI add-ons inside broader PMS/violation/portal platforms | $199+/mo or unit minimums | Embedded in existing resident portal / violations workflow | Pure governing-doc depth (ugly scanned CC&R OCR, side-by-side page verification, cross-portfolio isolation) without changing PMS. |
| **AskMyHOA / HOA AI** | Standalone AI HOA document Q&A startups | Community-tiered / usage-based | Already live in market; resident-facing angle | Multi-community CAM workspace architecture (roles, strict per-property RLS), side-by-side PDF viewer, superior scanned-PDF OCR, and (once shipped) **CAM workflow drafting + amendment awareness**. |
| **Google NotebookLM** | **Free** Google AI research notebook with inline citations | **$0** (consumer) / Workspace | Free, great grounding, huge brand familiarity | **Breaks at portfolio scale:** No workspace-wide multi-community organization for 40 HOAs, no admin/member RBAC for a 10-person CAM team, messy consumer Google account sharing, no HOA-specific drafting/amendment hierarchy, hard for non-technical staff to maintain across 200+ scanned PDFs. |
| **ChatGPT Plus / Claude Projects** | General-purpose AI chat | $20–$30/user/mo | Everyone already knows the brand; flexible general drafting | **Wrong tool for compliance-grade lookup:** Hallucinates outside knowledge/generic HOA law, lacks persistent one-click split-pane PDF page verification, consumer accounts risk training/leaks if misconfigured, terrible at managing 30 isolated community folders across a team. |
| **Ctrl+F / Shared Drive** | Manual PDF search | $0 | Zero setup | Completely blind to scanned 1980s/1990s PDFs; searches one file at a time; misses amendments; zero institutional memory. |

### Positioning Statement
> **For** independent HOA management companies (10–75 communities) running CINC, Buildium, AppFolio, Enumerate, or shared drives, **HOA Bud** is the **ERP-agnostic governing-document intelligence workspace** that turns messy, scanned CC&Rs, bylaws, rules, and amendments into instant, page-verified answers and resident-ready reply drafts across every community you manage. **Unlike** Vantaca/HOAi, it requires zero accounting migration; **unlike** ChatGPT or NotebookLM, every community is isolated for your whole team, scanned PDFs are OCR'd automatically, and every claim opens the exact source PDF page side-by-side so managers verify before they reply.

### One-Line Pitch (By Context)
- **Cold email / LinkedIn:** *"HOA Bud lets your CAMs and admins answer any CC&R or rules question across 50 communities in 10 seconds—with the exact scanned PDF page open beside the answer—without switching your management software."*
- **Live conversation / CAI mixer:** *"We're like a shared, page-cited Ctrl+F on steroids for every HOA you manage—even the ugly 1987 scanned CC&Rs—so a new assistant can verify rules as fast as your 10-year senior CAM."*

### Critique of Current Landing Page (`app/page.tsx`, `hero-15.tsx`, `comparison-6.tsx`)
1. **Current Headline:** *"Answers from your HOA documents, cited to the page"* — Clear and honest, **but too generic/commodity**. It doesn't name the buyer (CAM firms managing many communities), doesn't name the painful artifact (1980s scanned CC&Rs + endless amendments), and doesn't quantify the outcome (faster resident replies & onboarding without ERP migration).
2. **Current Comparison Table (`comparison-6.tsx`):** Compares HOA Bud only against *"Searching PDFs by hand."* Every savvy prospect in late 2026 will silently ask **"Why not ChatGPT or NotebookLM?"** and **"Why not Vantaca?"** Add a crisp 3-column comparison: *Shared Drive & Ctrl+F* vs. *ChatGPT / NotebookLM* vs. *HOA Bud*.
3. **Current Proof Gap:** `citation-proof.tsx` shows highlighted text inside the PDF (`BlurHighlight`), while `Roadmap.md` admits passage highlighting is not built yet. Either ship passage highlighting in Weeks 1–3 or adjust the visual caption so demos never feel like a bait-and-switch.

### 5 Homepage Headline Options (Ranked)

1. **(Recommended — Sharpest B2B CAM Hook)**  
   **H1:** *Verify any HOA rule in 10 seconds—even in scanned 1980s CC&Rs.*  
   **Subhead:** *One workspace for every community your firm manages. Upload CC&Rs, bylaws, rules, and amendments; ask in plain English; click any citation to open the exact PDF page side-by-side—no ERP switch required.*
2. **(Operational Speed & Staffing Pain)**  
   **H1:** *Help every CAM and admin answer community rules like a 10-year veteran.*  
   **Subhead:** *Stop digging through shared drives or guessing across 30 different HOAs. HOA Bud searches every community's governing documents—scanned PDFs included—and links every claim to the exact page.*
3. **(Anti-Vantaca / ERP-Agnostic Angle)**  
   **H1:** *AI governing-document search for HOA firms—without switching your ERP.*  
   **Subhead:** *Keep CINC, Buildium, AppFolio, or Enumerate. Add page-cited CC&R answers across every community in your portfolio in five minutes.*
4. **(Trust & Risk-Reduction Angle — Great for FL/CA Licensed CAMs)**  
   **H1:** *Never quote the wrong CC&R clause to a homeowner or board again.*  
   **Subhead:** *Grounded strictly in each community's uploaded documents. Every claim cites the file and page so your team verifies the exact wording before hitting send.*
5. **(Cleanest Evolution of Current Copy — Works for Both CAMs & Boards)**  
   **H1:** *Every HOA rule across your portfolio, answered and cited to the page.*  
   **Subhead:** *Built for community association managers. OCR for scanned governing docs, isolated workspaces per community, and one-click PDF verification beside every answer.*

### Handling the 4 Inevitable Sales Objections
- **"Why don't we just use ChatGPT / Google NotebookLM?"**  
  *"Try managing 35 separate communities, 200 scanned PDFs, and 6 staff members in NotebookLM or ChatGPT. Someone uploads Community A's rules into Community B's chat, a junior assistant quotes a ChatGPT hallucination about generic HOA law, or an employee leaves with the Google account. HOA Bud isolates every community with team roles, refuses to use outside knowledge, OCRs scanned pages automatically, and opens the exact PDF page beside the answer so you verify in one click."*
- **"We're thinking about Vantaca / Our PMS says they're building AI."**  
  *"Switching your accounting ERP takes 6 to 12 months and disrupts every lockbox and board report. HOA Bud is month-to-month, costs less than $10 per community, and works today in 5 minutes—if your PMS ships something better next year, cancel in one click."*
- **"Our HOA attorney warned us about AI and Unauthorized Practice of Law (UPL)."**  
  *"Your attorney is 100% right—you should never let AI interpret law or draft amendments. HOA Bud is strictly a document retrieval and citation tool: it finds where your governing documents mention trailers or notice periods and opens that exact page so your CAM reads the clause themselves—or hands the exact page references to your attorney faster, saving the board billable research time."*
- **"Our governing docs are terrible 40-year-old scanned faxes."**  
  *"Send me your ugliest scanned CC&R PDF right now before our 15-minute call. I'll upload it live—you'll see it OCR'd and answering with clickable page citations before we hang up."*

---

## 3. Acquisition Channels Ranked (Days 1–90)

### Master Ranking Table

| Rank | Channel | Effort | Direct Cost | Speed to First $ | Expected Ceiling (90d) | Verdict |
| :---: | :--- | :---: | :---: | :---: | :---: | :--- |
| **#1** | **Targeted Outbound: FL DBPR State CAM/CAB Registry + Google Maps + Personalized Scanned-CC&R Loom Teardowns** | High (2–3 hrs/day) | **$100–$250/mo** (enrichment + sending domains) | **2–4 weeks** | 5–12 paying CAM firms ($750–$3,000 MRR) | **PRIMARY ENGINE.** Free official state database of exact ICP; fast feedback loop; high ACV. |
| **#2** | **B2B Channel Partnerships: Regional HOA Law Firms, Reserve-Study Firms & CAM Virtual-Admin Agencies** | Medium (5 hrs/wk) | **$0** (rev-share / free partner sandbox) | **4–8 weeks** | 3–8 firms via warm intros (highest close rate, ~30–50%) | **HIGHEST-TRUST LEVER.** Turns compliance gatekeepers (attorneys) and CAM ops helpers (VA agencies) into warm referrers. |
| **#3** | **Product-Led Free Tool + Ungated Interactive Demo Sandbox + LinkedIn/BOFU SEO Distribution** | Medium (1–2 wks build, then 3 hrs/wk) | **$0–$50/mo** | **3–8 weeks** (via outbound/LinkedIn share); **4–9 mos** (SEO) | 100–300 qualified trials; 3–10 conversions | **CONVERSION MULTIPLIER.** Fixes cold-traffic skepticism and fuels outbound + LinkedIn + organic links. |
| **#4** | **Local CAI Chapter Attendance (FL/TX/IL Mixers & Luncheons — Attend, Don't Buy Booths)** | Low-Med (1–2 events/mo) | **$50–$200/event** (or $450–$700/yr Business Partner) | **3–6 weeks** | 2–5 high-trust local firms | **HIGH ROI IF LOCAL.** Skip $1,900–$2,200 expo booths until $5k+ MRR; walk the room & buy coffee for principals instead. |
| **#5** | **LinkedIn Founder Content + Commenting on CAM Leaders & CAI Posts** | Low-Med (30 min/day) | **$0** | **4–8 weeks** | Supports outbound reply rates (+30–50% lift when prospects check your profile) | **TRUST BACKSTOP.** Makes cold emails convert because you look like a real domain expert, not an anonymous AI wrapper. |
| **#6** | **Facebook Groups (CAM Professionals & HOA Board Groups)** | Low-Med | **$0** | **4–8 weeks** | 1–5 small conversions (mostly self-managed boards) | **SECONDARY.** Helpful for customer discovery & Single-Community ($39/mo) leads; strict anti-spam moderation. |
| **#7** | **Reddit (`r/HOA`, `r/fuckHOA`, `r/PropertyManagement`)** | Low | **$0** | **Slow / Unreliable** | Mostly homeowners; high ban risk on promo | **RESEARCH ONLY, NOT A SALES CHANNEL.** `r/HOA` skews heavily homeowner/anti-HOA; self-promotion gets deleted/flamed. Mine it for objections & content ideas only. |
| **#8** | **BiggerPockets Forums** | Low | **$0** | **Very Slow** | Near zero for CAM firms | **SKIP FOR 90 DAYS.** Dominated by single-family/multifamily rental investors, not community association managers. |
| **#9** | **HOA Insurance Brokers & HOA CPAs/Bookkeepers** | Medium | **$0** | **8–16 weeks** | Low velocity | **DEFER TO MONTH 4+.** Unlike attorneys & VA agencies, insurance/CPAs rarely touch CC&R rule enforcement day-to-day. |
| **#10** | **National CAI Annual Conference / Paid Trade Show Booths** | High | **$3,000–$8,000+** (booth + travel + Wi-Fi + badges) | **Slow** | Poor ROI pre-PMF | **HARD SKIP IN DAYS 1–90.** Local booths cost $700–$2,200 + add-ons ([CAI chapters](https://www.cai-illinois.org)); national booths burn runway before pricing/product are validated. |

---

### Deep Playbook for the Top 3 Channels

#### Channel #1: Precision Outbound to Licensed Independent CAM Firms (The 90-Day Cash Engine)
**Why this is #1:** You do not need to guess who your buyers are. Four major HOA states legally license CAMs/management firms and publish **free public registries**, led by Florida:
- **Florida DBPR Bulk CSV Download (Free):** `https://www.myfloridalicense.com/sto/file_download/cam.asp` — Contains every active **CAB** (Community Association Management Firm) and individual **CAM**, with DBA name, address, county, license date, and status ([Florida DBPR](https://www.myfloridalicense.com/sto/file_download/cam.asp)).
- **Secondary State Registries:** Illinois IDFPR (`idfpr.illinois.gov`), Nevada NRED (`red.nv.gov`), Georgia GREC (`grec.state.ga.us`), Virginia DPOR (CICM).
- **Google Maps + Website Scraping Supplement (for TX, CA, NC, AZ):** Scrape `"HOA management company [metro]"` via Outscraper/Apify ($20–$40), pull company websites, and detect their resident portal login link (`vantaca.net` = **EXCLUDE**, `cincwebaxis.com` / `appfolio.com` / `managebuilding.com` / `enumerate` / `townsq` = **PRIORITY TARGET**!).

**Concrete First Steps (Execute in Weeks 1–2):**
1. Download the Florida DBPR CAB Licensee CSV and filter to **Active CAB firms** in South FL, Tampa Bay, Orlando, and Jacksonville (~1,500–2,500 firms).
2. Enrich top 400 independent firms (excluding Associa, FirstService, Leland, Castle, KWPMC, and anyone linking to `vantaca.net` on their site) using Apollo/Clay/Hunter (~$50–$100) to get the **Owner / President / Director of Operations** email + LinkedIn URL + estimated portfolio size (look at their website's "Communities We Manage" or review count: 10–100 Google reviews usually maps to 10–75 communities).
3. **Warm up 2 secondary sending domains** (e.g., `tryhoabud.com`, `gethoabud.com`) via Resend/Instantly/Smartlead with SPF/DKIM/DMARC (14-day warmup, max 25–30 emails/day per inbox). Never cold-email from `hoabud.com`.
4. **Run the "Ugly Scanned CC&R" Offer (Not a Generic SaaS Pitch):**
   - **Cold Email Template (Plain Text, <85 words):**
     > *Subject: Quick question on [Company Name]'s HOA governing docs*  
     > *Hi [First Name] — saw [Company Name] manages communities around [City] (noticed you're on [CINC / Buildium / AppFolio], not Vantaca).*  
     > *Quick question: when a homeowner emails asking about trailer parking or fine notice periods, are your CAMs/admins still Ctrl+F'ing scanned CC&R PDFs on a shared drive?*  
     > *We built HOA Bud — upload a community's CC&Rs + amendments (even 1980s scans) and get plain-English answers that open the exact cited PDF page side-by-side. Zero ERP migration.*  
     > *Reply with your ugliest scanned CC&R PDF (or any public one) and I'll send back a 60-second video of it indexed and answering 3 real questions.*  
     > *— [Founder Name]*
5. **Tier-1 Whale Personalization (Top 50 Firms):** Many FL HOA management websites publicly link sample/recorded CC&Rs or county clerk records. Grab one public CC&R from a community they manage, upload it to HOA Bud, record a **60-second Loom** asking *"What is the trailer/rental/fine notice rule?"* and clicking the citation to pop open the exact scanned page, and send that Loom via email + LinkedIn DM. Expect **15%–25% reply rates** on personalized Looms vs. 2%–4% on plain cold email.

#### Channel #2: Trusted-Advisor Partnerships (HOA Attorneys, VA Agencies & Reserve-Study Firms)
**Why this is #2:** HOA management is a paranoid, relationship-driven industry. Cold emails get 3% replies; an email saying *"Our HOA attorney / ops consultant told us to look at this"* gets a **40%+ meeting rate**.

**Three Exact Partner Types (Ranked by Speed):**
1. **CAM Virtual Assistant / Remote Admin Staffing Agencies (Fastest — Weeks 2–6):**  
   Remember FCAR's data: 97% of CAM firms face a staffing shortage, so boutique firms increasingly hire HOA-specialized VA/admin agencies (e.g., Virtual Admins / CAM admin shops) to triage resident emails. **Pitch to agency founder:** *"Give HOA Bud to your admins at zero cost for 60 days — it makes a newly placed remote admin answer CC&R questions accurately on Day 1 with verifiable page citations, cutting client churn for your agency. Offer 20% recurring rev-share for every client firm that subscribes."*
2. **Regional HOA Law Firms (Highest Credibility — Weeks 3–10):**  
   Solo/boutique HOA attorneys (3–25 lawyers in FL, TX, IL, CA) **hate** unpaid/low-value 5-minute emails from CAMs asking *"Where in the CC&Rs does it mention fence height?"* AND they are terrified of CAMs using raw ChatGPT to commit UPL. **Pitch:** *"HOA Bud never gives legal advice — it strictly retrieves the exact governing-doc page and flags when an amendment conflicts or when counsel is needed. Partner with us: we'll co-host a 30-minute free CE/lunch-and-learn for your management-company clients on 'Safe AI & UPL Guardrails for Florida CAMs (SC13-889)' — you teach the law, we show a 5-minute demo of citation-verified document lookup."* **This turns your scariest legal threat into your strongest acquisition channel.**
3. **Reserve-Study Firms & Condo Engineering Consultants (Medium Speed — Weeks 6–12):**  
   Especially in Florida (post-Surfside SIRS & milestone inspection mandates under HB 1021), reserve analysts constantly review declarations/bylaws to determine HOA vs. owner maintenance responsibility (roofs, balconies, plumbing stacks). Pitch a **free Analyst Workspace** so they can search governing docs faster during studies, with a co-branded referral link to the CAM firm afterward.

#### Channel #3: Product-Led Free Utility + Ungated Sandbox + LinkedIn Distribution
**Why this is #3:** Right now, a skeptical CAM visiting `hoabud.com` has to create an account, confirm email, create a workspace, create a community, find a PDF, upload it, and wait for OCR before seeing whether the citations actually work. Most bounce in 15 seconds.

**Concrete First Steps (Build in Weeks 2–4):**
1. **Ungated Live Demo Sandbox (`/demo` + hero embed):** Pre-load a realistic 4-document fictional HOA packet (including a **genuine scanned 1994 CC&R**, Bylaws, Rules, and a **2023 Amendment that contradicts the 1994 CC&Rs**!). Let any visitor click 3 preset questions or type 3 custom questions immediately and click `[S1]` to watch the split-pane PDF jump straight to page 14 — **zero signup required**.
2. **Free Tool Lead Magnet (`/tools/ccr-ocr-checker` — "Free HOA Governing Doc OCR & Searchability Audit"):**  
   - Visitor drops in any CC&R PDF (no signup required to start; processed ephemerally or deleted in 24h).
   - Tool outputs in 10 seconds: Total pages, **% of pages that are unsearchable image scans** (where Ctrl+F fails!), file size, detected sections, plus **3 free cited Q&A queries** right on their own document.
   - To save the community, ask more questions, or download the searchable OCR'd PDF, they enter email → 14-day trial.
   - **Distribution:** Share on LinkedIn, link inside cold-email P.S. lines, embed in BOFU comparison posts, and submit to CAI-adjacent newsletters (`FLCAJ`, `HOA Leader`, regional HOA law blogs).

---

## 4. SEO & AI-Search (GEO/AEO) Plan

### Brutally Honest Reality Check: SEO in Late 2026
1. **Google AI Overviews have broken classic informational SaaS SEO.** Ahrefs (early 2026) measured a **58% lower #1 CTR** when an AI Overview appears; Pew Research observed an **8% organic click rate** with AI summaries vs. 15% without; Seer Interactive documented up to **61% CTR compression** on informational terms, with **88%–91% of AIOs triggering on informational queries** ([Ahrefs](https://ahrefs.com), [Pew Research](https://www.pewresearch.org), [Seer Interactive](https://www.seerinteractive.com)).
2. **Exception that still converts:** Seer Interactive found that **brands cited inside the AI Overview see ~35% higher organic CTR**, and **commercial/comparison/tool queries** trigger fewer zero-click answers because users must click to evaluate software or run an interactive utility.
3. **Domain Reality:** `hoabud.com` starts near **DR 0** with zero content routes, no `sitemap.ts`, no `robots.ts`, no JSON-LD schema, and no OpenGraph metadata (`app/layout.tsx`). Expect **zero meaningful Google revenue in Days 1–90** from blog posts alone. Build SEO now as a **compounding Month 4–12 asset** (max 15–20% of weekly hours), NOT your Day-30 lifeline.

### Keyword Clusters (Prioritized by Commercial Intent & AIO Survival)

> **Data Integrity Note:** Exact paid-tool volumes (Ahrefs/Semrush API) were not queried live. Monthly U.S. search volumes below are **explicitly marked directional estimates** calibrated against documented niche dynamics (commercial HOA software head terms sit in the low-to-mid thousands/mo; state HOA law terms in thousands to tens of thousands/mo; long-tail AI/OCR queries in dozens to low hundreds/mo) ([Semrush / HOA SEO analyses](https://www.semrush.com)). Validate exact numbers in Google Search Console + a 1-month Ahrefs Starter ($29) check in Week 3 before scaling.

| Priority | Cluster | Example Target Keywords | Intent & Buyer | Est. US Vol/Mo *(Guess)* | Comp / KD | AIO Zero-Click Risk | Verdict |
| :---: | :--- | :--- | :--- | :---: | :---: | :---: | :--- |
| **P1 (Weeks 2–6)** | **AI HOA Software & Alternatives (BOFU)** | `AI for HOA management`, `Vantaca HOAi alternative`, `AI search HOA documents`, `HOA CC&R AI tool`, `ChatGPT for HOA governing documents`, `AskMyHOA alternative` | **Commercial / Buying** (CAM principals, ops directors) | 300–1,500 combined *(est.)* | Low–Med | **Low–Med** (buyers click to compare/try) | **BUILD FIRST.** Tiny volume, massive conversion rate (5%–15% trial rate). |
| **P1 (Weeks 3–8)** | **ERP Companion / Integration Pages (BOFU)** | `AI document search for CINC Systems`, `AI for Buildium HOA`, `AppFolio HOA governing documents search`, `Enumerate TOPS AI add-on`, `NotebookLM vs HOA Bud` | **Commercial** (Exact non-Vantaca ICP!) | 100–600 combined *(est.)* | **Very Low** | **Low** | **HIGHEST-LEVERAGE PROGRAMMATIC PLAY.** Zero entrenched incumbents; directly backs outbound emails. |
| **P1 (Weeks 3–8)** | **Interactive Utility / OCR Pain (Tool Intent)** | `search scanned CC&Rs PDF`, `OCR HOA governing documents`, `how to search scanned HOA bylaws`, `make HOA CC&Rs searchable` | **Problem-Aware / Tool** (CAMs & boards holding a scan right now!) | 200–800 combined *(est.)* | **Low** | **Very Low** (AIO cannot OCR a user's PDF!) | **BUILD FREE TOOL HERE.** Highest signup intent per click. |
| **P2 (Weeks 6–12)** | **Manager Workflow Templates & Playbooks (MOFU)** | `HOA violation notice letter template with CC&R citation`, `HOA ARC denial letter template`, `new HOA community onboarding checklist for managers`, `HOA document hierarchy CC&Rs vs bylaws vs rules` | **Operational** (Active CAMs & boards) | 2,000–8,000 combined *(est.)* | Medium | **Med** (AIO gives text, but users still click downloadable DOCX/PDF + interactive tools) | **BUILD SELECTIVELY.** Gate DOCX/Google Doc packs or link directly into HOA Bud drafting workflow. |
| **P2 (Weeks 8–12)** | **High-Urgency Compliance Triggers (State-Specific)** | `Florida HB 1203 HOA website documents checklist`, `Florida HB 1021 condo official records portal requirements`, `Florida CAM UPL AI governing documents`, `Texas SB 1588 HOA management certificate records` | **Urgent Compliance** (FL/TX CAMs & boards) | 1,000–4,000 combined *(est.)* | Low–Med (newer 2024–2026 statutes) | **Med** | **GREAT BEACHHEAD CONTENT.** Directly aligns with FL outbound + attorney webinars. |
| **P3 (SKIP in 90d)** | **Generic 50-State HOA Laws & Homeowner Disputes** | `Florida HOA laws`, `California HOA rules`, `can my HOA fine me`, `what are CC&Rs`, `how to fight HOA violation` | **Consumer / Angry Homeowner** | 50,000–200,000+ *(est.)* | **Very High** (`Nolo`, `Hopb.co`, `Davis-Stirling`, state `.gov`) | **Extreme (58%+ CTR drop)** | **DO NOT BUILD IN DAYS 1–90.** Wrong audience, brutal DR competition, crushed by AI Overviews. |

### Programmatic SEO Strategy (What to Build vs. What to Kill)
- **KILL:** Thin AI-generated 50-state `"HOA Laws in [State]"` pages. Google's scaled-content spam policies + AI Overviews + Nolo/Hopb.co dominance will bury them, and any clicks you do get will be angry homeowners asking how to sue their HOA.
- **BUILD INSTEAD (Small, High-Signal Programmatic Sets — 20 to 30 pages total, hand-edited for real authority):**
  1. **10 "ERP Companion" Pages (`/for/[pms]`):** CINC Systems, Enumerate/TOPS, Buildium, AppFolio, Caliber, Village Management, PayHOA, TownSq, QuickBooks + Google Drive, SharePoint. Each page covers: what that ERP handles well, where its scanned-document search falls short, how a CAM team uses HOA Bud alongside it in 5 minutes, and a side-by-side comparison.
  2. **8 "Document-Type & Workflow" Pages (`/documents/[type]`):** CC&Rs, Bylaws, Rules & Regulations, Amendments & Resolutions, Architectural Guidelines (ARC/ARB), Board Meeting Minutes, Resale/Estoppel Packets, Reserve Studies & Maintenance Matrices. Each page includes a real sample Q&A + clickable demo link + downloadable checklist.
  3. **6 "Top-State CAM Compliance Hubs" (`/compliance/[state]`):** Start ONLY with the 6 states representing >45% of U.S. HOAs and/or CAM licensing: **Florida (Ch. 718/720, HB 1203/1021, SC13-889 UPL), California (Davis-Stirling), Texas (Ch. 209 / SB 1588), Illinois (IDFPR), Georgia (GREC), North Carolina.** Written strictly *for managers and boards* (official record retention, hierarchy of documents, UPL boundaries), NOT generic homeowner legal advice — and ideally co-reviewed by a partner HOA attorney for E-E-A-T authority!

### Technical SEO Checklist for Next.js 16 App Router (`hoabud.com`)
Auditing the actual repository (`app/layout.tsx`, `app/page.tsx`, `components/blocks/*`) revealed critical technical SEO gaps:
1. **Add `app/robots.ts` and `app/sitemap.ts`:** Explicitly allow `/` and public marketing/tool/template routes; **`Disallow` `/chat`, `/documents`, `/settings`, `/welcome`, `/invite`, `/api/`** so Google never wastes crawl budget on auth redirects.
2. **Fix Metadata & Canonical Structure (`app/layout.tsx`):**
   - Set `metadataBase: new URL("https://hoabud.com")` and canonical `alternates.canonical` on every public route.
   - Add full `openGraph` and `twitter` cards (using Next.js `opengraph-image.tsx` via `next/og` for crisp LinkedIn/email link previews when outbound prospects share `hoabud.com`!).
   - Move `title` to a template: `{ default: "HOA Bud — Page-Cited AI for HOA Governing Documents", template: "%s | HOA Bud" }`.
3. **Audit Client vs. Server Rendering on Marketing Pages:** Currently, `Hero15`, `ProblemBento`, `Features1`, `CitationProof`, `HowItWorks8`, `Comparison6`, `Pricing1`, `FAQ2`, `CTA1`, and `Footer1` are **all `"use client"`** components wrapped in `motion` animations (`initial={{ opacity: 0, y: 20 }}` on scroll). While Next.js SSRs initial HTML, heavy Framer/Motion opacity-0 traps hurt LCP and CLS. Keep static SEO pages (`/compare/*`, `/for/*`, `/compliance/*`, `/templates/*`) as **pure Server Components** with semantic HTML (`<article>`, `<table>`, `<dl>`, proper `<h1>`–`<h3>` hierarchy).
4. **Add JSON-LD Structured Data (Critical for Both Google & GEO/AI Citations):**
   - `SoftwareApplication` schema on `/` (name, applicationCategory: `BusinessApplication`, operatingSystem: `Web`, offers with real `$39`/`$149`/`$349` pricing — once prices are live!).
   - `FAQPage` schema on `/` (matching `FAQ2`) and on comparison/compliance pages.
   - `Organization` schema with `sameAs` links (LinkedIn company page, founder profile).
5. **Core Web Vitals & Media Optimization:** Convert `/assets/product-chat.png` (`1516×798` raw `<img>` in `hero-15.tsx`) to optimized WebP/AVIF via `next/image` with `priority` to keep mobile LCP < 2.0s.
6. **GEO / Answer Engine Optimization (Getting Cited by ChatGPT, Perplexity & Google AIO):**
   - Put a **40–60 word direct answer summary** at the top of every guide/comparison page.
   - Use clean Markdown/HTML comparison tables with specific numbers (pricing, state statutory citations like *Fla. Stat. § 720.303(4)*, file limits).
   - Publish original micro-data in Month 2 (e.g., *"We OCR'd 100 real Florida HOA CC&R packets: X% were unsearchable image scans and average length was Y pages"*) — original benchmarks are magnet bait for both backlinks and AI citations.

### Realistic SEO Timeline
- **Days 1–30 (Foundation):** Technical SEO fixes, live `/demo` sandbox, `/tools/ccr-ocr-checker`, 4 BOFU comparison/ERP pages, Google Search Console + Bing Webmaster Tools verified. **Expected organic traffic: <200 visits/mo; 0–1 organic customer.**
- **Days 31–90 (Early Indexing & Long-Tail Traction):** 10 ERP companion pages, 6 state CAM compliance hubs, 5 workflow templates, 5–10 natural backlinks from partner law firms / CAI guest posts / free tool shares. **Expected organic traffic: 400–1,500 visits/mo; 2–5 organic trials/wk; 1–3 organic customers.**
- **Months 4–12 (Compounding Moat):** Long-tail BOFU + tool pages hit top 5; citations appear in ChatGPT/Perplexity/Google AIO for `"HOA governing document AI"` and `"Vantaca HOAi alternative"`. **Expected organic traffic: 3,000–10,000 targeted visits/mo; 10–25+ new trials/wk.**

---

## 5. Activation & Conversion Funnel

### Codebase Funnel Audit — Fix These 6 Leaks BEFORE Driving Traffic

| # | Leak Found in Repo | Exact Location | Conversion Impact | Fix (Days 1–7) |
| :-: | :--- | :--- | :--- | :--- |
| 1 | **Every `"Start free"` CTA sends new visitors to `/login`** | `hero-15.tsx:41,117`, `pricing-1.tsx:95,134`, `comparison-6.tsx:216`, `cta-1.tsx:66`, `footer-1.tsx:33` | **Severe (-30% to -50% signup drop).** New users see *"Sign in — Welcome back"* and bounce. | Point all `"Start free"` / hero-submit CTAs to `/signup`. |
| 2 | **Hero input dumps cold visitors behind signup + email confirmation + workspace form + community form** | `hero-15.tsx:37-42`, `welcome/page.tsx`, `docs/EMAIL.md` | **4 gates before seeing 1 answer.** Kills impulse trials. | Route hero question to an **instant ungated sandbox** on a sample community, with a prominent banner: *"Now test this on your own CC&Rs — Free 14-day trial."* |
| 3 | **Email confirmation blocks immediate activation** | `Roadmap.md:15`, `docs/EMAIL.md:45` | 20%–35% of B2B corporate emails (Outlook/Mimecast/Proofpoint) delay or quarantine confirmation links. | Allow **immediate upload & first 5 questions** in a newly created workspace before email confirmation; require confirmed email ONLY to accept/send team invitations or upgrade. |
| 4 | **Pricing card says `"Set at launch"` + Free Forever (5 docs) cannibalizes single boards** | `pricing-1.tsx:87-120`, `lib/billing/entitlements.ts` | Destroys buying urgency & looks unfinished. | Publish real `$39 / $149 / $349` tiers; switch default to **14-day full-feature Portfolio Trial (3 communities, 25 docs, 100 Qs)**. |
| 5 | **Cold empty state after creating first community** | `components/documents/empty-states.tsx` | Users who don't have a CC&R PDF handy on their desktop close the tab and never return. | Add a 1-click **"Load sample HOA packet (with conflicting amendment)"** button right beside the drag-and-drop PDF uploader, plus **"Email PDFs later / drag multiple PDFs at once."** |
| 6 | **Missing "Copy cited answer for resident email" + UPL disclaimer inside chat** | `components/chat/`, `lib/rag/prompt.ts` | Users still manually rewrite answers into Outlook/CINC; legal-conscious CAMs hesitate. | Add a subtle **"Copy with citation"** button + **"Draft polite resident reply (for manager review)"** quick action + persistent subtle footer note *"Informational document lookup only — verify cited page before relying; not legal advice."* |

### Target Funnel Flow & Activation Definition
- **Target Path:** `Landing / Demo` → `Signup (<30s)` → `Create Workspace + Community 1 (single combined screen, not 2 steps!)` → `Upload 1+ real PDF (or sample)` → `Live OCR progress bar` → `Ask 1st real question` → `Click [S1] citation to open split-pane PDF` → **"Aha! Moment"**.
- **Activation Milestone (North Star Activation Event):** User uploads **≥1 real governing PDF (not sample)**, receives **≥3 cited answers**, AND **clicks ≥1 citation** within **48 hours of signup**.
- **Trial Structure:** **14-day full-access trial, no credit card upfront** (up to 3 communities, 25 docs, 100 Qs, up to 3 team invites). Why 14 days (not 7, not 30)? CAMs have weekly board-meeting rhythms — 7 days misses a board cycle; 30 days creates procrastination. If an activated user hasn't uploaded docs by Day 10, offer a 1-click **"Extend 7 days + 15-min live setup with founder."**

### Behavior-Triggered Onboarding Email Sequence (Resend)
HOA Bud already has Resend wired in `lib/email/index.ts` and `docs/EMAIL.md`. Add 7 lightweight transactional/lifecycle emails (plain-text founder style outperforms glossy HTML templates with CAMs on Outlook!):

| Timing / Trigger | Subject Line | Purpose & CTA |
| :--- | :--- | :--- |
| **T+0 min** (Signup) | `Quick start: upload your ugliest scanned CC&R` | Welcome from founder (replyable real email!), 60-sec Loom GIF of split-pane citations, direct link to upload 1st PDF. *"Reply with a PDF if you want me to set up your first 3 communities for you."* |
| **T+4 hours** *(if 0 docs uploaded)* | `Don't have a CC&R PDF handy?` | Acknowledge busy CAM schedule; link to 1-click sample HOA or invite them to forward a PDF to founder for white-glove upload. |
| **Instant** *(first real PDF finishes OCR/indexing)* | `Ready: [Document Name] ([N] pages indexed)` | Huge activation driver! Include 3 suggested test questions tailored to CC&Rs (parking/trailers, fine notice period, rental/pet rules) linking directly into `/chat`. |
| **Day 2** *(if activated)* | `How CAM firms use HOA Bud to train admin assistants` | Push **multi-seat virality** (biggest retention lever): *"Invite 1 admin or fellow CAM — they can search every community without messing up documents."* CTA: `/settings#team`. |
| **Day 5** *(active users)* | `Catching amendment conflicts before a homeowner does` | Teach uploading amendments alongside base CC&Rs; remind them how clicking `[S1]` opens the exact page beside the chat so they can verify before replying or emailing counsel. |
| **Day 8** *(personal founder check-in)* | `Quick check-in on [Workspace Name]` | Short 3-line plain text: *"Saw you've run [X] questions across [Y] communities. Anything missing or clunky before your team rolls this out?"* Drives demo calls and product insight. |
| **Day 12** *(2 days before trial ends)* | `Your HOA Bud trial wraps up in 2 days (summary inside)` | Show **personalized ROI receipt**: *"You indexed [X] pages and answered [Y] questions (~[Z] hours saved)."* Direct Stripe Checkout link (`Single $39` / `Portfolio $149` / `Firm $349`) + Founding 50%-off code if applicable. |

### Founder-Led 20-Minute Demo Call Script (For Outbound CAM Principals)
*Pre-call rule:* In the calendar confirmation (Cal.com/Calendly), ask: **"Attach 1 messy CC&R PDF (or tell me 1 community name) + 2 questions residents ask all the time."** Pre-upload it 10 minutes before the call—or upload it *live* so they see the speed.
1. **Minutes 0–3 — Discovery (Listen, don't pitch):** *"How many associations are you managing right now? What software are you on (CINC/Buildium/AppFolio)? When a new CAM or admin gets an email asking about rental caps or fence setbacks, what happens step by step?"*
2. **Minutes 3–12 — Live Magic on THEIR Document:** Screen-share their own ugly scanned CC&R inside HOA Bud. Ask their 2 real questions + 1 tricky question (e.g., *"What notice is required before fining?"* or a question *not* in the doc so they watch it say **"I don't know"** instead of hallucinating!). Click `[S1]` and let the split-pane PDF snap to the exact page. Pause and let them react.
3. **Minutes 12–16 — Workflow & UPL Positioning:** Show multi-community switching, admin/member roles, and explain *"It never uses outside HOA law and never gives legal advice—it gets your team to the exact page in 10 seconds so they verify or hand off cleanly to your attorney."*
4. **Minutes 16–20 — Direct Paid Pilot Close:** *"Portfolio covers up to 15 communities for $149/mo (or Firm up to 50 for $349/mo). For our first 10 Florida founding firms, I'm offering 50% off year one ($79 or $175/mo) plus I'll personally upload your first 10 communities' governing docs this week. Want to kick off a 14-day pilot on 3 communities today and put a 15-minute review on the calendar two weeks from now?"*

---

## 6. Metrics, Week-by-Week 90-Day Plan & Kill Criteria

### Core Funnel Metrics & 30 / 60 / 90-Day Targets

| Metric | How to Measure | Day 30 Target | Day 60 Target | Day 90 Target |
| :--- | :--- | :---: | :---: | :---: |
| **Targeted CAM Firms Contacted** | Outbound CRM (Attio/HubSpot Free/Sheet) | 250 | 700 | 1,200 |
| **Personalized Loom Teardowns Sent** | Loom + CRM | 30 | 75 | 120 |
| **Positive Reply Rate (Cold / Loom)** | Sending tool + manual tag | ≥3% / ≥15% | ≥4% / ≥18% | ≥4% / ≥20% |
| **Qualified CAM Demos Completed** | Cal.com | 10 | 28 | 50 |
| **Activated Workspaces** *(≥1 real PDF + ≥3 Qs + ≥1 citation click in 48h)* | Supabase SQL query / PostHog | 12 | 40 | 85 |
| **Activation Rate (Signup → Activated)** | Supabase / PostHog | ≥35% | ≥45% | ≥50% |
| **Trial-to-Paid Conversion (Activated)** | Stripe | ≥15% | ≥20% | ≥25% |
| **Paying Customers (CAM Firms / Boards)** | Stripe | **2–3 firms** | **8–12 firms** (+3 boards) | **18–25 firms** (+8–12 boards) |
| **Monthly Recurring Revenue (MRR)** | Stripe | **$300–$500** | **$1,500–$2,500** | **$3,500–$5,500** |
| **Weekly Active Workspaces (W4 Retention)** | `messages` table (`≥5 Qs/wk`) | ≥60% | ≥65% | ≥70% |

### Solo-Founder Time Allocation Rule (Prevent "Build Forever" Procrastination)
- **Weeks 1–2:** 70% Ship launch/funnel/legal blockers + 30% List building & email warmup.
- **Weeks 3–12:** **50% Outbound, Demos & Partnerships** / **30% High-Impact Product Fixes Driven by Real Customer Calls** / **20% Free Tool, BOFU SEO & LinkedIn.**

### Week-by-Week 90-Day Execution Calendar

#### Phase 1: Fix the Leaks, Go Live & Seed the Engine (Weeks 1–2)
- **Week 1 (Ship Production & Unblock Funnel):**
  - Deploy hosted Supabase + Vercel Pro (5-min ingestion cron or `pg_cron`) + **Mistral OCR** (`MISTRAL_API_KEY`) + Resend verified domain + Sentry + PostHog free tier (`Roadmap.md` launch list).
  - Fix all `/login` → `/signup` CTAs; publish real pricing (`$39 / $149 / $349`) and Stripe Checkout price IDs; switch Free Forever → 14-day trial.
  - Ship `/privacy`, `/terms`, `/security` (explicit OpenAI/Mistral non-training & retention disclosures) + subtle in-chat UPL notice + upload-modal PII/privileged-doc warning.
  - Buy 2 outbound sending domains, configure DNS, start 14-day warmup.
  - Download **Florida DBPR CAB CSV**; filter & enrich first 300 independent non-Vantaca FL firms.
- **Week 2 (Ungated Proof, Eval Set & First Outreach):**
  - Build ungated **`/demo` live sandbox** (pre-loaded 4-doc HOA packet including scanned CC&Rs + conflicting amendment) and wire Hero15 prompt into it.
  - Ship technical SEO foundation (`robots.ts`, `sitemap.ts`, `metadataBase`, OG image, JSON-LD `SoftwareApplication` + `FAQPage`, WebP hero image).
  - Build the **30-question internal accuracy evaluation set** (`Roadmap.md`) using real public FL CC&Rs + amendments to verify OCR & retrieval quality *before* demoing to real buyers.
  - Ship 1st wave of **15 personalized Loom teardowns** + **100 manual LinkedIn/email touches** to FL CAM principals + **10 outreach messages** to FL CAM VA agencies & regional HOA attorneys.

#### Phase 2: Prove Willingness to Pay & Close First 5–10 Paying Firms (Weeks 3–6)
- **Week 3 (Outbound Sprint 1 + Onboarding Emails):**
  - Turn on automated cold email sequences (50 new prospects/day across warmed inboxes) + 10 personalized Looms/week.
  - Deploy the 7-email **Resend onboarding sequence** (especially the instant "Your PDF is indexed — try these 3 questions" trigger).
  - Run first 3–5 founder demos on prospects' real PDFs. Log **every objection and requested workflow** verbatim.
- **Week 4 (Ship Top Product Moat #1 + Free Tool Launch):**
  - Ship **Document Type + Effective Date metadata & conflict-aware retrieval** (`Roadmap.md` P0) + **1-click "Draft resident email reply with citation" button** (strictly human-reviewed copy-to-clipboard).
  - Launch **`/tools/ccr-ocr-checker`** ("Free Scanned CC&R Searchability Audit"). Promote on LinkedIn, cold-email P.S., and to partner contacts.
  - **Target Milestone:** First **2–3 paying founding CAM firms** closed on Stripe.
- **Week 5 (Partner Playbook + First Local Event):**
  - Pitch & schedule **1 co-hosted 30-min webinar / lunch-and-learn** with a regional FL HOA law firm (*"Safe AI & UPL Boundaries for Florida CAMs under SC13-889 & HB 1203/1021"*).
  - Activate 2–3 CAM VA/admin agencies with free partner sandboxes + 20% recurring rev-share.
  - Attend **1 local CAI chapter luncheon/mixer** (no booth; goal: 8 real conversations, 3 follow-up demos).
  - Publish first **4 BOFU SEO pages** (`Vantaca HOAi Alternative`, `ChatGPT & NotebookLM vs HOA Bud`, `AI for CINC Systems CAMs`, `AI for Buildium HOA Managers`).
- **Week 6 (Day-45 Review + Passage Highlighting):**
  - Ship **passage-level citation highlighting** (aligning app reality with `CitationProof`) + **bulk folder/multi-PDF upload** (critical when a CAM firm uploads 15 communities!).
  - Expand outbound list to **Illinois (IDFPR)**, **Georgia (GREC)**, and **Texas** (Google Maps non-Vantaca scrape: 400 new firms).
  - Audit first 30 activated workspaces: call every user who stopped asking questions after Day 3 to diagnose churn.

#### Phase 3: Double Down on What Converts & Build Compounding Flywheel (Weeks 7–12)
- **Weeks 7–8 (Proof Assets + ERP Companion SEO):**
  - Capture **2–3 concrete customer case studies / quotes** from founding FL firms (*"Cut CC&R lookup time from 18 minutes to 15 seconds across 32 communities"*). Add real logos/quotes back into `app/page.tsx` (currently omitted per comment on line 25!).
  - Run the co-hosted HOA attorney webinar (target: 30–60 CAM registrants → 10–15 demos).
  - Publish **6 more ERP Companion pages** + **FL HB 1203/1021 Compliance Document Guide** + **Original Data Post** (*"We analyzed 100 real HOA CC&R packets — X% fail Ctrl+F"*).
- **Weeks 9–10 (Expand Workflows That Retain + Partner Repeatability):**
  - Ship the #1 retention workflow demanded by paying customers in Weeks 3–8 (likely: **Violation-notice draft with cited clause**, **Shareable read-only Board Q&A link**, or **Export cited Q&A audit PDF for board packets**).
  - Scale outbound to 1,000+ total contacted CAM firms across FL, TX, IL, GA, CA, NC; refine messaging using winning email copy + real customer ROI quote.
  - Publish **5 manager workflow templates** (Violation notice with citation, ARC approval/denial template, New community handoff checklist) + 4 more state compliance hubs (CA, TX, IL, GA).
- **Weeks 11–12 (Scale Check, Pricing Calibration & Day-90 Gate):**
  - Raise founding-customer discount off; test full list pricing (`$149 / $349`) on all new demos.
  - Check **Day-30 retention & weekly question frequency** of Weeks 3–8 paid cohorts (the ultimate truth serum — are CAMs still opening HOA Bud in Month 2?).
  - Run formal **Day-90 Go / Pivot / Kill Review**.

### Explicit Kill & Pivot Criteria (Be Ruthless With Yourself)

| Checkpoint | Red-Flag Failure Signal | Diagnostic Action / Pivot |
| :--- | :--- | :--- |
| **Day 30 Gate** | **<1.5% positive reply rate** after 250 clean emails + 30 personalized Looms, OR **0 paid closes** after 10+ live demos on prospects' real PDFs. | **Stop tweaking SEO/landing page.** Do 10 pure customer-discovery calls asking *"Why didn't you buy?"* If 7/10 say *"Nice to have, not worth $149/mo for Q&A alone,"* immediately pivot the core value prop from **Q&A chat** to **automated resident-email/violation drafting** (the workflow output) before sending another 250 emails. |
| **Day 60 Gate** | **<$1,000 MRR**, OR **<25% of activated free trials convert**, OR **Month-1 churn >20%** (people try it for 2 days and forget it exists). | Evaluate **2 high-signal pivots** using the exact same tech stack: **(A) Real Estate Resale / HOA Closing Packet Analyzer** (sell to buyer agents, title companies & homebuyers who have a 3-day review contingency on 250-page resale packets — acute one-time/subscription urgency), OR **(B) White-label API / Embed** sold to mid-tier HOA PMS vendors (`PayHOA`, `EasyHOA`, `HOA Start`, `Pilera`, `Caliber`) who lack Vantaca's $300M AI budget. |
| **Day 90 Gate** | **<$2,500 MRR** OR **<50% Week-4 retention** among paying CAM firms (meaning it's a novelty, not a daily habit) despite shipping workflow drafting & amendment handling. | **Kill the standalone B2B CAM document-chat thesis.** Either commit fully to Pivot (A) or (B) above, or wind down/open-source and move on rather than burning Year 1 on a $1k/mo zombie SaaS. |

---

## 7. Risks & Mitigations (Legal, Privacy, Accuracy & Commercial)

### Risk 1: Unauthorized Practice of Law (UPL) — *Existential for Channel Adoption*
- **The Threat:** In Florida, under *The Florida Bar re: Advisory Opinion – Activities of Community Association Managers* (Case No. SC13-889, 2015) and **Fla. Stat. § 454.23**, CAMs may perform *ministerial* tasks (notices, agendas, locating records) but committing UPL (interpreting covenants/statutes to resolve disputes, drafting governing-doc amendments or legal notices) is a **third-degree felony** plus DBPR license discipline ([Florida Bar / Kelley Grant Law](https://www.kelleygrantlaw.com)). Similar UPL boundaries exist in CA, TX, IL, and NC. If HOA Bud markets itself as "interpreting CC&Rs" or "drafting legal enforcement notices," risk-averse CAMs and attorneys will boycott it.
- **Concrete Mitigations:**
  1. **Product & Prompt Guardrails (`lib/rag/prompt.ts`):** Keep strict document-only grounding; never cite state statutes unless uploaded and explicitly labeled as reference; never generate amendment text, lien claims, or legal opinions. Frame answers as *"What your uploaded documents state:"* with verbatim quotes.
  2. **UI Friction Where It Matters:** Persistent subtle notice inside the chat thread (*"Document lookup only — not legal advice. Open cited page to verify before enforcing or replying; consult association counsel for legal interpretation."*).
  3. **Terms of Service Indemnification & Limitation of Liability:** Explicit non-legal-advice clause, customer responsibility for verifying cited source text, liability cap (fees paid in prior 12 months). Have a startup/SaaS attorney review ToS + Privacy Policy (~$1,000–$1,500 or via Clerky/Termly+attorney review) once hitting $1k MRR.
  4. **Marketing Language Audit:** Ban words like *"legal analysis," "interprets your bylaws," "replaces HOA attorney."* Use *"finds the exact clause," "verifies page references," "prepares citations for board or counsel review."*

### Risk 2: Data Privacy, Homeowner PII & Subprocessor Exposure
- **The Threat:** Recorded CC&Rs are public county records, **but managers will inevitably upload non-public PDFs**: board meeting minutes, violation histories, architectural applications, owner rosters, delinquency ledgers, and attorney-client privileged executive-session memos. Leaking attorney-client privilege or exposing homeowner PII to third-party model training is a catastrophic trust/legal breach.
- **Subprocessor Reality Check (Audited Against `docs/ARCHITECTURE.md` & `lib/env.ts`):**
  - **OpenAI API:** Does **not** train on API data by default (since March 2023); retains API logs up to **30 days** for abuse monitoring unless Zero Data Retention (ZDR) is approved ([OpenAI API Privacy](https://openai.com)).
  - **Mistral OCR API:** Commercial Mistral Studio excludes training on paid plans, **but you MUST explicitly verify/toggle off improvement data sharing in the Mistral Studio Admin Console**, note its **30-day abuse log** default (ZDR available by request), and note that Mistral's default infrastructure sits in the **EEA** unless US endpoints are selected ([Mistral AI Privacy](https://mistral.ai)).
  - **Supabase + Sentry + Resend:** Supabase Postgres/Storage has strong per-tenant RLS (good!), **but check `lib/sentry-options.ts`** to ensure document text, chat prompts, and PDF filenames containing homeowner names are **scrubbed from Sentry error payloads**.
- **Concrete Mitigations:**
  1. Publish a transparent **`/security` and `/privacy` page** naming every subprocessor (`Supabase`, `Vercel`, `OpenAI API`, `Mistral API`, `Stripe`, `Resend`, `Sentry`), stating explicitly **"Your documents are NEVER used to train AI models"**, documenting encryption in transit/at rest, RLS isolation, and permanent delete (file + vector chunks).
  2. Add a **clear upload-modal warning**: *"Upload governing documents (CC&Rs, bylaws, rules, amendments, ARC guidelines). Do not upload executive-session minutes, attorney-client privileged memos, SSNs, or banking records."*
  3. Offer a **Standard B2B Data Processing Addendum (DPA)** PDF on request for 30+ community firms, and apply for OpenAI/Mistral **Zero Data Retention (ZDR)** as soon as spend qualifies.

### Risk 3: AI Accuracy, Superseded Amendments & State-Law Override Liability
- **The Threat:** A CAM asks *"Can we prohibit pickup trucks in driveways?"* HOA Bud retrieves Page 12 of the 1996 CC&Rs saying *"Yes, commercial/pickup trucks prohibited"* — **missing** either (a) a 2021 rules amendment allowing personal pickups, or (b) **Florida HB 1203 (2024)** which statutorily protected personal/first-responder pickup trucks in driveways regardless of older CC&Rs! The CAM sends a $100 fine, the homeowner hires a lawyer, and HOA Bud gets blamed.
- **Concrete Mitigations:**
  1. **Ship Document Metadata & Hierarchy Ranking (P0 before scaling):** Tag every uploaded PDF with `doc_type` (`Declaration/CC&Rs`, `Bylaws`, `Rules & Regs`, `Amendment`, `Resolution`, `ARC Guidelines`, `Minutes`) + `effective_date`. Always inject metadata into chunks and force retrieval to check **all `Amendment` and `Resolution` docs** alongside base CC&Rs so top-K vector search never silently drops a short 2-page amendment!
  2. **Ship Passage-Level Highlighting & Quote Verification:** Clicking `[S1]` should highlight the exact quoted passage on the page (matching `CitationProof`), reducing human verification time to 2 seconds.
  3. **Automated 50-Question Regression Eval Suite (`Roadmap.md`):** Include 15+ adversarial tests: superseded amendments, questions NOT covered in the docs (must refuse to guess), blurry 150-DPI scans, and multi-clause cross-references. Run before every prompt or model update.
  4. **Explicit "State Law Override" Reminder:** In the system prompt/UI, remind users that HOA Bud checks *uploaded community documents only* and cannot verify whether newer state/federal statutes (e.g., FL HB 1203, OTARD satellite dish rules, FHA service-animal rules) supersede an older covenant.

### Risk 4: Operational & Commercial Execution Risks
- **OCR Timeouts & Runaway Costs on Massive Scanned PDFs:** `docs/ARCHITECTURE.md` notes the OpenAI-vision OCR fallback takes ~35s for 20 pages, risking Vercel's 300-second timeout on a 180-page scanned 1982 declaration. **Mitigation:** Never launch on the OpenAI fallback — configure `MISTRAL_API_KEY` on Day 1, enforce a sensible max page limit per upload (e.g., 300 pages on Starter/Portfolio) and per-workspace monthly OCR page cap + Sentry alerts so one trial user uploading 2,000 scanned pages doesn't spike your bill.
- **PMS Bundling Compression:** CINC, Buildium, AppFolio, and Enumerate will keep shipping basic AI features over the next 12–24 months. **Mitigation:** Do not stay a generic PDF wrapper — use the first 90 days of CAM revenue to learn the exact daily inbox/violation/ARC/board-packet friction that legacy accounting ERPs are too slow and bloated to solve gracefully, and expand up that workflow wedge (leveraging AI SDK v7 `ToolLoopAgent` / human-approval flows already planned in `docs/ARCHITECTURE.md`).
- **License Note (`LICENSE` / `README.md`):** The repo currently lists **AGPL v3.0**. If you intend to keep HOA Bud closed-source commercial SaaS (and possibly raise capital or sell white-label licenses later), verify your licensing intent and make sure the repository remains private and owned solely by your entity before taking on external contributors or enterprise security questionnaires.

---

## Sources & Evidence Cited

1. **Codebase Audit:** `README.md`, `docs/ARCHITECTURE.md`, `docs/EMAIL.md`, `Roadmap.md`, `app/page.tsx`, `app/layout.tsx`, `app/login/page.tsx`, `app/signup/page.tsx`, `app/welcome/page.tsx`, `components/blocks/hero-15.tsx`, `components/blocks/pricing-1.tsx`, `components/blocks/comparison-6.tsx`, `components/blocks/faq-2.tsx`, `components/blocks/cta-1.tsx`, `components/blocks/footer-1.tsx`, `components/landing/citation-proof.tsx`, `components/chat/document-panel.tsx`, `lib/billing/entitlements.ts`, `lib/env.ts`, `lib/rag/prompt.ts`.
2. **HOA Market & Workforce Data:** Foundation for Community Association Research / Community Associations Institute (CAI), *Community Association Fact Book* (2024 & 2025 editions) and CAM portfolio/burnout statistical reviews (`caionline.org`).
3. **Competitive Landscape:** Vantaca acquisition of HOAi (Nov 2024, PR Newswire / Vantaca) and Vantaca $300M+ investment at $1.25B–$1.3B valuation led by Cove Hill Partners & JMI Equity (Oct 2025, Vantaca / SiliconANGLE); public feature & pricing reviews of AppFolio Realm-X (`appfolio.com`), TownSq AI (`townsq.io`), CINC Systems, Enumerate, HOALife (`hoalife.com`), AskMyHOA (`askmyhoaapp.com`), PayHOA (`payhoa.com`), EasyHOA (`easyhoa.com`), HOA Start, and Condo Control.
4. **State CAM Registries & Florida Statutory Triggers:** Florida DBPR Community Association Managers & Firms Public Records Bulk Downloads (`https://www.myfloridalicense.com/sto/file_download/cam.asp`); Illinois IDFPR (`idfpr.illinois.gov`); Nevada NRED (`red.nv.gov`); Georgia GREC (`grec.state.ga.us`); Florida House Bill 1203 (Ch. 720, effective Jan 1, 2025 deadline for HOAs ≥100 parcels) and Florida House Bill 1021 (Ch. 718, Jan 1, 2026 deadline for Condos ≥25 units); CAI chapter membership and expo booth schedules (`cai-glac.org`, `cai-illinois.org`, `cai-nc.org`, `cai-mn.com`).
5. **SEO & Google AI Overviews Impact:** Ahrefs AI Overviews CTR studies (2025–early 2026, 300k keywords: 34.5% → 58% top-position CTR reduction); Seer Interactive AIO R&D studies (2024–2026: up to 61% organic CTR compression, ~35% CTR lift when cited inside AIO); Pew Research Center user click behavior study (8% organic click rate with AI summary vs. 15% without).
6. **Legal & AI Data Privacy:** *The Florida Bar re: Advisory Opinion – Activities of Community Association Managers*, Case No. SC13-889 (Fla. 2015) and Fla. Stat. §§ 454.23, 468.4334; OpenAI API enterprise/developer data privacy & retention documentation (`openai.com`); Mistral AI Studio commercial data privacy & 30-day retention documentation (`mistral.ai`).

---

## Council review of pricing

Codex's teardown (`docs/research/competitors-and-pricing.md`) adds crucial verified rate cards—Vantaca HOAi at **$0.54/door/mo** (June 2026), NeighborBase at **$175–$209/mo per 500 doors**, TownSq AI at **$20/community/mo**, PayHOA Gable at **$0.27/unit/mo**, plus active AI rollouts from CINC (`Cephai`) and Enumerate (`Numa AI`). That sharpens our GTM warning: the window for standalone PDF chat is closing, so monetize **10–75 community non-Vantaca CAM firms** properly now rather than pricing like a consumer app.

### Agreements & disagreements with Codex

- **Value metric — Right metric, over-engineered execution:** Bundling by **communities** is right (doors penalize large single-corpus HOAs; PDF counts confuse buyers). **Disagree on metering:** Codex proposes 4 meters (per-community PDFs, workspace questions, *new* OCR pages/mo, seats) plus 3 add-on SKUs (`$10` question packs, `$5–$9` extra communities, `$8` seats). Building that billing plumbing wastes weeks pre-revenue, and monthly **OCR caps sabotage Month-1 onboarding**, when a 40-HOA firm uploads 3,000+ legacy scans upfront and few thereafter.
- **Cut Free Forever ($0) and Starter ($29/mo):** Free Forever (1 community, 5 PDFs, 30 q/mo) lets single boards stay $0 permanently. **$29 Starter (3 communities, 2 seats) is not worth having:** it sits in a dead zone (too big for 1 board, too small for a 10–75 HOA firm), invites a losing price war against `HOA AI` ($14.99–$34.99/mo), and needs 172 customers just to hit $5k MRR.
- **$79 Pro and $249 Management Company are underpriced:** At the CAI average (~80 doors/community), a **40-community firm (~3,200 doors)** faces roughly **$1,728/mo** for HOAi alone, **$1,120–$1,340/mo** for NeighborBase, **$800/mo** for TownSq AI, and **$375/mo** for 15 seats of ChatGPT Business ($25/user). Pricing 40 communities at **$249/mo** ($6.22/community) leaves 40%–60% on the table and looks cheap to principals grossing $60k+/mo. Because HOA Bud lacks HOAi's full ERP automation today, don't price at $1,000/mo—**anchor at $149/mo (15 communities) and $399/mo (50 communities)** (still 3×–5× below HOAi/NeighborBase and cleanly above raw ChatGPT seats).
- **Tighten trial & pilot:** Keep the **14-day no-card trial** (cap at 5 communities / 50 PDFs / 150 q), then lock new questions read-only at Day 14 instead of downgrading to Free Forever. Raise the founder-assisted 30-day pilot from **$79 to $149** (up to 15 communities, credited 100% to subscription) to qualify real Portfolio/Firm buyers.

### Final recommended Stripe pricing table

Create **3 self-serve Stripe products** (Monthly + Annual at 10× monthly) plus manual invoicing for Scale. Monitor OCR internally via fair-use alerts (~3,000 scanned pages/mo) instead of hard Day-1 OCR billing.

| Stripe Plan | Monthly | Annual | Communities / Seats | Pooled Workspace Limits | Target Buyer |
| :--- | ---: | ---: | :---: | :--- | :--- |
| **Board** *(inbound only)* | **$49** | **$490** | 1 / 5 | 25 PDFs · 250 q/mo | Self-managed boards (zero sales time) |
| **Portfolio** *(Beachhead)* | **$149** | **$1,490** | 15 / 5 | 250 PDFs · 2,000 q/mo | Small CAM firms (10–15 HOAs) |
| **Firm** *(Core ICP)* | **$399** | **$3,990** | 50 / 15 | 800 PDFs · 6,000 q/mo + setup | Mid-sized CAM firms (16–50 HOAs) |
| **Scale** *(Manual invoice)* | **$699+** | **$6,990+** | 51–100+ / 30+ | Custom + concierge import | Large independent firms (50–75+ HOAs) |

**What to cut:** Free Forever, `$29` Starter, `$79` Pro, monthly new-OCR-page caps, `$10` question packs, prorated seat/community add-ons, and Free-downgrade picker UI. Replace Free with an ungated `/demo` sandbox plus the 14-day trial.
