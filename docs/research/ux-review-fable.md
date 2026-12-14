# HOA Bud UI/UX review and redesign proposal (Fable)

Reviewed 2026-12-14 on `feat/v2-rebuild` at `http://localhost:3200`, driven with Playwright (Chrome, 1440x900 and 390x844, light and dark). Screenshots are in [`ux-screens-fable/`](ux-screens-fable/). Proposals only: no app code, config or commits were touched.

## Verdict

The rebuild is clean, and it is no longer "crap". It is also anonymous. It looks like the assistant-ui starter with a blue button, and the one thing the whole company is selling, **"cited to the exact page"**, is not true in the product today:

- On desktop, the citation for a paint question opens the **parking** page.
- On a phone, the citation opens a **150 px blank strip**.
- An answer that says "I found nothing" still shows a **source chip**.

Fix proof first. Everything else (brand, landing, onboarding) is about making that proof visible within 60 seconds of arriving. HOAi sells "a fleet of agents" through a sales call. HOA Bud can win on the opposite: self-serve, and every sentence checkable in one click.

## 1. Top 15 problems, ranked by severity

| # | Problem | Evidence | Likely source |
|---|---|---|---|
| 1 | **Citations do not land on the cited passage.** "Can I paint my front door?" is answered from Article 3 (page 2), but the chip reads `magnolia-rules.pdf, pp. 1-3` and opens page 1, "Article 1. Parking". The label is a chunk's page range, and the link always uses the chunk's first page. A manager who checks once and finds the wrong page will not trust it again. | [chat-pdf-panel-light.png](ux-screens-fable/chat-pdf-panel-light.png) | `lib/rag/retrieval.ts:81-89` (`citationHref` uses `pageStart`, `citationTitle` prints the range), `lib/ingestion/chunking.ts` (1,400-char chunks span pages), `app/api/chat/route.ts:150-175` |
| 2 | **The mobile document viewer is broken.** The bottom sheet renders 199 px tall with a 150 px empty iframe. `h-[85svh]` loses to the sheet's own `data-[side=bottom]:h-auto`. Even when sized, iOS Safari and Android Chrome do not render multi-page PDFs in an iframe. | [chat-pdf-sheet-mobile.png](ux-screens-fable/chat-pdf-sheet-mobile.png) | `components/chat/document-panel.tsx:44,65`, `components/ui/sheet.tsx:65` |
| 3 | **Sources are shown whether or not they were used.** The "no information about pool hours" answer still lists `[S1] magnolia-rules.pdf, pp. 1-3`. Every retrieved chunk is emitted as a source. Inline `[S1]` is dead text, not a link. | [chat-followup-unknown.png](ux-screens-fable/chat-followup-unknown.png) | `app/api/chat/route.ts:156-164`, `components/chat/message-sources.tsx`, `components/assistant-ui/elements/markdown-text.tsx`, `lib/rag/prompt.ts:12` |
| 4 | **First run is a dead end.** Sign up, name a "management company", name a community, land on an empty library. No sample community, no demo documents, nothing to ask. The question typed on the landing page is parked behind upload plus indexing. | [welcome-step1-workspace.png](ux-screens-fable/welcome-step1-workspace.png), [firstrun-documents-empty.png](ux-screens-fable/firstrun-documents-empty.png), [firstrun-chat-no-docs.png](ux-screens-fable/firstrun-chat-no-docs.png) | `components/auth/welcome-forms.tsx`, `app/welcome/page.tsx`, `components/documents/empty-states.tsx`, `components/chat/property-chat.tsx:51-69` |
| 5 | **Nobody can pay.** Starter is "Set at launch" on the landing page and "Available soon" (disabled) in the app. Billing shows developer copy to users: "Stripe keys are missing". | [landing-desktop-08.png](ux-screens-fable/landing-desktop-08.png), [settings-billing-light.png](ux-screens-fable/settings-billing-light.png) | `components/blocks/pricing-1.tsx:118`, `components/settings/billing-settings.tsx:139-151` |
| 6 | **The document viewer is the browser's PDF plugin in an iframe.** A dark Chrome toolbar sits inside a light app. There is no highlight, no clause, no "why this page", and the title is `magnolia-rules.pdf, pp. 1-3`. It looks different in every browser. In dark mode it is a white slab. | [chat-pdf-panel-light.png](ux-screens-fable/chat-pdf-panel-light.png), [chat-pdf-panel-dark.png](ux-screens-fable/chat-pdf-panel-dark.png) | `components/chat/document-panel.tsx:22-46` |
| 7 | **Every "Start free" button goes to `/login`,** which greets a new visitor with "Sign in to HOA Bud. Welcome back." They must find the small "Create one" link. | [login-desktop.png](ux-screens-fable/login-desktop.png) | `components/blocks/navigation-1.tsx:68,75,123,129`, `hero-15.tsx:41,117`, `pricing-1.tsx:95,134`, `cta-1.tsx:66,79`, `comparison-6.tsx:216`, `footer-1.tsx:33` |
| 8 | **No visual identity.** Pure neutral shadcn tokens, Geist everywhere, one blue. Nothing says "governing documents" or "you can rely on this". The logo is a full wordmark lockup crushed to 24 px beside the words "HOA Bud" again, so it reads as a smudge. About 200 lines of legacy `--hb-*` and `.hero` CSS are still shipped. | [chat-empty-light.png](ux-screens-fable/chat-empty-light.png) | `app/globals.css`, `app/layout.tsx`, `components/app/app-sidebar.tsx:303-305`, `components/logo.tsx`, `public/assets/hoa-bud-logo.png` |
| 9 | **The landing hero undersells and contradicts itself.** The product shot is a static, stale PNG (old "Send a message..." composer, sources above the answer) whose citation reads "pp. 1-3" under a headline promising the exact page. It is a white rectangle in dark mode and unreadable at 390 px. The ask box is a fake door: type a question, hit a login wall. | [landing-desktop-02.png](ux-screens-fable/landing-desktop-02.png), [landing-dark-02.png](ux-screens-fable/landing-dark-02.png), [landing-mobile-02.png](ux-screens-fable/landing-mobile-02.png) | `components/blocks/hero-15.tsx:36-42,133-152`, `public/assets/product-chat.png` |
| 10 | **Thin answer anatomy.** Waiting is one small pulsing dot for several seconds. Answers have no quoted clause, no section number, no follow-up suggestions, no "draft a reply" action, and no "not legal advice" line. | [chat-streaming-1.png](ux-screens-fable/chat-streaming-1.png), [chat-answer-light.png](ux-screens-fable/chat-answer-light.png) | `components/assistant-ui/elements/thread.aui.tsx:369-372,784-787`, `components/chat/property-chat.tsx:89-96`, `follow-up-suggestions.aui.tsx` |
| 11 | **The landing page has no proof and no rhythm.** Nine gray-on-white sections repeat the same left-aligned eyebrow, H2 and paragraph. No logos, quotes, numbers, security page, founder or video. The comparison is against "searching PDFs by hand", not ChatGPT or HOAi. HOAi opens with 11.8M tasks and 250+ companies. | [landing-desktop-04.png](ux-screens-fable/landing-desktop-04.png), [landing-desktop-07.png](ux-screens-fable/landing-desktop-07.png), [ref-hoai-01.png](ux-screens-fable/ref-hoai-01.png) | `app/page.tsx`, `components/blocks/comparison-6.tsx`, `features-1.tsx` |
| 12 | **Not designed for a portfolio.** The community switcher is a plain dropdown with no search. There is no all-communities view and no cross-community question. Chat history is a flat, truncated list with no dates or search. | [sidebar-community-switcher.png](ux-screens-fable/sidebar-community-switcher.png) | `components/app/app-sidebar.tsx` |
| 13 | **The library is a file list, not a governing-document set.** Raw filenames, no document type, no effective date or "supersedes", no "you are missing Bylaws" checklist, no thumbnail, no OCR-quality signal. | [documents-light.png](ux-screens-fable/documents-light.png) | `components/documents/document-library.tsx`, `upload-controls.tsx`, `document-status-badge.tsx` |
| 14 | **The chat empty state is generic.** The four suggestions are hard-coded, so they ask about pets and fences whether or not the documents cover them. Nothing shows what is in scope ("1 document, 3 pages"). The composer is live with zero documents. The header is one line of text in 1,100 px of white. | [chat-empty-light.png](ux-screens-fable/chat-empty-light.png) | `components/chat/property-chat.tsx:25-30,44-85`, `components/app/page-header.tsx` |
| 15 | **Polish debt.** See the list below. | various | various |

Polish items behind #15:

- Avatar initials disagree: "SE" in the sidebar, "SM" in Team (`app-sidebar.tsx:77` vs `team-settings.tsx:45`).
- Signup uses the native browser validation bubble ([signup-validation.png](ux-screens-fable/signup-validation.png), `components/auth/signup-form.tsx`).
- The header separator floats at the top edge instead of centering (`page-header.tsx`).
- Dialogs blur the whole app for a one-field rename ([sidebar-chat-rename.png](ux-screens-fable/sidebar-chat-rename.png), `components/ui/dialog.tsx:42`).
- Onboarding asks a self-managed board member for a "management company name", and its step 3 is not a step.
- The idle send button looks disabled, and the primary blue washes out in dark mode.
- Upload has three entry points on one screen.

What already works and should be kept: the auth split screen with the example answer, the error states, the mobile sidebar and document cards, the usage meters, and the honest copy tone.

## 2. Patterns worth stealing

- **HOAi** ([ref-hoai-01.png](ux-screens-fable/ref-hoai-01.png)): sales-led ("Let's Talk"), no self-serve, a plain Inter-and-pale-blue site, strong proof numbers, and "works inside Teams, Outlook, Vantaca". Its design is beatable. Its proof is not, yet. Do not fight on "agents"; fight on "try it now, check every sentence".
- **NotebookLM**: "Explore featured public notebooks" is the cure for the empty first run. It also has source-grounded answers with numbered chips that scroll and highlight the passage, and auto-generated suggested questions per source set.
- **Perplexity**: numbered inline citations with hover previews, and a visible "searching, reading 4 sources" step list instead of a dot.
- **Harvey** ([ref-harvey-01.png](ux-screens-fable/ref-harvey-01.png)): serif display on warm paper signals "serious documents" in one glance. Its Review Tables (one question across many documents, each cell cited) is the portfolio feature to copy.
- **Claude and ChatGPT**: a side panel for artifacts, a calm composer, and date-grouped history with search.

## 3. Redesign directions

### A. "Recorded Instrument" (recommended)

Editorial and legal: the product should feel like a well-set document.

- **Type**: a serif display face for headlines and document titles (Newsreader, Source Serif 4 or Instrument Serif). Geist stays for UI. A mono face is used only for citations, for example `CC&Rs §7.3 · p. 14`.
- **Color**: warm paper `#FAF8F3`, ink `#15202B`, one accent "deed blue" `#1B5E86` (a deeper cut of today's `#1d79a7`, so the brand carries over). Marker yellow `#FFE066` is reserved for cited passages, in the answer, the viewer and the landing page. The logo's green is used only for "verified".
- **Density**: medium. Hairline rules, 6 px radii, fewer cards and borders. Tables in Documents and Settings go compact.
- **Motion**: two signature moves only: the highlight sweep across a cited clause, and the document panel sliding in. Nothing bounces.

### B. "Operations Console"

Cool slate, Inter or Geist, 13 px tables, command palette, keyboard-first, portfolio dashboards. Efficient for large management companies. It is also what every B2B tool looks like, including HOAi's world, and it buries the proof story.

### C. "Friendly Neighbor"

Lean into the winking house: rounded sans, soft green and blue, illustrated empty states, playful motion. Warm for volunteer boards. It reads as a consumer toy to managers and attorneys, which is the wrong signal for answers people will quote in violation letters.

### Recommendation

Go with **A**, and borrow B's density for Documents, Settings and portfolio tables. Keep the mascot for small moments only (empty states, the 404 page) and redraw the mark as a single-color glyph that survives at 16 px. The yellow highlight becomes the brand: highlight means proof.

## 4. Improvement backlog

Effort: S is under a day, M is 2 to 4 days, L is a week or more.

### Do this week (high impact, small effort)

| Item | Impact | Effort |
|---|---|---|
| Point all "Start free" links at `/signup`, carrying `next` and the typed question | High | S |
| Fix the mobile sheet height (`!h-[85svh]` or a dedicated full-screen viewer route) | High | S |
| Show only sources the answer cites, and none on "not found" answers | High | S |
| Cite a single page: record per-page offsets in each chunk, label "p. 2", link to that page | High | M |
| Replace the hero PNG with a live, themed component, then re-shoot once #1 is fixed | High | S |
| Set a real Starter price and connect Stripe; remove developer copy from Billing | High | S-M |
| Replace the waiting dot with steps: "Searching 4 documents", "Reading CC&Rs p. 14", "Writing" | Medium | S |
| Fix the initials mismatch, header separator, native validation bubble, dialog blur | Low | S |

### First-run experience

| Item | Impact | Effort |
|---|---|---|
| Seed every new workspace with a read-only **sample community** (real-looking CC&Rs, bylaws, rules, one amendment) so the first question works before any upload | High | M |
| Make the landing ask box real: answer against the sample community without an account, then "Sign up to ask your own documents" | High | M |
| Collapse onboarding to one screen: community name plus drop zone; derive the workspace name from the email domain; ask "management company or self-managed board?" | High | M |
| While indexing, show per-document progress ("OCR page 12 of 48") and let the user chat with the sample community | Medium | M |
| Generate suggested questions from the uploaded documents instead of hard-coding them | Medium | M |
| Send a "your documents are ready" email with three pre-answered questions | Medium | S |

### Trust signals for citations

| Item | Impact | Effort |
|---|---|---|
| Inline numbered chips that replace `[S1]`, with a hover card showing the quoted clause, document, section and page | High | M |
| A quote under each claim, string-matched against source text and marked "verbatim" | High | M |
| A distinct "not covered" state: no sources, a list of what was searched, and "upload a pool policy?" | High | S |
| A conflict callout when an amendment and an older rule disagree, with both cited and dates shown | Medium | M |
| Human document titles ("Rules and Regulations (2024)") instead of filenames | Medium | S |
| A thumbs up/down and "report a wrong citation" control per answer | Medium | S |

### Document viewer

| Item | Impact | Effort |
|---|---|---|
| Replace the iframe with PDF.js (`react-pdf`): own toolbar, theming, identical in every browser | High | M |
| Highlight the cited passage on the text layer and scroll to it; for OCR pages, highlight the page region | High | L |
| A header that explains itself: "Rules and Regulations · Article 3 · page 2 of 3", with previous/next citation | Medium | S |
| Resizable split, remembered width; keep the chat column from jumping when the panel opens | Medium | S |
| Open from the library too, with in-document search and a "ask about this page" button | Medium | M |

### Mobile

| Item | Impact | Effort |
|---|---|---|
| A full-screen viewer with page images rendered server-side or by PDF.js, swipe between citations | High | M |
| A sticky composer with safe-area padding; suggestions as a horizontal scroller | Medium | S |
| Show the community name in the mobile header and make it the switcher | Medium | S |
| Cut the mobile landing page from about 16 screens to about 8 | Medium | S |

### Landing page conversion

| Item | Impact | Effort |
|---|---|---|
| Hero: the live sample question on the left, the highlighted clause on the right, in one viewport | High | M |
| Proof: a 60-second demo video, founder note, security and privacy page, "not legal advice" stance, and real quotes as soon as three pilot users exist | High | M |
| Compare against ChatGPT, generic PDF chat and enterprise HOA suites, not just Ctrl+F | High | S |
| Pricing with a number, a per-community framing and an annual toggle | High | S |
| Break the section rhythm: one dark band, one full-bleed document spread, centered and left layouts alternating | Medium | M |
| A page per audience: management companies, self-managed boards | Medium | M |

### Portfolio and library (after the above)

| Item | Impact | Effort |
|---|---|---|
| A searchable community switcher (Cmd+K) with recent communities and document counts | Medium | S |
| Document type, effective date and "supersedes" fields, auto-detected on upload | Medium | M |
| A coverage checklist per community: CC&Rs, bylaws, rules, amendments, policies | Medium | S |
| Date-grouped, searchable chat history | Low | S |

## 5. "Wow" ideas for a 5-minute demo

1. **Proof Mode.** Click any sentence in an answer. The document slides in with that exact clause swept in marker yellow, and a "verbatim" tick shows the quote was string-matched against the source. Each sentence carries a state: quoted, paraphrased or not found. No competitor shows sentence-level proof, and it turns the tagline into something a manager can see.
2. **Paste the homeowner's email, get the reply.** Paste (or forward) a resident's message. HOA Bud returns a ready-to-send reply in the company's voice, with the clauses quoted and footnoted, plus a one-click variant as a violation notice or board memo. This is the job managers do forty times a day.
3. **The Community Cheat Sheet.** The moment documents finish indexing, HOA Bud produces the twenty questions every manager gets (pets, parking, rentals, fences, fines, approval timelines, quorum, late fees), pre-answered and cited, with conflicts and missing documents flagged. Value arrives before the user types anything, and it exports as a PDF for new staff and board members.
4. **Portfolio Ask.** One question across every community returns a table: "Which of our communities allow short-term rentals?" with forty rows and every cell cited. This is what a management-company owner buys.
5. **Shareable answer links.** A read-only page with the answer and the highlighted clause, to send to a homeowner or the board. It ends arguments, and every link carries the HOA Bud name to a new audience.

## 6. Method notes and caveats

- Screens covered: landing (desktop, mobile, dark), login, signup, forgot password, `/welcome` steps 1 and 2, first-run empty states, chat (empty, streaming, answer, not-covered answer), citation panel (desktop light and dark, mobile sheet), sidebar (community switcher, chat options, rename and delete dialogs, user menu), documents, and all four settings tabs.
- Data created: one new chat in Smoke Management ("Can I paint my front door?", two questions), and a throwaway account `ux-agent+fable@example.com` with workspace "UX Review Fable (test)" and community "Fable Test HOA", needed to see the first-run states. I used the `+fable` suffix to avoid colliding with the parallel review. Rename and delete dialogs were opened and cancelled; nothing was renamed or deleted.
- Not tested: a real upload and indexing run, invitations, Stripe checkout (not configured locally), Safari and Firefox rendering of the PDF iframe, and real iOS or Android devices. The mobile findings come from Chrome at 390 px; the claim about iframe PDFs on phones is from known browser behavior, not a device test.
- Environment: the machine's disk filled up mid-review (about 360 MB free) and the dev server returned 500s for several minutes before recovering after a restart. The dev server was also recompiling throughout, so load times and one mid-stream page reset were not counted as product issues.
