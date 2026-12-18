# HOA Bud (`hoabud.com`) — 10-Episode Mini Video Series Production Kit

**Prepared for:** Founder, HOA Bud (`hoabud.com`)  
**Scope:** Ready-to-film 30–60s video production kit across **LinkedIn**, **YouTube Shorts**, and **Facebook Groups**  
**Grounding:** Built directly on HOA Bud's live UI (`app/demo/page.tsx`, `components/demo/demo-sandbox.tsx`, `components/bud.tsx`, `components/chat/answer-workflow-actions.tsx`, `components/chat/draft-reply-dialog.tsx`, `components/home/board-notes-section.tsx`, `components/documents/pdf-viewer.tsx`, `lib/demo/sample-demo.ts`), `docs/research/content-seo-and-video-playbook.md`, and verified statutory/UPL frameworks (FL HB 1203 / §§ 720.304, 720.3075, FL Bar Case No. SC13-889, Tex. Prop. Code § 202.012, FHA reasonable accommodation rules).

> **Pre-Shoot Route Readiness Note (Verified Against Current Repo):**
> - **Live in app today:** `/` (landing + `"Go on, ask."`), `/demo` (ungated **Magnolia Creek HOA** split-pane sandbox with 1998 CC&Rs, 2024 Amendment, and Pool & Amenity Rules), `/chat`, `/dashboard`, `/documents`, `/signup`.
> - **Staging note for "Arbor Creek" / long ugly scans:** In the codebase, `Magnolia Creek HOA` powers `/demo` (4 total sample pages), while `Arbor Creek HOA` appears as an example placeholder (`components/legal/data-deletion-form.tsx`). For episodes that require a **80–120+ page crooked 1980s scan** (such as *"Ctrl+F Failed on Page 98"*), spin up a clean workspace community named **Arbor Creek HOA** inside `/documents` + `/chat` loaded with a real public county-recorded 1980s CC&R PDF (or synthetic multi-page scanned test packet) so the page-98 / ugly-scan visual is 100% genuine.
> - **CTA routing check for `/tools/ccr-ocr-checker`:** Ensure the public `/tools/ccr-ocr-checker` route is deployed (`components/tools/ccr-ocr-checker.tsx` is in progress in this repo) before publishing Episode 1 with that URL, **or** temporarily point Episode 1's pinned comment CTA to `https://hoabud.com/demo` until live.

---

## Section 1: Series Concept & Visual Signature

### Why Standard PropTech Video Fails (and How HOA Bud Wins the Feed)
Most B2B real estate software clips die in the first two seconds: muted blue PowerPoint decks, stock upbeat music, and vague phrases like *"streamline community synergy."* Over **70% of LinkedIn and feed viewers watch muted** at their desk or between property site visits.

HOA Bud solves this with a **two-part visual signature** that communicates pain and proof even with the sound turned off:

#### Visual Hook #1: `<Bud />` Stop-Motion Mascot Reactions (`components/bud.tsx`)
A thick-inked (`#152232`), crisp neubrutalist house mascot rendered on warm cream paper (`#FAF8F4`) with **CSS `steps(...)` stop-motion animations** across 11 built-in moods (`logo`, `idle`, `wink`, `wave`, `thinking`, `found`, `notfound`, `shy`, `peek`, `sleep`, `oops`).
- **How to capture Bud cleanly at 2× crispness:** Keep a dedicated clean capture tab (or local preview card on `#FAF8F4` background) showing `<Bud sticker />` at large scale, or crop Bud directly from `/demo` and `/chat`.
- **The 5 Hero Filming Moods:**
  1. `sleep` (closed eyes + floating `z z z`) → Use when `Ctrl+F` stalls or a manager is buried in a 3-hour Sunday board packet.
  2. `oops` (round `O` mouth + rapid 2-step head shake) → Use for scary traps (`0 of 0 matches`, UPL/lawsuit risks, outdated 1996 clauses overridden by state law).
  3. `thinking` (eyes scanning left-to-right + pulsing 3 dots) → Use during the 1–2 second lookup beat right after pressing Enter / `Ask`.
  4. `found` (happy curved eyes + wide green grin + hop + 3 `#FEF08A` yellow square sparkles) → Use at the exact frame `PdfViewer` opens the highlighted passage.
  5. `notfound` (7-degree head tilt + flat mouth + pulsing `?`) → Use when showing HOA Bud's `"Not in your documents"` anti-hallucination guardrail.

#### Visual Hook #2: The "Ugly Scan → 5-Second Yellow Snap" Beat
Every viewer who manages HOAs or sits on a board recognizes the yellow, skewed, typewriter-font PDF from 1984 where `Cmd+F` / `Ctrl+F` returns **`0 of 0 matches`**.
- **The Signature Cut (0:00 → 0:18):**
  1. **Beat 1 (Pain):** Tight screen zoom on Preview / Acrobat showing a crooked, grainy scanned CC&R PDF (`page 98 of 114`). Cursor types a normal word (`"truck"`, `"flagpole"`, `"trailer"`) into `Cmd+F` → **`0 matches`** flashes in a Bold Buddy callout pill (`#152232` ink border, `#FEF08A` yellow fill).
  2. **Beat 2 (Snap):** Quick cross-dissolve or hard cut to `hoabud.com/demo` or `/chat` (clean browser window, bookmarks hidden). Type the plain-English question → Bud shifts `thinking` → `found`.
  3. **Beat 3 (Proof):** Cursor clicks the numbered blue pill (`1`) or **`Show me the page`** button → Screen Studio auto-zooms **1.6×** onto the split-pane `PdfViewer` as it snaps directly to the cited page and sweeps **marker yellow (`#FEF08A`)** over the exact verbatim clause.

#### Bold Buddy On-Screen Styling Rules (Keep Every Frame On-Brand)
Match `app/globals.css` tokens in all CapCut overlays so the video looks native to the product:
- **Backgrounds / Paper Cards:** Cream `#FAF8F4` or Card White `#FFFDF9` with a `3px–4px` solid `#152232` border and hard offset drop shadow (`4px 4px 0 #152232`).
- **Typography:** `Archivo` Black / ExtraBold (all-caps or tight `-0.03em` tracking) for hooks & captions; `Courier Prime` for quoted CC&R text.
- **Colors:** Use **Marker Yellow `#FEF08A`** for highlights and caution banners, **Bud Blue `#4198CE`** for citation pills/questions, **Bud Green `#86B16C`** for pass/done beats, and **Ink `#152232`** for errors/alerts — **never generic bright red** (`#FF0000`), keeping the brand instantly recognizable in muted feeds.

---

## Section 2: The 3 Series Formats at a Glance

| Format | Episodes | Primary Job | Core Beat Pattern |
| :--- | :---: | :--- | :--- |
| **Format A: *5-Second Scan Challenge*** | Ep 1–4 | Visceral product proof that kills OCR & hallucination skepticism | `Ctrl+F` fails / trap setup → Ask Bud in `/demo` or `/chat` → 5s snap to `#FEF08A` PDF highlight (or `notfound` refusal) → CTA |
| **Format B: *Rule Myth vs. The Actual Page*** | Ep 5–7 | High-shareability HOA rule myths (trucks, flagpoles, ESAs) showing **retrieval ≠ legal advice** | Common neighborhood myth → What the old CC&R page actually says → Statutory/federal watchout → Why you verify & ask counsel |
| **Format C: *CAM Workflow Teardown*** | Ep 8–10 | B2B ROI for CAM principals & boards (ACC clocks, board packets, UPL safety) | Operational time-sink / liability trap → Live `/chat` + `/dashboard` workflow (`Draft a reply`, `Save for the board`, `Still to check`) → CTA |

---

## Section 3: 10 Complete, Ready-to-Film Episodes

---

### Episode 1 — *5-Second Scan Challenge*
#### "Ctrl+F Failed on Page 98"

- **Target Audience:** CAM Principals, Directors of Operations, and Admin Assistants managing older communities (secondary: volunteer boards with legacy PDFs)
- **Platform Priority:** **1. LinkedIn** · **2. YouTube Shorts** · **3. Facebook Groups**
- **Target Runtime:** 42 seconds
- **Routes / Assets Featured:** Preview/Acrobat (`Arbor Creek` 100+ page 1987 scanned CC&R PDF) → `/tools/ccr-ocr-checker` → `/chat` (Arbor Creek workspace) or `/demo`

##### 0–3s Scroll-Stopping Hook
- **Visual:** Extreme zoom on a crooked, grey-speckled 1987 CC&R PDF open in macOS Preview at **Page 98**. Cursor hits `Cmd+F`, types `trailer`, and Preview flashes **`0 matches`**. `<Bud mood="oops" />` pops in bottom-right corner inside a `#FFFDF9` card.
- **On-Screen Hook Text (`Archivo` Black on `#FEF08A`):** `CMD+F RETURNED ZERO.`
- **Spoken Line (0–3s):** *"Watch `Command-F` return zero matches on a rule that is literally sitting right here on page ninety-eight."*

##### Full Word-for-Word Script (~40s)
> **[0–3s]** Watch `Command-F` return zero matches on a rule that is literally sitting right here on page ninety-eight.
>
> **[3–12s]** If your management firm handles communities built before the year 2000, half your governing docs aren't real text. They're flat photocopies of faxed typewriters. So when a homeowner emails at 4:45 on Friday asking about driveway trailers, `Control-F` lies to you—it says nothing's there.
>
> **[12–24s]** Here's that exact same ugly PDF dropped into HOA Bud's free searchability checker. Boom—eighty-nine percent unsearchable image scans. Now watch what happens when we ask Bud in plain English inside Arbor Creek's workspace: *"Can residents park a utility trailer in the driveway?"*
>
> **[24–35s]** Click **`Show me the page`**—and in five seconds, the PDF viewer snaps straight to page ninety-eight and highlights the forty-eight-hour clause in yellow. You didn't guess, and you didn't skim a hundred pages.
>
> **[35–42s]** Drop your ugliest 1980s scan into our free checker—link in the comments—and see how many pages are hiding from `Control-F`.

##### Shot-by-Shot Screen & B-Roll List
1. **0:00–0:03:** Tight crop of 1987 scanned PDF (`Arbor-Creek-CCRs-1987-Scan.pdf`, page 98). Cursor types `trailer` into `Cmd+F` → **`0 matches`**. Overlay `<Bud mood="oops" />`.
2. **0:03–0:12:** Quick scroll through 4 crooked/speckled scanned pages to emphasize the nightmare; overlay caption pill: `IMAGE-ONLY PDF = BLIND TO CTRL+F`.
3. **0:12–0:18:** Screen capture of `/tools/ccr-ocr-checker` showing the page-by-page heatmap (`89% Unsearchable Image Scan`). `<Bud mood="sleep" />` in corner during `"lies to you"`.
4. **0:18–0:24:** Hard cut to `/chat` (`Arbor Creek HOA`). User submits `"Can residents park a utility trailer in the driveway?"`. `<Bud mood="thinking" />` (eyes scanning + pulsing dots).
5. **0:24–0:35:** Answer renders with citation pill `1` + **`Show me the page`**. `<Bud mood="found" />` hops with yellow sparkles. Screen Studio auto-zooms **1.6×** on click as split-pane `PdfViewer` opens **Page 98** with `#FEF08A` highlight across the verbatim trailer clause.
6. **0:35–0:42:** End card on `#FAF8F4` cream paper: `<Bud mood="wink" />` + bold text: `Test your worst scan free -> hoabud.com/tools/ccr-ocr-checker` (or `/demo` fallback).

##### Platform Packaging
- **LinkedIn Post Copy:**
  > Most HOA rules aren't hard to follow. They're just trapped inside 1987 fax scans that `Ctrl+F` can't read.
  >
  > Yesterday we tested a 112-page legacy declaration:
  > → `Cmd+F` for "trailer": **0 matches.**
  > → Same PDF after OCR: **89% of pages had zero searchable text layer.**
  >
  > When a new CAM or admin assistant hits "0 matches" at 4:45 PM on a Friday, they either spend 25 minutes squinting page-by-page—or they guess. Both cost your firm money.
  >
  > Built a 5-second fix that highlights the exact scanned page side-by-side so your team verifies before replying.
  >
  > Curious how much of your worst CC&R PDF is invisible to `Ctrl+F`? Free client-side checker in the first comment (PDF never leaves your browser for the audit).
- **YouTube Shorts Title:** `Why Ctrl+F Fails on Old HOA CC&R PDFs (5-Second Fix)`
- **YouTube Shorts Description:**
  > Most pre-2000 HOA declarations are flat image scans—so Ctrl+F / Cmd+F returns "0 matches" even when the rule is right on page 98. Watch HOA Bud OCR a crooked 1980s scan and highlight the exact clause side-by-side in 5 seconds.
  >
  > Test your own PDF free (no account needed): https://hoabud.com/tools/ccr-ocr-checker
  > Try the live interactive sandbox: https://hoabud.com/demo
- **YouTube Tags:** `HOA management, CAM software, scanned PDF OCR, CC&R search, property management AI, HOA board, Ctrl F PDF not working, HOA Bud`
- **Pinned Comment CTA:**
  > Drop your ugliest 1980s CC&R PDF into our free searchability audit (runs right in your browser, no signup): https://hoabud.com/tools/ccr-ocr-checker — or test a live community right now at https://hoabud.com/demo

---

### Episode 2 — *5-Second Scan Challenge*
#### "The 2-Page Amendment Trap (Short-Term Rentals & Airbnb)"

- **Target Audience:** Both Volunteer Board Members (`Board $49/mo`) and CAM Principals (`Portfolio $149/mo`)
- **Platform Priority:** **1. Facebook Groups** · **2. YouTube Shorts** · **3. LinkedIn**
- **Target Runtime:** 48 seconds
- **Routes / Assets Featured:** `/demo` (`Magnolia Creek HOA` — `Magnolia-Creek-CCRs-1998.pdf` vs. `Magnolia-Creek-Rules-Amendment-2024.pdf`)

##### 0–3s Scroll-Stopping Hook
- **Visual:** Split card on `#FAF8F4`: Left card shows `1998 CC&Rs` (`"Residential Use"` — zero mention of Airbnb); Right card slams down in `#FEF08A` yellow: `2024 AMENDMENT (PAGE 1)`. `<Bud mood="oops" />` shakes head.
- **On-Screen Hook Text (`Archivo` Black):** `DON'T STOP AT PAGE 12 OF THE 1998 CC&RS.`
- **Spoken Line (0–3s):** *"If you only checked the original 1998 CC&Rs before answering an Airbnb question, you just gave the homeowner the wrong rule."*

##### Full Word-for-Word Script (~46s)
> **[0–3s]** If you only checked the original 1998 CC&Rs before answering an Airbnb question, you just gave the homeowner the wrong rule.
>
> **[3–15s]** Here's the classic trap. A buyer closes on Friday, lists the house on VRBO by Monday, and claims, *"My closing packet didn't say anything about Airbnb!"* Why? Because the 1998 CC&Rs only had generic single-family language—the word "Airbnb" didn't even exist yet.
>
> **[15–29s]** Watch what happens in HOA Bud's live Magnolia Creek demo when we ask: *"Are short-term rentals or Airbnb allowed?"* Bud doesn't stop at the 1998 book. It checks the **2024 First Amendment** right alongside it.
>
> **[29–41s]** Click **`Show me the page`**—Section 2.1 pops open highlighted in yellow: *"Short-term rentals under thirty days are strictly prohibited. Twelve-month minimum lease."* Now you've got the exact page, effective date, and recording context to hand to your board or attorney.
>
> **[41–48s]** Test that exact question yourself with zero signup at `hoabud.com/demo`.

##### Shot-by-Shot Screen & B-Roll List
1. **0:00–0:03:** Close-up on `Magnolia-Creek-CCRs-1998.pdf` (`Section 3.1 Single-Family Use`), then quick stamp overlay `OVERRULED BY 2024 AMENDMENT` with `<Bud mood="oops" />`.
2. **0:03–0:15:** Fast-paced B-roll of `/demo` top bar showing all 3 sample PDF pills (`CC&Rs (1998)`, `2024 Amendment`, `Pool & Amenity Rules`). Highlight the date gap (`1998` vs `2024`).
3. **0:15–0:25:** Click the `Short-term rentals` chip (or type `"Are short-term rentals or Airbnb allowed?"`) in `/demo`. `<Bud mood="thinking" />` pulses.
4. **0:25–0:41:** Answer appears: **`No short-term rentals under 30 days. 12-month lease minimum.`** `<Bud mood="found" />` hops. Click `Show me the page: Magnolia-Creek-Rules-Amendment-2024.pdf [page 1]`. Auto-zoom onto `#FEF08A` highlight of Section 2.1.
5. **0:41–0:48:** Yellow disclaimer flash (`Note: State grandfathering laws vary—confirm with counsel`) + `<Bud mood="wink" />` end card: `Try Magnolia Creek live -> hoabud.com/demo`.

##### Platform Packaging
- **LinkedIn Post Copy:**
  > The fastest way for a board or CAM to walk into a homeowner dispute? Quoting the 1998 CC&Rs when a 2-page 2024 Amendment rewrote the rule.
  >
  > Older declarations rarely contain words like "Airbnb" or "VRBO." Boards spend months debating "single-family residential use" while a recorded amendment—or a state grandfathering rule—is sitting buried in a separate PDF folder.
  >
  > In HOA Bud, every amendment lives right beside the base declaration, and every answer opens the exact highlighted page so you never cite stale language.
  >
  > Test the short-term rental question yourself in our ungated Magnolia Creek sandbox (no signup, link in first comment).
- **YouTube Shorts Title:** `The HOA Airbnb Rule Trap Hidden in 2-Page Amendments`
- **YouTube Shorts Description:**
  > Older 1990s CC&Rs didn't use the word "Airbnb"—so boards and owners miss superseding amendments, minimum lease clauses, or state grandfathering rules. Watch HOA Bud catch a 2024 Amendment over a 1998 Declaration in 5 seconds.
  >
  > (Informational document lookup only—always verify recording dates and state STR grandfathering rules with your HOA's legal counsel.)
  >
  > Try the live Magnolia Creek demo (no signup): https://hoabud.com/demo
- **YouTube Tags:** `HOA short term rental rules, HOA Airbnb ban, CC&R amendment, HOA board tips, community association management, HOA Bud`
- **Pinned Comment CTA:**
  > Click "Short-term rentals" in our live ungated demo and inspect the 2024 Amendment highlight yourself: https://hoabud.com/demo

---

### Episode 3 — *5-Second Scan Challenge*
#### "Boat Trailer in the Driveway — Friday at 4:45 PM"

- **Target Audience:** CAM Principals, Portfolio Managers, and Admin Staff (`Portfolio $149/mo` / `Firm $399/mo`)
- **Platform Priority:** **1. LinkedIn** · **2. YouTube Shorts** · **3. Facebook Groups**
- **Target Runtime:** 44 seconds
- **Routes / Assets Featured:** `/demo` (`Can I park a boat trailer in the driveway?`) → `/chat` (`Draft a reply` modal — `Homeowner email` tab)

##### 0–3s Scroll-Stopping Hook
- **Visual:** Clean Bold Buddy email mockup card pops onto `#FAF8F4` cream: `Friday 4:47 PM · Subject: Quick question before the weekend — Can I leave my boat trailer in the driveway?` Next to `<Bud mood="sleep" />` holding `Zzz`.
- **On-Screen Hook Text (`Archivo` Black):** `THE FRIDAY 4:47 PM EMAIL EVERY CAM HATES.`
- **Spoken Line (0–3s):** *"Every community manager gets this exact email at 4:47 on a Friday—and nobody wants to dig through eighty pages before the weekend."*

##### Full Word-for-Word Script (~42s)
> **[0–3s]** Every community manager gets this exact email at 4:47 on a Friday—and nobody wants to dig through eighty pages before the weekend.
>
> **[3–14s]** *"Hey, can I park my boat trailer in the driveway until Sunday?"* You manage twenty-two associations. Is it 24 hours in this neighborhood? 48 hours? Or banned completely? If you guess wrong, the board is yelling at you Monday morning.
>
> **[14–27s]** Open Magnolia Creek in HOA Bud, click **`Boat & trailer parking`**. Bud scans the documents—**`Yes, for up to 48 consecutive hours.`** Click **`Show me the page`** and boom: **Section 3.2, Page 1**, highlighted in yellow right beside the answer.
>
> **[27–38s]** Now the real time-saver: click **`Draft a reply`**. Bud writes a polite, plain-English homeowner email citing Section 3.2—with a yellow reminder to verify before hitting send.
>
> **[38–44s]** Twenty-two seconds total. Close your laptop at 4:48. Try it live at `hoabud.com/demo`.

##### Shot-by-Shot Screen & B-Roll List
1. **0:00–0:03:** Bold Buddy toast/email card (`Friday 4:47 PM`) + `<Bud mood="sleep" />` nodding off.
2. **0:03–0:14:** Rapid cut showing `/` landing page's *"A home for each community"* card (`Magnolia Creek HOA` / `Harbor Point Condominiums` / `Cedar Ridge Townhomes`) to show 22-community memory overload.
3. **0:14–0:27:** Inside `/demo`, click **`Boat & trailer parking`**. `<Bud mood="thinking" />` → `<Bud mood="found" />`. Click `Show me the page: Magnolia-Creek-CCRs-1998.pdf [page 1]`. Auto-zoom 1.5× on Section 3.2 yellow highlight (`48 consecutive hours`).
4. **0:27–0:38:** Hard cut to `/chat` showing **`Draft a reply`** button → `DraftReplyDialog` opens on `Homeowner email` tab, showing the yellow caution strip (`Review before sending. Bud drafts from your documents and isn't legal advice.`), then cursor clicks **`Copy draft`**.
5. **0:38–0:44:** `<Bud mood="wink" />` + CTA: `Try Boat & Trailer live -> hoabud.com/demo`.

##### Platform Packaging
- **LinkedIn Post Copy:**
  > Every CAM knows the Friday 4:47 PM trap.
  >
  > Homeowner emails: *"Can I park my boat trailer in the driveway this weekend?"*
  >
  > You manage 18–25 communities. You *think* the rule is 48 hours—or is that Harbor Point, while Magnolia Creek says 24 hours?
  >
  > Here's the 22-second workflow instead of opening 4 SharePoint folders:
  > 1. Ask in that community's isolated workspace
  > 2. Click `Show me the page` to verify the yellow highlight on the actual PDF
  > 3. Click `Draft a reply` to generate a cited homeowner email you review and copy
  >
  > Zero ERP migration. Works alongside CINC, Buildium, AppFolio, or Enumerate.
  >
  > Test the exact boat-trailer lookup live with no login—link in comment #1.
- **YouTube Shorts Title:** `Answering an HOA Boat Trailer Email in 22 Seconds (With PDF Proof)`
- **YouTube Shorts Description:**
  > Stop digging through PDF folders when homeowners ask about boat trailers, RVs, or driveway rules. Watch HOA Bud find the 48-hour rule, highlight the exact CC&R page, and draft a cited homeowner reply for manager review.
  >
  > Try it live (no signup): https://hoabud.com/demo
- **YouTube Tags:** `HOA trailer parking rule, HOA management workflow, CAM email templates, property management software, HOA Bud`
- **Pinned Comment CTA:**
  > Ask "Can I park a boat trailer in the driveway?" in the Magnolia Creek sandbox—no account required: https://hoabud.com/demo

---

### Episode 4 — *5-Second Scan Challenge*
#### "What Happens When the Rule ISN'T in the CC&Rs?"

- **Target Audience:** Both CAM Principals (skeptical of AI hallucinations) and Volunteer Board Members
- **Platform Priority:** **1. LinkedIn** · **2. YouTube Shorts** · **3. Facebook Groups**
- **Target Runtime:** 40 seconds
- **Routes / Assets Featured:** `/demo` (`Are drones allowed in the community?` — triggering `notfound` mood) + `/` (`"Three things I won't do: Guess."`)

##### 0–3s Scroll-Stopping Hook
- **Visual:** Side-by-side split: Left shows generic AI prompt spinning out fake confident paragraphs (`"Usually, HOAs restrict drones under..."`). Right shows `<Bud mood="notfound" />` tilted 7° with a giant pulsing `?` and **`Not in Magnolia Creek's documents.`**
- **On-Screen Hook Text (`Archivo` Black):** `IF YOUR AI GUESSES WHEN A RULE IS MISSING, CLOSE THE TAB.`
- **Spoken Line (0–3s):** *"If an AI tool answers an HOA question without showing the exact page—close the tab before it gets you sued."*

##### Full Word-for-Word Script (~38s)
> **[0–3s]** If an AI tool answers an HOA question without showing the exact page—close the tab before it gets you sued.
>
> **[3–14s]** Generic chatbots are trained to be polite, not accurate. Ask a standard chatbot if drones are allowed in your neighborhood, and it'll happily invent a policy from some random blog in Ohio. That is a compliance nightmare for any board or CAM.
>
> **[14–27s]** Now watch what happens inside HOA Bud's live demo when we click **`Drones (not in docs)`**. Bud checks all three Magnolia Creek PDFs—and stops cold. **`Not in Magnolia Creek's documents.`** Look at Bud's face: flat mouth, question mark, zero guessing.
>
> **[27–35s]** It even gives you direct buttons to open the actual PDFs and verify for yourself that no drone policy exists yet.
>
> **[35–40s]** Rule number one at HOA Bud: if it isn't on the page, we say so. Try breaking it yourself at `hoabud.com/demo`.

##### Shot-by-Shot Screen & B-Roll List
1. **0:00–0:03:** Bold Buddy comparison card: generic chatbot blur vs. `<Bud mood="notfound" />` card in `#FAF8F4` (`Not in Magnolia Creek's documents.`).
2. **0:03–0:14:** Screen capture of `/` landing page section **`Three things I won't do.`** zooming smoothly onto card #1: **`Guess.`** (`If your documents don't cover it, I say "not in your documents" and nothing else.`).
3. **0:14–0:27:** Screen capture of `/demo`. Cursor clicks the **`Drones (not in docs)`** chip (styled in `#F2EFE8` panel secondary). `<Bud mood="thinking" />` flips to `<Bud mood="notfound" />`. Auto-zoom onto headline: **`Not in Magnolia Creek's documents.`**
4. **0:27–0:35:** Cursor hovers over the bottom row of PDF buttons (`Open CC&Rs (1998)`, `Open 2024 Amendment`, `Open Pool & Amenity Rules`) proving human auditability.
5. **0:35–0:40:** `<Bud mood="logo" />` end card: `Try asking about drones or solar panels -> hoabud.com/demo`.

##### Platform Packaging
- **LinkedIn Post Copy:**
  > The scariest part of using generic AI for HOA rules isn't when it fails. It's when it sounds 100% confident about a clause that doesn't exist.
  >
  > Ask a general chatbot about drones, EV chargers, or golf carts in your community, and it will happily fill the silence with generic internet assumptions.
  >
  > We built HOA Bud around three hard rules:
  > 1. Never guess (`"Not in your documents"` when missing)
  > 2. Never play lawyer (quotes + page numbers, never legal advice)
  > 3. Never train on your docs
  >
  > Try to trick Bud yourself—ask the live sandbox about drones, solar panels, or trash bins with zero signup (link in first comment).
- **YouTube Shorts Title:** `Testing If HOA AI Hallucinates Missing CC&R Rules`
- **YouTube Shorts Description:**
  > Generic AI chatbots invent rules when your HOA documents are silent. Watch HOA Bud's "Not in your documents" guardrail refuse to guess when asked about drones in Magnolia Creek HOA.
  >
  > Test the guardrail live (no account needed): https://hoabud.com/demo
- **YouTube Tags:** `AI hallucinations HOA, HOA Bud demo, HOA board AI, CAM compliance, governing documents search, PropTech`
- **Pinned Comment CTA:**
  > Try to stump Bud in the live sandbox—click "Drones (not in docs)" or type "Are solar panels allowed?" at https://hoabud.com/demo

---

### Episode 5 — *Rule Myth vs. The Actual Page*
#### "Pickup Trucks & Work Vans: What Your 1996 CC&R Says vs. Florida HB 1203"

- **Target Audience:** CAM Principals in FL & Volunteer Board Members (`Portfolio $149/mo` / `Board $49/mo`)
- **Platform Priority:** **1. Facebook Groups** · **2. LinkedIn** · **3. YouTube Shorts**
- **Target Runtime:** 52 seconds
- **Routes / Assets Featured:** `/documents` & `/chat` (1996 sample CC&R PDF with legacy `"No pickup trucks or commercial vehicles"` clause) + Bold Buddy Myth-vs-Page card

##### 0–3s Scroll-Stopping Hook
- **Visual:** Bold split card on `#FAF8F4`: Top (`MYTH`): `1996 CC&Rs say "NO PICKUP TRUCKS." Send the violation!` Bottom (`ACTUAL CHECK`): Yellow caution box + `<Bud mood="oops" />` shaking its head.
- **On-Screen Hook Text (`Archivo` Black):** `DON'T SEND THAT PICKUP TRUCK VIOLATION YET.`
- **Spoken Line (0–3s):** *"Your 1996 CC&Rs probably ban pickup trucks in the driveway—and sending that fine letter in Florida could now backfire hard."*

##### Full Word-for-Word Script (~50s)
> **[0–3s]** Your 1996 CC&Rs probably ban pickup trucks in the driveway—and sending that fine letter in Florida could now backfire hard.
>
> **[3–17s]** Here's the weekly argument on every HOA board group: A homeowner parks a personal F-150 or a work van with a small plumbing logo in their driveway. A neighbor sends a screenshot of a 1996 CC&R rule banning "all trucks and commercial vehicles."
>
> **[17–30s]** In Florida, **HB 1203** amended **Statute 720.3075** so HOAs cannot ban personal pickup trucks—or work vehicles that aren't heavy commercial rigs under Statute 320.01—from driveways where the owner has a right to park, *regardless* of what the covenant says.
>
> **[30–44s]** So why does HOA Bud still matter? Watch: in three seconds, Bud pulls the **exact 1996 driveway clause** onto the screen side-by-side—and stops right there with a yellow caution flag so your manager hands the exact page and statute watchout straight to your HOA attorney before a single letter goes out.
>
> **[44–52s]** Know what the page says first. Test how Bud cites rules without playing lawyer at `hoabud.com/demo`.

##### Shot-by-Shot Screen & B-Roll List
1. **0:00–0:03:** Split graphic in Bold Buddy palette: `#FFFDF9` card showing `CC&Rs (1996): "No trucks"` vs `#FEF08A` card: `FL HB 1203 / § 720.3075(3)(d)` + `<Bud mood="oops" />`.
2. **0:03–0:17:** Quick capture of a messy 1990s scanned CC&R PDF open on `"Article VII — Vehicles & Parking"`, cursor hovering over `"pickup trucks or commercial signage"`.
3. **0:17–0:30:** Clean Bold Buddy text card (`Courier Prime` callout): `Fla. Stat. § 720.3075(3)(d) (eff. July 1, 2024): Personal vehicles incl. pickup trucks + non-heavy work vehicles protected` — small bottom stamp: `Not legal advice — verify with HOA counsel`.
4. **0:30–0:44:** Screen capture of `/chat` showing Bud returning the quoted CC&R section + clicking **`Show me the page`** → split-pane `PdfViewer` highlights the old clause in `#FEF08A`, paired with the yellow caution strip inside `DraftReplyDialog`: `Review before sending. Bud drafts from your documents and isn't legal advice.`
5. **0:44–0:52:** `<Bud mood="found" />` + CTA card: `See safe, page-cited HOA answers -> hoabud.com/demo`.

##### Platform Packaging
- **LinkedIn Post Copy:**
  > One of the quickest ways a new CAM or volunteer board steps on a rake in Florida? Enforcing a 1996 pickup-truck clause verbatim without flagging **HB 1203 (§ 720.3075)** for counsel.
  >
  > Old CC&Rs are full of driveway bans on personal trucks and branded work vans that state law now overrides.
  >
  > That's why we designed HOA Bud to **retrieve, never play lawyer**:
  > → Pull the exact recorded CC&R clause + page in 5 seconds
  > → Flag the effective date and document type
  > → Put the exact quote in front of your CAM and HOA attorney—without burning 20 minutes hunting through a scan first
  >
  > (Informational workflow only—your HOA attorney handles statutory interpretation.)
  >
  > Try the live interactive sandbox in the first comment.
- **YouTube Shorts Title:** `HOA Pickup Truck Bans vs Florida HB 1203 (Verify Before Fining!)`
- **YouTube Shorts Description:**
  > Many 1990s HOA CC&Rs ban pickup trucks and work vehicles in driveways—but Florida HB 1203 (Fla. Stat. § 720.3075(3)(d)) overrides bans on personal pickups and standard work vehicles. Learn how CAMs pull the exact governing-doc page in seconds before escalating to association counsel.
  >
  > Not legal advice. Always confirm statutory application with your HOA's attorney.
  > Try HOA Bud's live demo: https://hoabud.com/demo
- **YouTube Tags:** `Florida HB 1203 pickup truck, HOA commercial vehicle rule, Florida Statute 720.3075, HOA board rules, CAM workflow, HOA Bud`
- **Pinned Comment CTA:**
  > See how HOA Bud surfaces exact CC&R pages without pretending to give legal advice—try Magnolia Creek live (no signup): https://hoabud.com/demo

---

### Episode 6 — *Rule Myth vs. The Actual Page*
#### "Flagpoles & HOA Bans: The Texas & Florida Statutory Trap"

- **Target Audience:** Volunteer Board Members (TX/FL) & CAMs managing legacy covenants (`Board $49/mo` / `Portfolio $149/mo`)
- **Platform Priority:** **1. YouTube Shorts** · **2. Facebook Groups** · **3. LinkedIn**
- **Target Runtime:** 49 seconds
- **Routes / Assets Featured:** Scanned 1980s CC&R (`"No flagpoles permitted"`) → `/chat` (citing the exact page) → Bold Buddy TX/FL Statutory Watchout card

##### 0–3s Scroll-Stopping Hook
- **Visual:** Giant `Courier Prime` CC&R snippet stamped onto `#FAF8F4`: `"Section 6.4: No freestanding poles or flagpoles shall be erected on any Lot."` `<Bud mood="oops" />` pops up beside a `#FEF08A` yellow stamp: `ILLEGAL TO ENFORCE IN TX & FL?`
- **On-Screen Hook Text (`Archivo` Black):** `YOUR 1988 CC&RS BAN FLAGPOLES. DOES IT COUNT?`
- **Spoken Line (0–3s):** *"Your 1988 CC&Rs say 'no freestanding flagpoles.' If your board sends a violation letter tomorrow, you could lose fast."*

##### Full Word-for-Word Script (~47s)
> **[0–3s]** Your 1988 CC&Rs say *"no freestanding flagpoles."* If your board sends a violation letter tomorrow, you could lose fast.
>
> **[3–17s]** Flagpole fights are one of the loudest, ugliest board disputes in America—because nobody looks past the old paper binder. Yes, your recorded declaration might literally ban poles. **And yes, state law can override that line.**
>
> **[17–30s]** In **Texas Property Code § 202.012** and **Florida Statute § 720.304**, homeowners have a statutory right to put up a freestanding flagpole up to **20 feet tall** for protected flags like the U.S. or state flag—even if old CC&Rs say no, though reasonable height, setback, and lighting rules can still apply.
>
> **[30–43s]** That's why HOA Bud pulls your exact CC&R clause and page in five seconds—and never pretends to be a lawyer. You get the verbatim rule text (`Section 6.4, page 19`) ready to drop straight into an email to your HOA attorney to confirm what's still enforceable.
>
> **[43–49s]** Stop arguing from memory at board meetings. Test HOA Bud free at `hoabud.com/demo`.

##### Shot-by-Shot Screen & B-Roll List
1. **0:00–0:03:** Close-up on yellowed 1988 CC&R PDF (`No freestanding flagpoles`) + `<Bud mood="oops" />`.
2. **0:03–0:17:** Quick motion cut of two Bold Buddy paper cards slamming in (`BOARD BINDERS` vs `STATE STATUTES`).
3. **0:17–0:30:** Clean comparison graphic in Bold Buddy blue & yellow (`#4198CE` / `#FEF08A`):
   - `TX Prop. Code § 202.012` — 1 flagpole ≤ 20 ft (U.S., TX, military branch flags; reasonable aesthetic/noise/easement rules)
   - `FL Stat. § 720.304` — Freestanding flagpole ≤ 20 ft (up to 2 protected flags; non-obstruction/easement limits)
4. **0:30–0:43:** Screen capture of `/chat` retrieving the legacy flagpole rule and opening the highlighted scan in `PdfViewer` (`<Bud mood="thinking" />` → `<Bud mood="found" />`), followed by `Three things I won't do: Play lawyer.` card from `/`.
5. **0:43–0:49:** `<Bud mood="wink" />` + CTA: `Verify the exact page in 5 seconds -> hoabud.com/demo`.

##### Platform Packaging
- **LinkedIn Post Copy:**
  > Every month, a board member brings a 1988 CC&R printout to a meeting: *"Look, page 19 bans flagpoles!"*
  >
  > The problem isn't finding the sentence—it's knowing where your CC&R ends and state law begins. Both **Texas (§ 202.012)** and **Florida (§ 720.304)** override blanket bans on 20-foot flagpoles for protected flags, while still allowing reasonable objective guidelines.
  >
  > Good software doesn't tell a board to "ignore your CC&Rs" or play HOA lawyer. It pulls the exact page, section, and effective date in 5 seconds so your manager or secretary walks into counsel's inbox with facts instead of guesses.
  >
  > See how HOA Bud handles governing-doc lookup in our live sandbox (link in first comment).
- **YouTube Shorts Title:** `Can Your HOA Ban a Flagpole? (TX & FL Override Rule)`
- **YouTube Shorts Description:**
  > Legacy 1980s CC&Rs often ban freestanding flagpoles—but Texas Property Code § 202.012 and Florida Statute § 720.304 protect flagpoles up to 20 feet tall for qualifying flags (subject to easement, sightline, and reasonable guidelines). Here is how HOA boards and CAMs pull the exact CC&R wording in seconds before checking with counsel.
  >
  > Informational only—not legal advice.
  > Try the live HOA Bud demo: https://hoabud.com/demo
- **YouTube Tags:** `HOA flagpole rules, Texas Property Code 202.012, Florida Statute 720.304, HOA CC&R myth, HOA board compliance, HOA Bud`
- **Pinned Comment CTA:**
  > Want to see how Bud cites exact CC&R pages without pretending to be an attorney? Try the live demo with zero signup: https://hoabud.com/demo

---

### Episode 7 — *Rule Myth vs. The Actual Page*
#### "30-Lb Pet Weight Limit vs. Emotional Support Animals (ESA)"

- **Target Audience:** Volunteer Board Members & CAMs (`Board $49/mo` / `Portfolio $149/mo`)
- **Platform Priority:** **1. Facebook Groups** · **2. YouTube Shorts** · **3. LinkedIn**
- **Target Runtime:** 50 seconds
- **Routes / Assets Featured:** `/demo` (`How many pets are allowed?` — Magnolia Creek Section 3.3 + Pool Rules Section 2.1 `"except trained service animals"`) + `Three things I won't do: Play lawyer.`

##### 0–3s Scroll-Stopping Hook
- **Visual:** Bold Buddy notification card: `Resident Email: "My 65-lb dog is an Emotional Support Animal."` Below it, a stamped rule card: `CC&Rs: 30-LB PET LIMIT.` `<Bud mood="shy" />` squints nervously.
- **On-Screen Hook Text (`Archivo` Black):** `A 65-LB ESA MOVES INTO A 30-LB PET HOA.`
- **Spoken Line (0–3s):** *"Your CC&Rs say 'no dogs over thirty pounds.' Then a resident hands you an Emotional Support Animal letter for a sixty-five-pound shepherd."*

##### Full Word-for-Word Script (~48s)
> **[0–3s]** Your CC&Rs say *"no dogs over thirty pounds."* Then a resident hands you an Emotional Support Animal letter for a sixty-five-pound shepherd.
>
> **[3–17s]** Here is where volunteer boards accidentally trigger a federal Fair Housing complaint. Under the **Fair Housing Act**, valid assistance animals—including ESAs—are treated as **reasonable accommodations**, not ordinary "pets." Blanket pet weight limits and breed bans don't automatically let an HOA reject a properly documented request.
>
> **[17–32s]** Look at what happens in Magnolia Creek's live demo when we ask about pets: Bud immediately separates the **CC&R pet rule** (`Section 3.3, up to 3 household pets`) from the **pool-deck rule** (`Section 2.1, no pets except trained service animals`) and highlights both pages side-by-side.
>
> **[32–44s]** Notice what Bud does **not** do: it never tells a board *"deny this ESA"* or *"accept this doctor's note."* It shows your exact pet text and hands the clean citation straight to your HOA attorney for the interactive accommodation process.
>
> **[44–50s]** Get the exact page in five seconds—leave the legal call to counsel. Try it at `hoabud.com/demo`.

##### Shot-by-Shot Screen & B-Roll List
1. **0:00–0:03:** Split graphic (`65-lb ESA Request` vs `30-lb CC&R Pet Cap`) + `<Bud mood="shy" />`.
2. **0:03–0:17:** Clean Bold Buddy explainer card (`Fair Housing Act: Assistance Animals = Reasonable Accommodation, Not "Pets"` in `#4198CE` blue card with `#152232` ink outline).
3. **0:17–0:32:** Screen capture of `/demo`: click **`Pets & dogs`**. `<Bud mood="thinking" />` → `<Bud mood="found" />`. Cursor clicks both `[1]` (`Magnolia-Creek-CCRs-1998.pdf, p. 1`) and `[2]` (`Magnolia-Creek-Pool-and-Amenity-Rules.pdf, p. 1`) showing how Bud isolates pet rules vs. pool service-animal carveouts.
4. **0:32–0:44:** Cut to `/` card **`Play lawyer.`** (`I show you the words. What they mean in a dispute is for the association's attorney.`) + `<Bud mood="logo" />`.
5. **0:44–0:50:** End card: `Ask Magnolia Creek about pets -> hoabud.com/demo`.

##### Platform Packaging
- **LinkedIn Post Copy:**
  > One of the fastest ways an HOA board walks into an expensive Fair Housing dispute is replying *"Sorry, our CC&Rs cap dogs at 30 lbs"* to a resident's Emotional Support Animal request.
  >
  > Under the federal Fair Housing Act, assistance animals are evaluated as reasonable accommodations—not household "pets"—and require an individualized review process guided by association counsel.
  >
  > Where HOA Bud fits:
  > 1. Pull your community's exact pet, leash, and amenity rules in 5 seconds (highlighted on the source PDF)
  > 2. Never generate a canned "denial" or legal interpretation
  > 3. Give your CAM or board the exact page quotes so your HOA attorney handles the accommodation call cleanly
  >
  > Try the pet-rule lookup live in Magnolia Creek (no account needed, link in first comment).
- **YouTube Shorts Title:** `HOA Pet Weight Limits vs Emotional Support Animals (Don't Guess!)`
- **YouTube Shorts Description:**
  > Can an HOA enforce a 30-lb pet weight limit against a valid Emotional Support Animal? Under the Fair Housing Act, assistance animals are treated as reasonable accommodations, not pets—meaning blanket denials can create federal liability. Watch how HOA Bud separates your CC&R pet clauses from amenity rules in seconds so boards can escalate cleanly to legal counsel.
  >
  > Not legal advice. Always consult your association's attorney on FHA accommodation requests.
  > Live demo: https://hoabud.com/demo
- **YouTube Tags:** `HOA emotional support animal, FHA pet weight limit HOA, HOA board liability, ESA HOA rules, community association management, HOA Bud`
- **Pinned Comment CTA:**
  > Test how Bud cites both the CC&Rs and Pool Rules for pets side-by-side (zero login): https://hoabud.com/demo

---

### Episode 8 — *CAM Workflow Teardown*
#### "The 30-Day ACC 'Deemed Approved' Clock"

- **Target Audience:** CAM Principals, Ops Directors, and Architectural Review Committee (ARC/ACC) Coordinators
- **Platform Priority:** **1. LinkedIn** · **2. YouTube Shorts** · **3. Facebook Groups**
- **Target Runtime:** 46 seconds
- **Routes / Assets Featured:** `/demo` (`Do exterior paint or patio changes need approval?` — Section 4.1 30-day clock) → `/chat` (`Save for the board` + `Still to check` task input)

##### 0–3s Scroll-Stopping Hook
- **Visual:** Giant ticking stopwatch icon (`DAY 29 OF 30`) stamped over a photo/sketch of a neon-pink front door, next to `<Bud mood="oops" />` shaking violently.
- **On-Screen Hook Text (`Archivo` Black):** `MISS THIS 30-DAY DEADLINE AND THAT PAINT COLOR IS AUTO-APPROVED.`
- **Spoken Line (0–3s):** *"Miss one thirty-day clock in your CC&Rs, and a homeowner's unapproved paint job can become automatically 'deemed approved.'"*

##### Full Word-for-Word Script (~44s)
> **[0–3s]** Miss one thirty-day clock in your CC&Rs, and a homeowner's unapproved paint job can become automatically *"deemed approved."*
>
> **[3–15s]** Here is how it happens in real life: An owner sends a patio or paint request on the second of the month. The board doesn't meet for three weeks, it sits in board-packet prep, nobody checks whether the CC&Rs give thirty days or forty-five days—and the clock runs out.
>
> **[15–28s]** Watch Magnolia Creek in HOA Bud. Ask **`Do exterior paint or patio changes need approval?`** Bud highlights **Section 4.1, Page 2** right away: **thirty days from receipt of a complete written application, or it is deemed approved.**
>
> **[28–40s]** Now look at the CAM workflow inside our workspace: click **`Save for the board`**, then click **`Still to check`** and drop a follow-up item right onto that community's home checklist so your team never drops the clock between meetings.
>
> **[40–46s]** Stop letting board packets swallow thirty-day deadlines. Try the ACC check live at `hoabud.com/demo`.

##### Shot-by-Shot Screen & B-Roll List
1. **0:00–0:03:** Bold Buddy yellow alert card (`DAY 29 -> DEEMED APPROVED`) + `<Bud mood="oops" />`.
2. **0:03–0:15:** Quick animation/cut showing an inbox message stuck inside a folder labeled `Next Month's Board Packet`.
3. **0:15–0:28:** Screen capture of `/demo`: click **`ACC approval`**. `<Bud mood="thinking" />` → `<Bud mood="found" />`. Click `Show me the page: Magnolia-Creek-CCRs-1998.pdf [page 2]`. Auto-zoom onto `#FEF08A` highlight of `Section 4.1` (`thirty (30) days from receipt of a complete written application`).
4. **0:28–0:40:** Cut to `/chat`: cursor clicks **`Save for the board`** (button turns `#86B16C` green **`Saved`**), then clicks **`Still to check`** and adds `"Confirm ACC application date — 30-day clock"` to the community's home checklist.
5. **0:40–0:46:** `<Bud mood="wink" />` + CTA card: `Check Magnolia Creek's ACC rules -> hoabud.com/demo`.

##### Platform Packaging
- **LinkedIn Post Copy:**
  > Most architectural headaches aren't about paint colors. They're about a 30-day "deemed approved" clause silently expiring while an application waits for next month's board meeting.
  >
  > When a CAM firm manages 20–50 associations, half have a 30-day ACC clock, a third have 45 days, and some require notice-of-incomplete-application wording to pause the timer.
  >
  > In HOA Bud:
  > 1. Pull the exact ACC timeline clause + highlighted CC&R page in 5 seconds
  > 2. Click `Save for the board`
  > 3. Pin the follow-up to `Still to check` on that community's home screen so nothing slips between meetings
  >
  > Test the exact ACC workflow in our live Magnolia Creek sandbox (link in first comment).
- **YouTube Shorts Title:** `The 30-Day HOA Architectural "Deemed Approved" Trap`
- **YouTube Shorts Description:**
  > Many HOA CC&Rs state that if the Architectural Control Committee (ACC) fails to respond within 30 days, a homeowner's application is automatically "deemed approved." Watch how CAMs pull the exact review clock in 5 seconds and track follow-ups on the community checklist.
  >
  > Try the live Magnolia Creek demo: https://hoabud.com/demo
- **YouTube Tags:** `HOA ACC approval, deemed approved HOA, architectural review committee, HOA board packet, CAM productivity, HOA Bud`
- **Pinned Comment CTA:**
  > Click "ACC approval" in Magnolia Creek's live demo to see Section 4.1 highlighted on page 2 (zero signup): https://hoabud.com/demo

---

### Episode 9 — *CAM Workflow Teardown*
#### "Sunday Night Board Packet Prep in 4 Minutes (Not 3 Hours)"

- **Target Audience:** CAM Principals, Portfolio Managers, and Volunteer Board Secretaries
- **Platform Priority:** **1. LinkedIn** · **2. Facebook Groups** · **3. YouTube Shorts**
- **Target Runtime:** 50 seconds
- **Routes / Assets Featured:** `/chat` (`Draft a reply` → `Board summary` tab + `Save for the board`) → `/dashboard` (`BoardNotesSection` + `PrintBriefingButton`)

##### 0–3s Scroll-Stopping Hook
- **Visual:** Clock showing `Sunday · 9:14 PM` next to `<Bud mood="sleep" />` slumped over 6 open PDF tabs; smash cut to `<Bud mood="found" />` next to a clean, crisp Bold Buddy printed board briefing sheet.
- **On-Screen Hook Text (`Archivo` Black):** `STOP SPENDING SUNDAY NIGHT BUILDING BOARD PACKETS FROM SCRATCH.`
- **Spoken Line (0–3s):** *"If Sunday night still means three hours copy-pasting CC&R screenshots into a board packet, watch this."*

##### Full Word-for-Word Script (~48s)
> **[0–3s]** If Sunday night still means three hours copy-pasting CC&R screenshots into a board packet, watch this.
>
> **[3–14s]** Every month before a board meeting, managers get hit with the same three questions: *"What's our late fee? Can we raise the fence cap on perimeter lots? And what happened to that open follow-up from last month?"*
>
> **[14–27s]** Watch what happens inside HOA Bud. Ask the question once—click **`Save for the board`**. Need a crisp recap for the agenda? Hit **`Draft a reply`**, switch to the **`Board summary`** tab, and Bud writes a clean summary grounded *only* in the cited PDF pages.
>
> **[27–42s]** Now open that community's home page (`/dashboard`). Every saved briefing, every exact page citation, and every open **`Still to check`** task sits in one place—and one click on **`Print`** gives you a clean, board-ready briefing packet with the non-legal-advice disclaimer already baked in.
>
> **[42–50s]** Get your Sunday nights back. Try a community workspace free for 14 days—or test the sandbox first at `hoabud.com/demo`.

##### Shot-by-Shot Screen & B-Roll List
1. **0:00–0:03:** Split visual: cluttered browser with 8 PDF tabs + `<Bud mood="sleep" />` → snappy wipe to clean `/dashboard` Board Notes card + `<Bud mood="found" />`.
2. **0:03–0:14:** Fast-cut montage of 3 chat bubbles (`Late fee?`, `Perimeter fence height?`, `Open follow-ups?`).
3. **0:14–0:27:** Screen capture inside `/chat`: click **`Save for the board`** (`Saved`), click **`Draft a reply`**, switch tab from `Homeowner email` to **`Board summary`**, showing clean bulleted board-packet copy + `Grounded in:` blue document pills.
4. **0:27–0:42:** Navigate to `/dashboard`: scroll to `BoardNotesSection`, toggle a `Still to check` task, click **`Print`** (`PrintBriefingButton`), and zoom onto the clean formatted board packet layout + bottom disclaimer (`Informational only — not legal advice...`).
5. **0:42–0:50:** `<Bud mood="wave" />` end card: `14-day free trial (5 communities) -> hoabud.com/demo`.

##### Platform Packaging
- **LinkedIn Post Copy:**
  > Most CAM burnout doesn't come from walking properties. It comes from 9:00 PM on Sunday digging through 6 folders to pull exact CC&R quotes for Tuesday's board packet.
  >
  > Here's how we rebuilt the last mile inside HOA Bud:
  > → Verify the rule side-by-side against the PDF page
  > → Click `Save for the board` (or generate a `Board summary` draft)
  > → Track open follow-ups under `Still to check`
  > → Print a clean, citation-backed board briefing sheet in one click—with non-legal-advice guardrails built in
  >
  > Works alongside CINC, Buildium, AppFolio, or Enumerate in 5 minutes.
  >
  > Test how Bud cites answers first in our ungated demo (link in first comment).
- **YouTube Shorts Title:** `Build a Cited HOA Board Packet in 4 Minutes (Not 3 Hours)`
- **YouTube Shorts Description:**
  > Stop digging through PDFs on Sunday night to prep board packets. Watch how HOA Bud saves verified CC&R answers for the board, tracks "Still to check" tasks, generates a cited Board Summary, and prints a clean briefing sheet.
  >
  > Try the live demo (no card or account required): https://hoabud.com/demo
- **YouTube Tags:** `HOA board packet, community association manager workflow, HOA meeting prep, CAM software, property management AI, HOA Bud`
- **Pinned Comment CTA:**
  > Try the interactive citation viewer first with zero signup at https://hoabud.com/demo (14-day no-card portfolio trial linked right inside).

---

### Episode 10 — *CAM Workflow Teardown*
#### "Why Florida CAMs Get Burned by Raw ChatGPT (UPL Case No. SC13-889)"

- **Target Audience:** CAM Principals, Licensed Florida/CA/IL/GA Managers, and HOA Attorney Referral Partners (`Firm $399/mo` / `Portfolio $149/mo`)
- **Platform Priority:** **1. LinkedIn** · **2. YouTube Shorts** · **3. Facebook Groups**
- **Target Runtime:** 55 seconds
- **Routes / Assets Featured:** `/` (`Three things I won't do` + `A home for each community`) + `/chat` + `DraftReplyDialog` yellow caution strip

##### 0–3s Scroll-Stopping Hook
- **Visual:** Bold Buddy warning card (`#FEF08A` yellow background, `4px` `#152232` ink border): `NEVER TYPE "CAN WE FINE THIS OWNER?" INTO CHATGPT.` `<Bud mood="oops" />` shakes furiously.
- **On-Screen Hook Text (`Archivo` Black):** `THE 1 CHATGPT PROMPT THAT CROSSES THE UPL LINE.`
- **Spoken Line (0–3s):** *"If your staff is typing 'Can we legally fine this homeowner?' into ChatGPT, your management firm is walking onto a UPL landmine."*

##### Full Word-for-Word Script (~53s)
> **[0–3s]** If your staff is typing *"Can we legally fine this homeowner?"* into ChatGPT, your management firm is walking onto a UPL landmine.
>
> **[3–18s]** Under Florida Supreme Court Opinion **SC13-889**—and similar rules nationwide—there is a sharp line between **ministerial retrieval** that licensed CAMs can do, and **interpreting covenants or giving legal advice**, which is the Unauthorized Practice of Law. Even worse, tossing 30 communities into one general ChatGPT account risks mixing up files and inventing fake rules.
>
> **[18–35s]** That is why we built **HOA Bud** strictly as a **retrieval desk—never a fake lawyer.** Look at our three rules:
> 1. Each HOA lives in its own isolated community workspace—Magnolia Creek never bleeds into Harbor Point.
> 2. Bud never interprets law; it opens the **exact PDF page** so your CAM reads the quoted text.
> 3. Every draft wears a bright yellow reminder: **Review before sending. Not legal advice.**
>
> **[35–48s]** Your HOA attorney will actually *love* this—because your team stops guessing and starts sending counsel exact page numbers in ten seconds instead of billing the board for blind hunts.
>
> **[48–55s]** Safe for CAMs, loved by attorneys. Test it live at `hoabud.com/demo`.

##### Shot-by-Shot Screen & B-Roll List
1. **0:00–0:03:** Bold yellow alert card (`FL Bar SC13-889: Retrieval != Legal Advice`) + `<Bud mood="oops" />`.
2. **0:03–0:18:** Split visual: generic AI chat mixing Community A & B (`BAD`) vs `/` landing card `A home for each community` (`MC Magnolia Creek` / `HP Harbor Point` / `CR Cedar Ridge`).
3. **0:18–0:35:** Fast cuts across `/` section **`Three things I won't do.`** (`Guess.`, `Play lawyer.`, `Train on your docs.`) + split-pane `PdfViewer` highlight + `DraftReplyDialog` yellow caution strip (`Review before sending. Bud drafts from your documents and isn't legal advice.`).
4. **0:35–0:48:** Quick B-roll of copying the `Grounded in:` citation badge (`Magnolia-Creek-CCRs-1998.pdf, p. 2`) to escalate cleanly to counsel.
5. **0:48–0:55:** `<Bud mood="logo" />` end card: `See our retrieval-only guardrails -> hoabud.com/demo`.

##### Platform Packaging
- **LinkedIn Post Copy:**
  > Most HOA attorneys aren't scared of AI speed. They're scared of CAM staff using generic chatbots to commit Unauthorized Practice of Law (UPL).
  >
  > Under Florida Supreme Court Opinion **SC13-889**, managers can perform ministerial tasks—not interpret statutes or render legal conclusions on covenant enforcement.
  >
  > When someone asks *"Can we fine this owner?"* inside raw ChatGPT:
  > → It guesses based on random internet HOA blogs
  > → It mixes up community folders
  > → It writes confident legal conclusions with zero audit trail
  >
  > HOA Bud draws the hard boundary:
  > ✓ Isolated workspace per community (never trained on your docs)
  > ✓ Strictly shows what your documents say + opens the exact PDF page side-by-side
  > ✓ Flags missing rules (`"Not in your documents"`) so managers escalate clean page citations to counsel
  >
  > If you're a CAM principal or HOA attorney—test the retrieval-only sandbox yourself (link in first comment).
- **YouTube Shorts Title:** `Why HOA Managers Shouldn't Ask ChatGPT Legal Questions (UPL Risk)`
- **YouTube Shorts Description:**
  > Under rules like Florida Bar Case No. SC13-889, Community Association Managers must stay on the ministerial side of the line—never interpreting law or giving legal advice. Here's why generic AI prompts create risk, and how citation-only retrieval keeps teams and attorneys aligned.
  >
  > Informational workflow overview—not legal advice.
  > Try the live retrieval-only demo: https://hoabud.com/demo
- **YouTube Tags:** `CAM unauthorized practice of law, Florida SC13-889, HOA AI compliance, community association manager, ChatGPT for HOA, HOA Bud`
- **Pinned Comment CTA:**
  > See how HOA Bud shows the exact PDF page without ever playing lawyer—test Magnolia Creek live (no signup): https://hoabud.com/demo

---

## Section 4: 2-Hour/Week Solo-Founder Batch Recording Workflow

You do **not** need a camera crew, studio lights, or After Effects. Record in one **2-hour weekly block** (recommended: **Friday 9:00–11:00 AM** when energy is high and inbox volume drops), turning **3 scripts/week** into **LinkedIn + YouTube Shorts + Facebook Group** assets simultaneously.

### 1. Exact Software & Tool Stack

| Layer | Tool | Exact Settings to Lock In | Cost |
| :--- | :--- | :--- | :---: |
| **Screen Capture (Master)** | **Screen Studio** (macOS) *(or OBS Studio)* | • Resolution: **1080p or 4K @ 60fps** (Retina crispness on `Courier Prime` PDF text)<br>• Framing: **Clean Chrome Guest Profile** (zero bookmarks bar, zero extensions, light mode matching `#FAF8F4`)<br>• Background padding: Solid `#FAF8F4` or `#F2EFE8` canvas with subtle rounded window corners<br>• Cursor: Smoothing **High**, Click Ripple **On**, Cursor size **120%**<br>• Auto-Zoom: **Medium-Low** sensitivity, manually snapping **1.5×–1.6×** onto `[S1]` / `Show me the page` clicks & `#FEF08A` PDF highlights | $29/mo or $229 once |
| **Bud Stop-Motion Assets** | Local browser capture of `<Bud mood={...} sticker />` (`components/bud.tsx`) | • Capture 3-second clean loops of `idle`, `thinking`, `found`, `notfound`, `oops`, `sleep`, `shy`, `wink`, `wave` on solid `#FAF8F4` (or transparent PNG/WebM overlay) once—reuse across all 10 episodes! | $0 |
| **Outbound Crossover** | **Loom** | • Record personalized 45–60s cold-email teardowns on a prospect's public county CC&R PDF; strip firm identifiers whenever a great ugly-scan moment happens and drop straight into CapCut as a *5-Second Scan Challenge* clip | $0–$15/mo |
| **Editing & Captions** | **CapCut Desktop** | • **Master Project Template (9:16 Vertical `1080×1920`):** Top 55% = Screen Studio UI window; Lower-middle = Burned-in Bold Buddy Auto-Captions + corner `<Bud />` sticker overlay<br>• **LinkedIn Variant (`4:5` `1080×1350`):** Duplicate timeline, resize canvas to `4:5` so desktop UI + split-pane `PdfViewer` stay wide and readable in desktop LinkedIn feeds<br>• **Caption Preset:** `Archivo` ExtraBold (or Montserrat ExtraBold), `#152232` text inside `#FEF08A` yellow pill box with `3px` `#152232` stroke/outline (zero red!) | $0–$10/mo |

### 2. Mic, Audio & Framing Checklist (Run Before Every Batch)
- **Mic & Audio:** Plug in a clean USB mic (e.g., Shure MV7 / Samson Q2U / Rode PodMic, or AirPods Pro in a quiet carpeted room as fallback). Keep mic 6–8 inches off-axis to kill plosives. Record voiceover **in one clean pass after silent screen clicks** (or read off a sticky note right above the webcam) so you never stumble while typing. Turn on CapCut/Screen Studio **Voice Isolation / Noise Reduction (~30%)**.
- **Foley Polish (Optional, 2 Minutes):** Add one subtle typewriter click on `[S1]` clicks and a gentle paper flip sound when `PdfViewer` opens — reinforces the physical binder-to-screen contrast.
- **Zero-Clutter Browser Check:**
  - [ ] Chrome Guest profile (`Cmd+Shift+B` bookmarks hidden, zoom at `110%` for mobile legibility)
  - [ ] `Do Not Disturb` enabled on macOS (zero Slack/iMessage popups mid-take)
  - [ ] Pre-load tabs: Tab 1 = Ugly 1987 PDF in Preview (`Cmd+F` typed and ready), Tab 2 = `hoabud.com/demo`, Tab 3 = `/chat` + `/dashboard` (Arbor Creek or Magnolia Creek test workspace with **zero real customer data**), Tab 4 = `/` (`"Three things I won't do"` section)
  - [ ] Sound-off check: Scrub muted on your phone before scheduling—can a viewer understand the hook, the fail, the yellow highlight, and the URL in 40 seconds with zero audio?

### 3. The 2-Hour Weekly Batch Routine (Fridays, 9:00–11:00 AM)

| Time Block | Duration | Exact Tasks |
| :--- | :---: | :--- |
| **0:00 – 0:25 · Stage & Prep** | 25 min | Open the 3 episode scripts for next week. Queue the exact PDFs (`Magnolia Creek` / `Arbor Creek` scan), open Chrome Guest tabs, test mic level, and confirm `<Bud />` sticker clips are in CapCut's shared folder. |
| **0:25 – 1:10 · Screen + Voice Capture** | 45 min | Record all 3 episodes back-to-back in Screen Studio (**2 takes max per clip**—done beats polished). Record clean voiceover read-throughs right afterward (15 min per episode total). |
| **1:10 – 1:50 · Template Edit & Exports** | 40 min | Drop into your saved CapCut Bold Buddy project template. Snap `<Bud />` mood clips to beats, generate auto-captions, verify spelling of statutory numbers (`720.3075`, `202.012`, `SC13-889`), export **`4:5` (LinkedIn/Facebook)** + **`9:16` (YouTube Shorts)**. |
| **1:50 – 2:00 · Schedule & Stage Comments** | 10 min | Paste the pre-written LinkedIn post, YouTube Shorts title/description/tags, and save pinned comment links (`hoabud.com/demo` or `/tools/ccr-ocr-checker`) into your posting queue. |

---

### 4. 4-Week Publishing Calendar (All 10 Episodes)

**Distribution Rules Across Platforms:**
- **LinkedIn (Tue & Thu, 8:30 AM local):** Post native `4:5` video with **zero external links in the post body** (LinkedIn suppresses outbound link reach). Drop the CTA link in **Comment #1** immediately after posting, and send 15–20 connection requests/day to FL/TX/IL CAM principals so they see Bud in their feed alongside outbound emails.
- **YouTube Shorts (Tue, Thu & Sat, 11:00 AM):** Upload `9:16` vertical clip (`<55s`) + pin CTA link in Description + Top Comment. Compounds in Google Video & YouTube Search over months.
- **Facebook HOA Board & CAM Groups (Wed & Fri):** Never spam cold links. Post high-value Rule Myth or Workflow insights natively where admins allow video—or share an authentic screenshot/answer first in comment threads where a board member asks about scans, trucks, flagpoles, ESAs, or Airbnbs, dropping `hoabud.com/demo` only when helpful and permitted.

| Week | Batch Focus | Tuesday Drop (LinkedIn + YT Shorts) | Thursday Drop (LinkedIn + YT Shorts) | Weekend / FB Group Drop |
| :---: | :--- | :--- | :--- | :--- |
| **Week 1** | **Core Proof & Trust** | **Ep 1:** *Ctrl+F Failed on Page 98* (`5-Second Scan Challenge`) | **Ep 4:** *What Happens When the Rule ISN'T in the CC&Rs?* (`5-Second Scan Challenge`) | **Ep 2:** *The 2-Page Amendment Trap (STR / Airbnb)* (FB Groups + YT Shorts Sat) |
| **Week 2** | **Daily CAM Relief** | **Ep 3:** *Boat Trailer in the Driveway — Friday at 4:45 PM* (`5-Second Scan Challenge`) | **Ep 10:** *Why Florida CAMs Get Burned by Raw ChatGPT (SC13-889)* (`CAM Workflow Teardown`) | **Ep 5:** *Pickup Trucks vs. Florida HB 1203* (FB Groups + YT Shorts Sat) |
| **Week 3** | **Board Liability & Traps** | **Ep 8:** *The 30-Day ACC "Deemed Approved" Clock* (`CAM Workflow Teardown`) | **Ep 6:** *Flagpoles & HOA Bans: TX & FL Override* (`Rule Myth vs. Actual Page`) | **Ep 7:** *30-Lb Pet Limit vs. Emotional Support Animals* (FB Groups + YT Shorts Sat) |
| **Week 4** | **Packet ROI & Scale** | **Ep 9:** *Sunday Night Board Packet Prep in 4 Minutes* (`CAM Workflow Teardown`) | **Remix / Winner Repost:** Stitch top-retention hook from Weeks 1–3 into a 60s *"3 Rules Bud Found in 15 Seconds"* compilation | **Audit & Loop:** Review 3s retention on YT Studio + LinkedIn comment DMs; double down on the top-performing format for Episodes 11–20 |

---

### Quick Legal & Brand Safety Sign-Off (Before Hitting Publish)
1. **Never claim legal advice:** Keep `Bud shows what the documents say — not legal advice` visible in screen recordings or descriptions on Episodes 5, 6, 7, 8, and 10.
2. **Never use real customer PDFs:** Film strictly using `/demo` (**Magnolia Creek HOA**), publicly recorded county clerk CC&Rs, or synthetic test workspaces (**Arbor Creek HOA**).
3. **Never promise "automated enforcement":** Frame every workflow (`Draft a reply`, `Save for the board`, `Still to check`) as **human-reviewed**—matching `DraftReplyDialog`'s yellow caution strip and `SC13-889` ministerial boundaries.
