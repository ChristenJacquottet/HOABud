# HOA Bud · Can I send this answer to a resident?

**UX review and redesign proposals · December 14, 2026**  
Local review of `feat/v2-rebuild` at `db78bff` · Smoke Management · Magnolia Creek HOA · 49 captures

**Fix the trip from the answer to the clause before spending another week on the homepage.** I asked who has to approve a front-door paint change. The answer correctly named the Architectural Review Committee and a 30-day response window. I clicked its source and got parking rules. The approval language was one page later, under architectural changes, with no highlight. A manager would have to finish the search themselves.

The best moment came on the next turn. I asked if navy blue was approved. HOA Bud said the documents didn't say, then told me where to check. Keep that restraint. Design the product around the distinction between **what the document says, what the manager can infer and what still needs checking**.

**Recommendation — Choose direction A, the reading desk.** Keep the assistant-ui conversation, shadcn controls, Geist and blue. Give the clause as much visual importance as the answer. Let visitors try that interaction with the sample rules before creating a workspace. Then make the result useful as a resident reply.

| What opened when I clicked | What I found after scrolling |
|---|---|
| [![The answer about paint opens page one, Article 1 Parking](ux-screens/12-panel.png)](ux-screens/12-panel.png) | [![Manual scroll reaches the written approval rule on page two](ux-screens/13-clause.png)](ux-screens/13-clause.png) |
| **Page 1** · Article 1, Parking | **Page 2** · §3.1, Architectural Changes |

The product is already usable. Keep the uncluttered composer, specific starter questions, readable paragraph length, side-by-side panel, helpful handling of unknowns, explicit team role descriptions and legible usage meters. The current shell looks like a good starter kit. It spends more design effort on fitting generic controls into cards than on helping a manager check and reuse an answer.

## 15 problems in severity order

Critical means the primary promise fails in the test. High means a likely obstacle to trust, activation or purchase. Medium marks friction that grows with repeated use. These are product judgments from a walkthrough, with no customer or conversion data. The linked files identify likely causes. No fixes were applied or tested.

### 1 · Critical — The exact-page promise fails on a three-page PDF

[Answer](ux-screens/11-answer.png) · [First click](ux-screens/12-panel.png) · [Actual clause](ux-screens/13-clause.png) · [Marketing example](ux-screens/03-proof.png)

The single link says `pp. 1–3`, the entire file. Its viewer fragment was `page=1&navpanes=0&view=FitH`. Chrome obeyed it. An iframe redesign alone would still open parking. Keep broad retrieval context, then resolve each supporting quote to a page before generating a link. If only a range can be established, call it a range and show a matched excerpt with page choices. Qualify the landing promise until this works.

**Trace** · [chunkPages](../../lib/ingestion/chunking.ts) can combine short pages. [toCitations and citationHref](../../lib/rag/retrieval.ts#L69) retain the range but link to `pageStart`. [viewerSrc](../../components/chat/document-panel.tsx#L22) passes that page on. Check the [sample text](../../scripts/make-sample-pdf.mjs).

### 2 · Critical — On a phone the source is a 150 px strip

[Light](ux-screens/15-mobile-viewer.png) · [Dark](ux-screens/25-mobile-dark.png)

At 390 × 844, opening the citation from the phone layout blurred almost the entire conversation. The bottom sheet measured 199 CSS px, including a 48 px toolbar and border. The PDF got 150 px. I reproduced the height after closing and reopening. Give this sheet an explicit bottom-side height, account for safe areas and lead with a readable quote. Keep the original page one tap away and return focus to the same citation on close.

**Trace** · [DocumentPanelLayout](../../components/chat/document-panel.tsx#L65) asks for `h-[85svh]`. [SheetContent](../../components/ui/sheet.tsx#L65) applies the more specific `data-[side=bottom]:h-auto`. Both classes were present. Scope the override to this viewer.

### 3 · High — The obvious citation is inert, and “Sources” can include unused results

[Live answer](ux-screens/11-answer.png) · [Saved answer](ux-screens/18-reloaded.png) · [Landing illustration](ux-screens/03-proof.png)

I clicked `[S1]` in the sentence. Nothing opened. The muted chip below is the link. The illustration pairs a claim and highlighted quote, while the real interface requires matching a code to a filename. Also, the API emits every hit before the answer exists. The one-file test had a single cited source on the first turn. Extra results are a **code risk** that still needs a multi-document test.

Replace the marker with a focusable **Rules §3.1 · p. 2** control. Hover or focus previews the quote, tap opens it, and the selected claim and passage share a visual state. Distinguish “Cited in this answer” from optional “Also searched.” Never silently convert an unknown label into a verified link.

**Trace** · [AssistantMessage](../../components/assistant-ui/elements/thread.aui.tsx#L757), [MarkdownTextImpl](../../components/assistant-ui/elements/markdown-text.tsx#L47), [MessageSources](../../components/chat/message-sources.tsx#L13), [CitationSource](../../components/chat/citation-source.tsx#L16) and [searchDocuments in POST](../../app/api/chat/route.ts#L147).

### 4 · High — “Start free” welcomes new buyers back

[Hero](ux-screens/01-landing.png) · [Destination](ux-screens/07-login.png) · [Signup](ux-screens/08-signup.png)

The primary acquisition action and “Sign in” both go to `/login`. I had to find “Create one” below the existing-user form. Send every free-start link to `/signup`, keep returning-user sign-in explicit, and preserve the intended destination through both. Make the main public demo available without either form.

**Trace** · [Navigation1](../../components/blocks/navigation-1.tsx#L68), [Hero15](../../components/blocks/hero-15.tsx#L37), [Comparison6](../../components/blocks/comparison-6.tsx#L216), [Pricing1](../../components/blocks/pricing-1.tsx#L95), [CTA1](../../components/blocks/cta-1.tsx#L66), [Footer1](../../components/blocks/footer-1.tsx#L32) and [LoginPage](../../app/login/page.tsx).

### 5 · High — The buyer has to supply the demo

[Desktop fold](ux-screens/01-landing.png) · [Phone fold](ux-screens/05-mobile.png) · [Phone product image](ux-screens/06-mobile-proof.png) · [Workspace fixture](ux-screens/35-workspace-fixture.png)

At 1440 × 900 the sample frame began at y=855. Its answer was below the fold. On the phone, the 1516 px-wide screenshot is squeezed into roughly 356 px. The live-looking input sends the visitor to authentication. A small disclosure explains setup, but there's no way to check a clause first. Give the first screen one resident question, a real sample answer and a tappable page, with **Try the sample** and **Use my documents** as distinct paths. Label the sample and keep it out of real community search and quotas.

**Trace** · [HomePage](../../app/page.tsx), [Hero15](../../components/blocks/hero-15.tsx), [CitationProof](../../components/landing/citation-proof.tsx) and [WelcomePage](../../app/welcome/page.tsx#L103). Keep the existing React Bits blocks that help explain the proof. Cut repeated feature grids before adding motion.

### 6 · High — A saved chat loses its community identity on mobile

[New mobile chat](ux-screens/44-mobile-chat.png) · [Reopened chat](ux-screens/45-history-open.png) · [Desktop](ux-screens/18-reloaded.png)

The 390 px header trades “Magnolia Creek HOA” for a truncated question already visible in the conversation. The drawer is closed. A CAM working across similarly named properties has no persistent check before typing a reply. Make the community the stable first line, tuck the topic underneath or into history, and repeat the community on any shared output. Derive scope from the conversation, including when opened by deep link. I saw no evidence of cross-community retrieval.

**Trace** · [ChatPage](../../app/%28app%29/chat/%5Bid%5D/page.tsx#L27) uses `hidden … sm:inline` for the property. [PageHeader](../../components/app/page-header.tsx) truncates the title. [NewChatPage](../../app/%28app%29/chat/page.tsx) initially uses the community.

### 7 · High — After a second turn, mobile scroll can strand the composer

[After the follow-up](ux-screens/46-mobile-unknown.png) · [375 px top](ux-screens/49-reflow.png) · [375 px bottom](ux-screens/48-mobile-scroll.png)

At 375 × 667 the reloaded two-turn page was 894 px tall with the textarea at y=793. Scrolling 227 px found it and took the header offscreen. More seriously, resizing the live conversation between desktop and 390 px during and after a follow-up produced a body height of 35,728 px, later over 219,000 px. Reload restored 868 px at 390 × 844. **The extreme growth was transient** and could involve dev refresh or emulation. The screenshots show the missing composer. The measurements came from the browser DOM. Reproduce in a production build with orientation changes before calling it a device defect.

**Trace** · [AppLayout](../../app/%28app%29/layout.tsx) constrains height at `md` and up. [ThreadRoot](../../components/assistant-ui/elements/thread.aui.tsx#L229) uses full height, top turn anchoring and a sticky footer. Inspect the reserve space as the viewport grows. Bound the shell on small screens, make the thread the sole scroll region, then test with the keyboard open.

### 8 · High — The answer sounds more specific than the rule

[Answer](ux-screens/11-answer.png) · [Original rule](ux-screens/13-clause.png) · [Navy-blue follow-up](ux-screens/47-unknown.png)

“You can paint your front door” sounds like permission. The clause names exterior paint colors, fences and sheds. It requires prior written ARC approval, and never names front doors. Lead with the condition, distinguish direct wording from an application to the question and preserve the good refusal on navy blue. A good first line would be **Get written ARC approval before changing an exterior paint color.** Follow with “The rule doesn't mention front doors separately. The rules give the ARC 30 days to respond.” Distinguish response time from approval.

**Trace** · [buildSystemPrompt](../../lib/rag/prompt.ts) asks for concise direct answers. [AssistantMessage](../../components/assistant-ui/elements/thread.aui.tsx#L757) renders one undifferentiated Markdown response. Add examples that distinguish text, inference and gaps, with an explicit review state for conflicts.

### 9 · High — The “your question will be waiting” promise has a gap

[Entered on the landing page](ux-screens/09-question.png) · [Returning owner's prefill](ux-screens/10-chat-handoff.png) · [First setup fixture](ux-screens/35-workspace-fixture.png)

The owner path worked after I resumed the login URL carrying the question. For a first-time user, the server redirects to `/welcome` before the chat component can capture `q`. Setup later redirects to `/documents`. I traced this branch in source, without creating an account. The question is also embedded in the login URL, an awkward place for resident details. Prefer the public sample for anonymous visitors. For an authenticated draft, persist it before redirects, confirm its community, surface it while indexing and clear it only after send or discard. Never auto-send.

**Trace** · [Hero15.onSubmit](../../components/blocks/hero-15.tsx#L37), [getAppContext](../../lib/app/context.ts), [NewChatPage](../../app/%28app%29/chat/page.tsx), [PendingQuestionCapture](../../components/chat/pending-question.tsx), [createCommunity](../../app/welcome/actions.ts) and [PropertyChat](../../components/chat/property-chat.tsx#L140).

### 10 · High — The document library ends at “Ready”

[Desktop library](ux-screens/28-library.png) · [Mobile](ux-screens/27-mobile-library.png) · [Ready file actions](ux-screens/29-file-actions.png) · [Drag state](ux-screens/30-drag.png)

The strongest actions are “Upload PDFs” and “Browse files.” The only ready-row menu item is Delete. The manager has to discover New chat independently. Put **Ask about Magnolia Creek** beside the first ready status and offer to resume a saved draft. Avoid “Ask this PDF” until retrieval actually supports file filtering. Move the quota meter below the files until close to the cap. Show useful stages and retries instead of apparent percentages fixed at 35 and 75. The progress behavior is from code only.

**Trace** · [DocumentsPage](../../app/%28app%29/documents/page.tsx#L153), [Dropzone and UploadQueue](../../components/documents/upload-controls.tsx#L23), [DocumentRowActions](../../components/documents/document-row-actions.tsx), [PlanUsage](../../components/documents/plan-usage.tsx) and [AutoRefresh](../../components/documents/auto-refresh.tsx).

### 11 · High — There is no reliable “which rules did I just search?” view

[New chat](ux-screens/43-welcome-returning.png) · [Library columns](ux-screens/28-library.png) · [Conflict promise](ux-screens/03-proof.png)

One ready PDF unlocks all four generic starter questions. The answer says the community's documents were searched, without naming their coverage. The table shows upload date and omits document type, effective date, replacement status and missing materials. The homepage promises conflicting amendments get cited. A prompt to surface conflicts cannot prove both versions were found. Show **1 ready · Rules · View coverage** by the composer. Offer optional type, effective date and supersession review after upload. Surface unreadable pages, and distinguish minutes from adopted rules without silently assigning precedence.

**Trace** · [Welcome and SearchStep](../../components/chat/property-chat.tsx#L32), [countReadyDocuments](../../lib/app/chat.ts), [DocumentLibrary and PagesCell](../../components/documents/document-library.tsx#L43), [CitationProof](../../components/landing/citation-proof.tsx) and [buildSystemPrompt](../../lib/rag/prompt.ts).

### 12 · High — Starter is recommended but has no actual offer

[Public pricing](ux-screens/04-pricing.png) · [Billing](ux-screens/34-billing.png) · [Mobile billing](ux-screens/38-mobile-billing.png)

“Set at launch” occupies the price slot. Both plans say “Start free.” Locally, a disabled “Start subscription,” a message about Stripe keys and “Available soon” compete. The usage meters are the clearest part. While unpriced, show one live free offer and one honest **Request a portfolio pilot** path if someone owns follow-up. Remove developer instructions from customer views. Once priced, use the same entitlement source and clearly state billing unit, shared limits, renewal and price before checkout. No price or demand is assumed here.

**Trace** · [Pricing1](../../components/blocks/pricing-1.tsx#L40), [BillingSettings](../../components/settings/billing-settings.tsx), [loadSettingsData](../../app/%28app%29/settings/data.ts), [planLimits](../../lib/billing/entitlements.ts). The disconnected state is local evidence only.

### 13 · Medium — Setup assumes everyone runs a management company

[First step fixture](ux-screens/35-workspace-fixture.png) · [Second step fixture](ux-screens/36-community-fixture.png) · [Small screen fixture](ux-screens/37-workspace-small-fixture.png) · [Documents](ux-screens/28-library.png)

A volunteer board sees a required “Management company name” then a second name field. “Skip for now” leads to another request to add a community. The three-step indicator disappears at Documents. In the 320 px fixture its last label also clips. Ask **Do you manage one association or several?** Let a board enter one association name once, with the option to add more later. Preserve invited-user joining. Use “Step 1 of 3 · Workspace” on compact screens and finish the sequence at the first checked answer.

**Trace** · [WorkspaceForm and CommunityForm](../../components/auth/welcome-forms.tsx#L100), [OnboardingStepper](../../components/auth/onboarding-shell.tsx#L11), [NoCommunity](../../app/%28app%29/chat/no-community.tsx), [DocumentsPage](../../app/%28app%29/documents/page.tsx). These are isolated component captures and source findings.

### 14 · Medium — The last action is formatted for a developer

[Answer actions](ux-screens/23-more.png) · [Follow-up](ux-screens/47-unknown.png)

The visible actions are tiny copy, refresh and overflow icons. The overflow choice is “Export as Markdown.” The person who just checked an ARC rule needs to reply to an owner or brief the board. Add a visible **Draft resident reply** action after the evidence, with community, plain-language answer, section, page and unresolved questions in an editable preview. Keep the original answer separate. Never embed temporary signed links in a resident draft. Preserve Markdown in the secondary menu.

**Trace** · [AssistantActionBar](../../components/assistant-ui/elements/thread.aui.tsx#L810) and [CitationSource](../../components/chat/citation-source.tsx).

### 15 · Medium — The sidebar loses useful distinctions as the portfolio grows

[Switcher](ux-screens/19-switcher.png) · [Near-duplicate titles](ux-screens/20-history.png) · [Phone drawer](ux-screens/17-mobile-sidebar.png) · [Community settings](ux-screens/32-communities.png)

Two real chats already begin “Can I paint my front door?” The list truncates the part that distinguishes them. There is no visible search or date grouping. The query stops at 50. The switcher lists names without locations. Only one community was available, so portfolio-scale friction is an inference. Add community search with location and recents, plus chat search scoped to that community, dates and a way to reach older chats. Keep rename/delete out of the primary path. Preserve the named confirmation dialog.

**Trace** · [CommunitySwitcher](../../components/app/app-sidebar.tsx#L86), [ChatHistory](../../components/app/app-sidebar.tsx#L141), [getAppContext](../../lib/app/context.ts#L85) and [CommunitiesSettings](../../components/settings/communities-settings.tsx#L51). A conditional workspace switcher already exists in source despite the roadmap.

## Visual directions

| Direction | Type and color | Density and movement | What it buys and costs |
|---|---|---|---|
| **A · Reading desk — recommended** | Geist 16/25 for answers, 14/20 for controls. Source Serif 4 at 17/26 for verbatim excerpts only. Ink `#172335`, white paper, blue `#145F84` for actions, warm mark `#FFE6A3` with dark ink for the selected phrase. Dark shell `#121A24`, light blue links and a restrained gold marker. | 64–72 character answer measure, 40 px desktop rows, 44 px touch actions. Reveal the matching clause in 160–200 ms, then hold it still. Reduced motion jumps directly. | Fits the existing stack. A manager can distinguish the original text from generated prose at a glance. Requires real passage mapping. |
| **B · Portfolio console** | IBM Plex Sans 14/20, 16/24 answers, tabular dates. Slate `#182A38`, teal `#006C66`, cool gray `#EEF3F6`. | Compact 36 px rows on desktop. Searchable community rail, readiness counts, resizable inspector, 120 ms selection changes. Collapse to cards on phones. | Best for teams handling many open communities. A sparse first workspace makes a dashboard look unfinished. Borrow the switcher first. |
| **C · Board correspondence** | Newsreader 34/40 headings, Source Sans 3 17/27 body. Ivory `#FAF8F1`, spruce `#214D40`, rust `#974520`. | Spacious single-column briefs, 48 px rows, expandable footnotes and a 180 ms crossfade into a letter preview. | Approachable to volunteer boards and strong for print. Slower for high-volume comparison. Use its editorial hierarchy in reply previews. |

### What the recommended screen should say

**Magnolia Creek HOA** · Rules and Regulations · 1 document ready · View coverage

> **Get written approval before changing an exterior paint color.**  
> The Architectural Review Committee responds within 30 days. The rule doesn't mention front doors separately.  
> **Rules §3.1 · p. 2** · Open original
>
> “Exterior paint colors, fences, and sheds require written approval from the Architectural Review Committee (ARC) before work begins.”
>
> **Still to check** — The uploaded rules don't list approved colors. Ask the ARC for its current palette.
>
> **Draft resident reply** · Copy with citation

This is proposed copy for the sample, using [the original passage](ux-screens/13-clause.png). Keep a single conversation surface. Let the selected sentence and clause share one accent. If the original is a scan, present the page image with any transcription identified as OCR. If text alignment fails, retain the image and an honest range.

At large widths, let managers resize the two panels and hide navigation. At 1024 px the measured PDF frame was only **349 px wide** beside an expanded rail, leaving [the actual rule tiny](ux-screens/14-tablet.png). Switch to a full-width reader when there isn't room for readable columns. On phones, keep the community and back action visible above a scrollable excerpt and original-page toggle. Never recolor the original document in dark mode. Use one simple mark beside the wordmark to avoid the miniature duplicated “HOA Bud” in the [current header](ux-screens/01-landing.png).

On the public page, use one compact headline such as **“A resident asks about paint. Show them the rule.”** Put a working sample beside it on desktop and directly below it on phones. Follow with three steps, workspace privacy and access, one honest offer and the short FAQ. Replace the static screenshot with responsive text. Keep React Bits for navigation and restrained reveals, with the proof visible even if animation is delayed.

## What to ship first

Order balances likely impact, engineering effort and dependencies. S means a focused copy or component change, M spans several screens or a small API change, L involves ingestion, retrieval or a new workflow. These are estimates. Work on the first two quick fixes while building the citation foundation.

| Order | Impact / effort | Change | Acceptance check |
|---|---|---|---|
| 1 | Very high / S | Fix the document sheet and collapse the rail on narrow splits. | At 390 × 844 the sheet occupies about 85% of the viewport or more, with readable text, a close control and an original-page fallback. Focus returns to the source. |
| 2 | Very high / S | Route all free-start buttons to signup. Moderate “exact page,” “every claim” and conflict guarantees until supported. Remove the placeholder paid offer. | Desktop and mobile each have one distinct start path, one sign-in path and no dead purchase action. |
| 3 | Very high / L | Preserve page boundaries and quote offsets through ingestion. Resolve quotes against authorized source text, retaining the broader search context. | Parking opens p. 1, paint p. 2, fines p. 3. Cross-page and ambiguous matches show their range. Old chats degrade honestly. Validate on scans and a real amendment set before relaunching the claim. |
| 4 | Very high / M | Render inline citations with excerpt previews and selected states. Reconcile cited labels on completion and history reload. | A keyboard user and a touch user can reach the exact same passage. Repeated labels deduplicate, unused results stay out of primary evidence and missing sources never silently resolve to a different file. |
| 5 | High / M | Pin community scope and the composer. Make one scroll container own the conversation. | Reopen a saved chat from a different active community, rotate during streaming, open/close a source and type with the keyboard open. Header and input stay reachable at 375, 390, 768 and 1024 px. |
| 6 | High / M | Publish a clearly labeled, read-only Magnolia sample with two precomputed question paths and a working original-page viewer. | A visitor can verify a supported answer and see an unknown without an account, upload or model spend. No sample documents enter a live workspace. |
| 7 | High / M | Carry a draft through authentication and onboarding. Support single-board naming, pending invites and a visible last step. | Confirm signup in a second tab, join an invite, skip setup and return. An appropriate draft is editable before sending, and never appears under an unintended community. |
| 8 | High / M | Connect no-document, indexing, ready and partial states to chat. Keep the draft editable while blocking unanswerable sends. | At zero ready files, managers can upload or try the sample. Members see who can help. While indexing, show actual stages, retry options and unreadable pages. The first ready file exposes a route to a question without a quota-consuming auto-send. |
| 9 | High / M | Add conditional answer wording, “Still to check,” and a draft reply with portable references. | Navy blue stays unresolved. A draft carries the community, filename, page and section with no internal source codes or signed URLs. Nothing sends automatically. |
| 10 | High / L | Add document type, effective dates and a manager-reviewed conflict view. | A newer upload date alone cannot establish precedence. Show conflicting text side by side with references and ask for human review. |
| 11 | Medium / M | Add searchable community and chat lists, recents, locations and older-history access. | With 30 similar communities and 60 conversations, a manager can find an old topic and verify the intended property using the keyboard. |
| 12 | Medium / S | Improve contrast, target sizes, tight-width settings and the brand mark. | Check 320 px and 200% zoom, short screens, both themes and reduced motion. Keep tab labels visible and focus apparent without relying on color. |

**First pilot measures.** Separate sample and customer-document funnels. Measure sample start → source opened → signup started, then first file ready → question asked → supporting clause found → reply drafted. In facilitated tests, ask the manager to read the supporting line aloud. A click alone does not prove success. Track wrong-page reports and unsupported assertions alongside speed. Record event types and elapsed time without question or document text. Use the [roadmap's evaluation set](../../Roadmap.md) to test page accuracy before inviting pilots. No baseline is available yet.

## Patterns worth borrowing

Public sites and first-party documentation were reviewed for patterns. These are vendor descriptions. I did no head-to-head trials or independent testing of vendor results.

- [HOAi](https://hoai.com/) organizes the pitch around jobs such as architectural requests and board packets, with an approval step and existing workplace tools. Lead with one resident request completed in front of the buyer. Compete on how quickly a manager can verify it with their own rules. Avoid unsupported superiority claims.
- [NotebookLM's public examples](https://notebook.google/) make it possible to start with populated source collections. Its [chat guide](https://support.google.com/gemininotebook/answer/16179559) describes citation preview and navigation to quoted text. Borrow both behaviors, with keyboard and touch equivalents.
- [Harvey Review Tables](https://www.harvey.ai/platform/review-tables) separates material that has been reviewed from material needing attention and indicates when new files arrive. Apply this to approved replies that cite an amended rule.
- [Perplexity's answer model](https://www.perplexity.ai/help-center/en/articles/10352155-what-is-perplexity) pairs direct answers with original sources. Compress the answer and keep a short path back to the evidence. For HOA Bud the search scope should remain the selected community.

## Four five-minute demo ideas

These are proposals. The first uses the tested question pair. The others need additional approved sample material or product work.

1. **The reply you can stand behind.** Paste “Can I paint my door navy blue?” Open §3.1 beside the condition and the 30-day response window. Show that the palette is missing. Switch to an editable resident draft that asks for a color submission without approving it. **Build this first.** It turns the strongest existing behavior into something a manager can use immediately.
2. **The amendment that changed yesterday's answer.** Show a previously reviewed parking reply, introduce a sample amendment that changes the time limit, then show the old and new wording with effective dates and affected saved replies. A manager marks the old draft for review. No silent rewriting and no automatic legal determination.
3. **The portfolio trap.** Use two synthetic, similarly named associations with different trailer rules. Ask the same question independently in each. Pin the community and highlighted rule on each result. Show a warning before reusing a draft tied to the other association. Every lookup remains scoped to its own authorized community.
4. **The missing page before the board meeting.** Open a sample scan with an unreadable page and a referenced appendix that's absent. Jump to the problem, produce a short request for the missing material, then show how the answer becomes checkable after a prepared replacement. Label the stages as a staged demo. Never imply that missing text has been read.

## Walkthrough and evidence index

Click any link for the original PNG. Screenshots are grouped by task. The small Next.js development badge and occasional compile indicator are local chrome, excluded from design judgments.

| Step | What I checked | Health and evidence |
|---|---|---|
| 1 | Public page at 1440 × 900 and 390 × 844 | Clear headline, late proof. [Hero](ux-screens/01-landing.png) · [Product image](ux-screens/02-product.png) · [Illustration](ux-screens/03-proof.png) · [Pricing](ux-screens/04-pricing.png) · [Phone](ux-screens/05-mobile.png) · [Scaled product](ux-screens/06-mobile-proof.png) |
| 2 | Start free, signup, return to login, submit a landing question, sign in | Forms clear, entrance misdirected. [Sign in](ux-screens/07-login.png) · [Signup](ux-screens/08-signup.png) · [Question](ux-screens/09-question.png) · [Prefill](ux-screens/10-chat-handoff.png) |
| 3 | Visit `/welcome` as the owner and inspect isolated onboarding states | Existing owner correctly returned to [chat](ux-screens/43-welcome-returning.png). [Workspace fixture](ux-screens/35-workspace-fixture.png) · [Community fixture](ux-screens/36-community-fixture.png) · [Narrow fixture](ux-screens/37-workspace-small-fixture.png). First-time flow not submitted. |
| 4 | Ask about paint, click marker and source, inspect PDF, scroll to §3.1 | Correct answer details, weak verification. [Answer](ux-screens/11-answer.png) · [Parking](ux-screens/12-panel.png) · [Paint](ux-screens/13-clause.png) · [Actions](ux-screens/23-more.png) |
| 5 | Resize and reopen a saved thread, switch themes | Desktop readable, phone viewer broken. [Tablet](ux-screens/14-tablet.png) · [Phone](ux-screens/15-mobile-viewer.png) · [Saved](ux-screens/16-mobile-saved.png) · [Reload](ux-screens/18-reloaded.png) · [Dark](ux-screens/24-dark.png) · [Dark phone](ux-screens/25-mobile-dark.png) |
| 6 | Community picker, history, rename/delete dialogs, mobile routes | Clear confirmations, easy to confuse similar titles. [Drawer](ux-screens/17-mobile-sidebar.png) · [Switcher](ux-screens/19-switcher.png) · [Menu](ux-screens/20-history.png) · [Rename](ux-screens/21-rename.png) · [Delete](ux-screens/22-delete.png) · [Navigation](ux-screens/26-mobile-navigation.png) · [Reopened](ux-screens/45-history-open.png). Both dialogs canceled. The drawer briefly covered Documents during navigation and cleared on repeat. |
| 7 | Documents, picker, drag-over, table, row menu | Clear status, no obvious next question. [Phone](ux-screens/27-mobile-library.png) · [Table](ux-screens/28-library.png) · [Menu](ux-screens/29-file-actions.png) · [Drag-over](ux-screens/30-drag.png). Picker canceled, no file dropped. |
| 8 | General, Communities, Team, Billing and invite dialog | General and role guidance useful. [General](ux-screens/31-general.png) · [Communities](ux-screens/32-communities.png) · [Team](ux-screens/33-team.png) · [Billing](ux-screens/34-billing.png) · [Phone billing](ux-screens/38-mobile-billing.png) · [Phone team](ux-screens/39-mobile-team.png) · [Invite](ux-screens/40-invite.png) · [Phone communities](ux-screens/41-mobile-communities.png) · [320 px](ux-screens/42-small-settings.png). At 320 px the Billing tab extended to x=332. |
| 9 | Mobile new chat, saved thread, unsupported follow-up, short viewport | Good uncertainty, weak scroll containment. [New](ux-screens/44-mobile-chat.png) · [Phone follow-up](ux-screens/46-mobile-unknown.png) · [Both turns](ux-screens/47-unknown.png) · [375 px top](ux-screens/49-reflow.png) · [Scrolled](ux-screens/48-mobile-scroll.png) |

### Boundaries and confidence

- Chrome at 1× with mobile viewport and touch emulation. The host ran out of space during the first sign-in attempt. I retried signup and the public question entry on an existing local build on port 3297 (images 08–09). I resumed the question's login URL on the restored port 3200 and completed all live signed-in checks there. No hosting, latency or physical-device conclusions. The temporary browser and fallback server were closed and their scratch files removed.
- The owner already had a community. Images 35–37 are **static browser renders of the actual WelcomePage and forms** with local fixture data, inert actions and the app stylesheet. No new account, workspace, invitation, upload, indexing job, billing or settings change. The only intentional business-data changes were two questions in one new chat. Theme selection stayed in the isolated browser. The sample has one PDF, no competing amendments and no meaningful OCR stress test.
- Accessibility observations cover visible focus, narrow layouts, action size, readability and source discovery. Measure contrast for the low-opacity [composer placeholder](ux-screens/44-mobile-chat.png) and test reader announcements, keyboard order, mobile PDF support, zoom and focus return separately. No accessibility certification.
- Grounding includes [README](../../README.md), [architecture](../ARCHITECTURE.md), [roadmap](../../Roadmap.md), [page composition](../../app/page.tsx) and the component paths above. Current code also includes an [invitation email attempt](../../app/%28app%29/settings/actions.ts#L274) and [copy-link fallback](../../components/settings/team-settings.tsx#L363). I did not test delivery.
