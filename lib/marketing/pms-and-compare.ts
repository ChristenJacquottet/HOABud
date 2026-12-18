import {
  DEFAULT_TRIAL_DAYS,
  MAX_OCR_PAGES_PER_DOCUMENT,
  PLANS,
  TRIAL_LIMITS,
  TRIAL_OCR_PAGE_LIMIT,
  formatUsd
} from "@/lib/billing/plans";
export { SITE_URL } from "@/lib/seo/site";

export type CardAccent = "blue" | "yellow" | "green";

export type FaqItem = {
  q: string;
  a: string;
};

export type PmsRealityRow = {
  workflow: string;
  pmsHandles: string;
  hoaBudHandles: string;
  migrationNeeded: string;
};

export type WorkflowStep = {
  stepNumber: number;
  title: string;
  detail: string;
  timeEstimate: string;
};

export type PmsSampleQuery = {
  pmsContext: string;
  question: string;
  budHeadline: string;
  budCitation: string;
  excerptQuote: string;
  handoffNote: string;
};

export const PMS_SLUGS = [
  "cinc-systems",
  "buildium",
  "appfolio",
  "enumerate-tops",
  "townsq",
  "sharepoint-google-drive"
] as const;

export type PmsSlug = (typeof PMS_SLUGS)[number];

export const COMPARE_SLUGS = [
  "chatgpt-projects-for-hoa",
  "google-notebooklm-for-hoa",
  "vantaca-hoai-alternative",
  "ctrl-f-shared-drive-vs-hoa-bud"
] as const;

export type CompareSlug = (typeof COMPARE_SLUGS)[number];

export type PmsCompanionPage = {
  slug: PmsSlug;
  pmsName: string;
  shortName: string;
  categoryBadge: string;
  cardAccent: CardAccent;
  seoTitle: string;
  seoDescription: string;
  headline: string;
  subheadline: string;
  /** Strictly 45–60 words for GEO direct-answer extraction. */
  geoDirectAnswer: string;
  verifiedContextNote: string;
  realityRows: PmsRealityRow[];
  workflowTitle: string;
  workflowSteps: WorkflowStep[];
  sampleQuery: PmsSampleQuery;
  faqs: FaqItem[];
  relatedCompareSlug: CompareSlug;
  updatedAt: string;
};

export type CompareMatrixRow = {
  dimension: string;
  alternativeValue: string;
  hoaBudValue: string;
  buyerTakeaway: string;
};

export type ComparePage = {
  slug: CompareSlug;
  competitorName: string;
  shortName: string;
  categoryBadge: string;
  cardAccent: CardAccent;
  seoTitle: string;
  seoDescription: string;
  headline: string;
  subheadline: string;
  /** Strictly 45–60 words for GEO direct-answer extraction. */
  geoDirectAnswer: string;
  fairDisclosureNote: string;
  matrix: CompareMatrixRow[];
  whenToChooseAlternative: {
    heading: string;
    intro: string;
    bullets: string[];
  };
  whenToChooseHoaBud: {
    heading: string;
    intro: string;
    bullets: string[];
  };
  switchingChecklist: string[];
  faqs: FaqItem[];
  relatedPmsSlug: PmsSlug;
  updatedAt: string;
};

export const PUBLISHED_PRICING_SUMMARY = [
  {
    id: "board" as const,
    name: PLANS.board.name,
    priceLabel: `${formatUsd(PLANS.board.monthlyPrice)}/mo`,
    annualLabel: `${formatUsd(PLANS.board.annualPrice)}/yr`,
    scopeLabel: `${PLANS.board.limits.communities} community · ${PLANS.board.limits.seats} seats · ${PLANS.board.limits.documents} PDFs · ${PLANS.board.limits.questions.toLocaleString("en-US")} questions/mo`
  },
  {
    id: "portfolio" as const,
    name: PLANS.portfolio.name,
    priceLabel: `${formatUsd(PLANS.portfolio.monthlyPrice)}/mo`,
    annualLabel: `${formatUsd(PLANS.portfolio.annualPrice)}/yr`,
    scopeLabel: `${PLANS.portfolio.limits.communities} communities · ${PLANS.portfolio.limits.seats} seats · ${PLANS.portfolio.limits.documents} PDFs · ${PLANS.portfolio.limits.questions.toLocaleString("en-US")} questions/mo`
  },
  {
    id: "firm" as const,
    name: PLANS.firm.name,
    priceLabel: `${formatUsd(PLANS.firm.monthlyPrice)}/mo`,
    annualLabel: `${formatUsd(PLANS.firm.annualPrice)}/yr`,
    scopeLabel: `${PLANS.firm.limits.communities} communities · ${PLANS.firm.limits.seats} seats · ${PLANS.firm.limits.documents} PDFs · ${PLANS.firm.limits.questions.toLocaleString("en-US")} questions/mo`
  },
  {
    id: "scale" as const,
    name: PLANS.scale.name,
    priceLabel: `${formatUsd(PLANS.scale.monthlyPrice)}+/mo`,
    annualLabel: `${formatUsd(PLANS.scale.annualPrice)}+/yr`,
    scopeLabel: `51+ communities · ${PLANS.scale.limits.seats}+ seats · Custom limits · Invoiced billing`
  }
];

export const TRIAL_SUMMARY_LABEL = `${DEFAULT_TRIAL_DAYS}-day no-card trial (${TRIAL_LIMITS.communities} communities, ${TRIAL_LIMITS.seats} seats, ${TRIAL_LIMITS.documents} PDFs, ${TRIAL_LIMITS.questions} questions, ${TRIAL_OCR_PAGE_LIMIT} OCR pages)`;
export const MAX_OCR_DOC_LIMIT_LABEL = `Up to ${MAX_OCR_PAGES_PER_DOCUMENT} OCR pages per 20 MB PDF`;

export const PMS_COMPANION_LIST: PmsCompanionPage[] = [
  {
    slug: "cinc-systems",
    pmsName: "CINC Systems",
    shortName: "CINC",
    categoryBadge: "HOA Accounting & ERP",
    cardAccent: "blue",
    seoTitle: "HOA Bud for CINC Systems Users — Governing-Doc Companion",
    seoDescription:
      "Use HOA Bud alongside CINC Systems with zero accounting migration. Isolated per-community CC&R workspaces, OCR for 1980s scans, page-highlighted proof, and transparent $49–$399/mo pricing.",
    headline: "Use HOA Bud alongside CINC Systems without touching your accounting.",
    subheadline:
      "Keep CINC as your ledger, lockbox, violation, and ARC system of record. Add a fast, isolated governing-document verification desk for your staff in five minutes.",
    geoDirectAnswer:
      "HOA Bud works alongside CINC Systems in five minutes with zero accounting or lockbox migration. Keep CINC for assessments, payables, violations, and homeowner portals while giving managers an isolated governing-document desk that reads scanned declarations with OCR, opens highlighted PDF pages, and starts at $149/month for 15 communities.",
    verifiedContextNote:
      "Based on public CINC Systems documentation (reviewed December 2026), CINC provides association accounting, lockbox banking, violation tracking, architectural workflows, and Cephai AI features (with Cephai Chat listed on CINC Connect in Essentials included with CINC Enterprise, and broader AI packages scoped by quote). HOA Bud does not integrate inside CINC or replace CINC workflows; it acts as a standalone, zero-migration document research desk.",
    realityRows: [
      {
        workflow: "Association GL, AP, lockbox & banking",
        pmsHandles: "CINC Systems handles full fund accounting, bank integrations, assessments, and delinquency workflows.",
        hoaBudHandles: "Out of scope — HOA Bud never touches ledgers, assessments, vendors, or bank accounts.",
        migrationNeeded: "None. Keep 100% of CINC accounting intact."
      },
      {
        workflow: "Violation & ARC queue tracking",
        pmsHandles: "CINC manages inspection routes, violation stages, letter generation, and architectural committee queues.",
        hoaBudHandles: "Lets managers check exact CC&R or guideline clauses and page numbers before sending a notice or ARC letter.",
        migrationNeeded: "None. Copy verified clause quotes directly into CINC letters."
      },
      {
        workflow: "Native AI vs. standalone doc desk",
        pmsHandles: "CINC offers Cephai capabilities across communications, ARC, and finance depending on your CINC tier and package.",
        hoaBudHandles: "Gives every staff member or board liaison a flat-priced, self-serve Q&A desk even outside CINC Enterprise.",
        migrationNeeded: "None. Run side-by-side in a browser tab."
      },
      {
        workflow: "1980s county-recorded faxed PDFs",
        pmsHandles: "CINC stores uploaded PDFs in Association Documents for managers and board portals.",
        hoaBudHandles: "Runs OCR on image-only pages (up to 250 OCR pages per 20 MB PDF) and highlights the exact matching text on the page.",
        migrationNeeded: "None. Upload copies of your governing PDFs only."
      },
      {
        workflow: "Cross-community isolation & board seats",
        pmsHandles: "CINC permissions manage full ERP access, financial visibility, and homeowner portal accounts.",
        hoaBudHandles: "Grants Owner, Admin, or Member access purely to governing-doc search with strict per-community walls.",
        migrationNeeded: "None. Invite admins or board members without ERP seats."
      }
    ],
    workflowTitle: "5-Minute Side-by-Side Workflow with CINC Systems",
    workflowSteps: [
      {
        stepNumber: 1,
        title: "Create your isolated community workspace",
        detail:
          "Start a 14-day free trial in HOA Bud and create a dedicated community entry for your first association (for example, the exact HOA name you use inside CINC).",
        timeEstimate: "1 min"
      },
      {
        stepNumber: 2,
        title: "Export governing PDFs from CINC Document Library",
        detail:
          "Download the Declaration/CC&Rs, Bylaws, Rules & Regulations, and recorded Amendments from CINC Association Documents or your WebAxis library (up to 20 MB per PDF).",
        timeEstimate: "2 min"
      },
      {
        stepNumber: 3,
        title: "Tag document type & effective date",
        detail:
          "Upload the files into that HOA's HOA Bud library and set docType and effectiveDate so HOA Bud alerts staff when a 2024 Amendment may supersede an older declaration.",
        timeEstimate: "1 min"
      },
      {
        stepNumber: 4,
        title: "Verify clauses before sending CINC letters",
        detail:
          "Keep HOA Bud beside your CINC violation or ARC tab. Click [S1] to inspect the yellow-highlighted PDF page, copy the cited draft reply, and paste into CINC.",
        timeEstimate: "1 min"
      }
    ],
    sampleQuery: {
      pmsContext: "Before approving a CINC ARC exterior-fence ticket",
      question: "Can a perimeter lot owner install an 8-foot cedar fence?",
      budHeadline: "6 feet on interior lots — 8 feet on perimeter lots.",
      budCitation: "2024 First Amendment, Section 1.1 (PDF p. 1) vs. 1998 CC&Rs, Section 4.2 (PDF p. 2)",
      excerptQuote:
        "Fences on Perimeter Lots bordering major roads may be built up to eight (8) feet in height with prior written approval from the Architectural Control Committee (ACC)...",
      handoffNote:
        "Manager clicks [S1], confirms the March 1, 2024 effective date on the rendered PDF page, and pastes the verified section citation into the CINC ARC approval note."
    },
    faqs: [
      {
        q: "Does HOA Bud replace CINC Systems or require leaving CINC?",
        a: "No. CINC remains your accounting, banking, violation, and portal ERP. HOA Bud only reads governing documents (CC&Rs, bylaws, rules, amendments, minutes) so your team stops manually digging through PDFs."
      },
      {
        q: "We already have CINC—what if we aren't on CINC Enterprise with Cephai?",
        a: "HOA Bud gives you a self-serve governing-document desk at transparent flat pricing ($149/month for 15 communities, $399/month for 50 communities) with no enterprise contract or quote cycle required."
      },
      {
        q: "Can we invite assistant managers or board liaisons without giving them CINC accounting access?",
        a: "Yes. Workspace seats in HOA Bud only grant access to the communities and governing documents you put in HOA Bud, using Owner, Admin, and Member roles—completely separate from CINC GL or banking permissions."
      },
      {
        q: "Does HOA Bud sync automatically with CINC WebAxis folders?",
        a: "Not automatically today. Governing documents change infrequently (usually a few times per year when rules or amendments pass), so most teams upload them once in minutes and replace files only when an amendment is recorded."
      }
    ],
    relatedCompareSlug: "vantaca-hoai-alternative",
    updatedAt: "2026-12-18"
  },
  {
    slug: "buildium",
    pmsName: "Buildium",
    shortName: "Buildium",
    categoryBadge: "Mixed Portfolio PMS",
    cardAccent: "yellow",
    seoTitle: "HOA Bud for Buildium Association Managers — Zero-Migration Companion",
    seoDescription:
      "Pair HOA Bud with Buildium for association governing-document search. Keep Buildium for dues, ePay, and violations while giving managers OCR search and exact-page PDF highlights.",
    headline: "Pair Buildium with an instant governing-document desk for your associations.",
    subheadline:
      "Buildium runs your association dues, maintenance tickets, and resident communications. HOA Bud handles the 90-page scanned declarations and conflicting amendments.",
    geoDirectAnswer:
      "HOA Bud complements Buildium without changing how you run association accounting, ePay, or maintenance tasks. Upload each community's CC&Rs, bylaws, and scanned amendments into isolated HOA Bud workspaces so property managers get cited answers with split-pane PDF page highlights alongside Buildium, starting at $49/month or $149/month for 15 communities.",
    verifiedContextNote:
      "Public Buildium association pricing (reviewed December 2026) displays Essential from $65/month, Growth at $202/month, and Premium at $420/month, alongside Buildium association workflows and marketplace integrations such as STAN AI (exact AI availability and marketplace pricing vary by plan and vendor). HOA Bud operates independently alongside Buildium specifically for governing-document verification.",
    realityRows: [
      {
        workflow: "Association dues, ePay & bank reconciliation",
        pmsHandles: "Buildium manages association dues, assessments, owner ledgers, ePay, and financial reporting.",
        hoaBudHandles: "Never touches financials—zero ledger sync or accounting reconfiguration required.",
        migrationNeeded: "None. Keep Buildium billing and accounting untouched."
      },
      {
        workflow: "Mixed rental + HOA staff onboarding",
        pmsHandles: "Staff often split time between single-family rentals and HOA associations inside one Buildium login.",
        hoaBudHandles: "Creates crystal-clear, isolated community workspaces so HOA rules never mix across associations.",
        migrationNeeded: "None. Upload HOA governing documents only."
      },
      {
        workflow: "Violation notices & architectural requests",
        pmsHandles: "Buildium tracks violation logs, board communications, and resident portal updates.",
        hoaBudHandles: "Surfaces the exact rule, verbatim blockquote, and PDF page number before staff issue a Buildium notice.",
        migrationNeeded: "None. Copy Bud's cited answer draft into Buildium tasks."
      },
      {
        workflow: "Older scanned county declarations",
        pmsHandles: "Buildium Association Files store PDFs so owners and board members can download them.",
        hoaBudHandles: "OCRs image-only scans and highlights cited passages in marker yellow next to the Q&A chat.",
        migrationNeeded: "None. Upload PDFs up to 20 MB each (250 OCR pages max per file)."
      },
      {
        workflow: "Board member rule lookups",
        pmsHandles: "Board portals allow file downloads; volunteers still struggle to search multi-amendment PDFs.",
        hoaBudHandles: "Lets you invite board members with Member read/ask access at no extra seat surcharge within plan limits.",
        migrationNeeded: "None. Included in your 5–15+ workspace seats."
      }
    ],
    workflowTitle: "5-Minute Side-by-Side Workflow with Buildium",
    workflowSteps: [
      {
        stepNumber: 1,
        title: "Gather PDFs from Buildium Association Files",
        detail:
          "Open an association in Buildium, download its CC&Rs, Bylaws, Rules & Regulations, and any recorded Amendments from the Files tab.",
        timeEstimate: "1 min"
      },
      {
        stepNumber: 2,
        title: "Upload into a dedicated HOA Bud community",
        detail:
          "Drop the PDFs into that association's HOA Bud workspace. Pages missing selectable text are automatically routed through OCR.",
        timeEstimate: "2 min"
      },
      {
        stepNumber: 3,
        title: "Label docType & effective dates",
        detail:
          "Mark each PDF as Declaration, Amendment, Bylaws, or Rules and add the effective date so newer amendments stand out cleanly.",
        timeEstimate: "1 min"
      },
      {
        stepNumber: 4,
        title: "Draft verified Buildium replies in seconds",
        detail:
          "When a homeowner asks a question via Buildium Resident Center, ask Bud, open the highlighted page to verify, and paste the cited draft back into Buildium.",
        timeEstimate: "1 min"
      }
    ],
    sampleQuery: {
      pmsContext: "Replying to a Buildium Resident Center leasing inquiry",
      question: "Can an owner list their home on Airbnb for weekend stays?",
      budHeadline: "No short-term rentals under 30 days. 12-month lease minimum.",
      budCitation: "2024 First Amendment, Section 2.1 (PDF p. 1)",
      excerptQuote:
        "All residential leases within Magnolia Creek HOA must have a minimum lease term of twelve (12) months. Short-term rentals under thirty (30) days are strictly prohibited.",
      handoffNote:
        "Coordinator checks the highlighted PDF page beside the chat, copies the cited reply draft, and sends the Buildium message with zero guesswork."
    },
    faqs: [
      {
        q: "We manage both residential rentals and HOAs in Buildium—does HOA Bud fit?",
        a: "Yes. Because Buildium teams frequently handle mixed portfolios, coordinators who aren't full-time HOA specialists love having an isolated, plain-English rule desk for each association without needing to memorize 15 sets of CC&Rs."
      },
      {
        q: "Does Buildium already include document storage?",
        a: "Yes—Buildium stores your files for download. HOA Bud doesn't replace Buildium as your file repository; it sits beside Buildium to turn static and scanned PDFs into page-cited, split-pane verifiable answers."
      },
      {
        q: "What if a board asks a question that isn't covered in any uploaded PDF?",
        a: "HOA Bud is instructed never to guess. If the uploaded CC&Rs, bylaws, or rules don't mention the topic, Bud explicitly states it is not in your documents and suggests what missing resolution or policy might cover it."
      },
      {
        q: "How does pricing compare if we manage 12 associations on Buildium?",
        a: "HOA Bud's Portfolio plan is a flat $149/month (or $1,490/year) covering up to 15 communities, 5 team seats, 250 PDFs, and 2,000 questions/month—starting with a 14-day free trial with no card required."
      }
    ],
    relatedCompareSlug: "chatgpt-projects-for-hoa",
    updatedAt: "2026-12-18"
  },
  {
    slug: "appfolio",
    pmsName: "AppFolio",
    shortName: "AppFolio",
    categoryBadge: "Association & Mixed PMS",
    cardAccent: "green",
    seoTitle: "HOA Bud for AppFolio Users — Flat-Price Governing-Doc Desk",
    seoDescription:
      "Add HOA Bud alongside AppFolio Community Association Management. Keep AppFolio for accounting and ARC queues while checking scanned CC&Rs on isolated flat-rate community plans.",
    headline: "Add instant CC&R verification beside AppFolio without per-door fees.",
    subheadline:
      "Keep AppFolio running your association accounting, homeowner portal, and architectural requests. Give your CAMs a dedicated, page-cited document desk at flat community pricing.",
    geoDirectAnswer:
      "HOA Bud pairs cleanly alongside AppFolio for community association managers who want fast governing-document lookup with transparent community-bundle pricing. Keep AppFolio for ledgers, work orders, portals, and ARC routing while HOA Bud isolates each association's PDFs, OCRs legacy scans, highlights exact pages, and starts at $149/month for 15 communities.",
    verifiedContextNote:
      "Public AppFolio HOA documentation (reviewed December 2026) notes that AppFolio's community association product requires a custom quote with minimum spend and a 50-unit minimum, and AppFolio markets Realm-X AI assistants/performers (note: a $1.49/unit figure displayed on AppFolio's pricing page applies to the residential filter, not an established HOA quote). HOA Bud is an independent tool with no integration required.",
    realityRows: [
      {
        workflow: "HOA accounting, dues & work orders",
        pmsHandles: "AppFolio runs CAM accounting, online payments, vendor bills, and maintenance workflows.",
        hoaBudHandles: "Completely untouched. Zero accounting migration or API configuration needed.",
        migrationNeeded: "None. AppFolio stays your ERP of record."
      },
      {
        workflow: "Architectural review & violation prep",
        pmsHandles: "AppFolio routes ARC submissions, board votes, and violation stages inside the portal.",
        hoaBudHandles: "Lets staff pull the verbatim setback, paint, or parking rule and verify the PDF page in seconds.",
        migrationNeeded: "None. Open HOA Bud alongside AppFolio ARC queues."
      },
      {
        workflow: "Pricing model for high-door HOAs",
        pmsHandles: "Enterprise PMS and AI add-ons often price via custom quotes or per-unit structures.",
        hoaBudHandles: "Published flat community bundles: $49 (1 HOA), $149 (15 HOAs), $399 (50 HOAs) regardless of unit count.",
        migrationNeeded: "None. Start self-serve with a 14-day free trial."
      },
      {
        workflow: "Scanned 1970s–1990s PDFs & amendments",
        pmsHandles: "AppFolio stores governing documents in the association's shared document tabs.",
        hoaBudHandles: "Processes scanned pages with OCR and highlights the exact rule excerpt on the rendered PDF page.",
        migrationNeeded: "None. Upload PDFs up to 20 MB each (250 OCR pages max per doc)."
      },
      {
        workflow: "Amendment & effective-date watchouts",
        pmsHandles: "Multiple dated PDFs sit side-by-side in document folders for managers to open manually.",
        hoaBudHandles: "Tracks docType and effectiveDate so conflicting amendments and base CC&Rs are surfaced together.",
        migrationNeeded: "None. Tag dates once during upload."
      }
    ],
    workflowTitle: "5-Minute Side-by-Side Workflow with AppFolio",
    workflowSteps: [
      {
        stepNumber: 1,
        title: "Open your AppFolio Association Documents tab",
        detail:
          "Download the recorded CC&Rs, Bylaws, Rules, and recent board resolutions for one community (or grab the PDFs from your onboarding folder).",
        timeEstimate: "1 min"
      },
      {
        stepNumber: 2,
        title: "Drop PDFs into an isolated HOA Bud community",
        detail:
          "Create that association in HOA Bud and upload the files. Typed text and image-only scans are indexed separately for that HOA only.",
        timeEstimate: "2 min"
      },
      {
        stepNumber: 3,
        title: "Add document type & effective dates",
        detail:
          "Tag each file's category and effective date so Bud highlights both the 1998 rule and any 2024 amendment when they conflict.",
        timeEstimate: "1 min"
      },
      {
        stepNumber: 4,
        title: "Check rules live during ARC & inbox triage",
        detail:
          "Run questions in plain English alongside AppFolio, click citations to verify on the PDF page, and copy cited text into homeowner updates.",
        timeEstimate: "1 min"
      }
    ],
    sampleQuery: {
      pmsContext: "Triaging a resident inbox message inside AppFolio",
      question: "Are commercial vans or trailers allowed in driveways overnight?",
      budHeadline: "No commercial vehicles; trailers capped at 48 hours.",
      budCitation: "1998 CC&Rs, Section 7.3 (PDF p. 2)",
      excerptQuote:
        "No boat, boat trailer, camper or utility trailer shall be parked upon any driveway for a period exceeding forty-eight (48) consecutive hours without the prior written approval of the Board.",
      handoffNote:
        "Staff verifies the exact hours and exception wording on page 2 of the PDF before logging the response or sending a courtesy notice in AppFolio."
    },
    faqs: [
      {
        q: "Does HOA Bud charge per door or require a 50-unit minimum?",
        a: "No. HOA Bud charges by community bundle ($49 for 1 community, $149 for 15 communities, $399 for 50 communities), whether an association has 24 townhomes or 900 single-family doors."
      },
      {
        q: "Can we test HOA Bud on a couple of messy HOAs without changing our AppFolio setup?",
        a: "Yes. The 14-day no-card trial covers up to 5 communities, 5 seats, 50 PDFs, and 150 questions so your CAMs can test real association PDFs side-by-side with AppFolio."
      },
      {
        q: "Does HOA Bud give legal advice or interpret AppFolio violation disputes?",
        a: "No. HOA Bud retrieves and quotes what your uploaded documents say and flags potentially superseding amendments, reminding staff to confirm enforcement or legal interpretation with association counsel."
      },
      {
        q: "Are uploaded PDFs used to train AI models?",
        a: "Never. Your association documents remain private to your workspace and are never used to train AI models."
      }
    ],
    relatedCompareSlug: "vantaca-hoai-alternative",
    updatedAt: "2026-12-18"
  },
  {
    slug: "enumerate-tops",
    pmsName: "Enumerate (TOPS)",
    shortName: "Enumerate / TOPS",
    categoryBadge: "Legacy & Enterprise CAM ERP",
    cardAccent: "blue",
    seoTitle: "HOA Bud for Enumerate (TOPS) Firms — Scanned CC&R Companion",
    seoDescription:
      "Keep Enumerate Central / TOPS accounting untouched while giving managers a fast, OCR-powered governing-document desk. Built for takeover binders and 1980s scans.",
    headline: "Keep TOPS / Enumerate accounting untouched. Upgrade how staff read old scans.",
    subheadline:
      "Legacy CAM firms have years of accounting and assessment history locked into TOPS or Enumerate. Add modern OCR search and exact-page proof in five minutes with zero ERP migration.",
    geoDirectAnswer:
      "HOA Bud works alongside Enumerate Central and legacy TOPS environments without touching financial ledgers, contracts, or portals. Upload decades-old scanned declarations and takeover binders into isolated community workspaces so coordinators get plain-English answers with yellow-highlighted PDF citations, starting with a 14-day free trial and flat $149/month Portfolio pricing.",
    verifiedContextNote:
      "Public Enumerate materials (reviewed December 2026) list a $500/month software minimum, implementation fee, and annual contract on Enumerate's pricing page, and market Numa AI for manager/homeowner assistance and finance automation (exact AI package inclusion and add-on fees are not fully itemized publicly). HOA Bud requires no integration with Enumerate and preserves your existing accounting system.",
    realityRows: [
      {
        workflow: "TOPS / Enumerate Central accounting & lockbox",
        pmsHandles: "Enumerate runs multi-year GL, payables, assessments, owner ledgers, and banking workflows.",
        hoaBudHandles: "Zero overlap—HOA Bud never modifies or imports financial records.",
        migrationNeeded: "None. No accounting conversion or downtime."
      },
      {
        workflow: "Takeover HOAs with paper-scanned binders",
        pmsHandles: "Prior-manager handoffs often arrive as skewed 1980s–1990s PDFs dumped into association folders.",
        hoaBudHandles: "OCRs image-only pages and highlights the cited clause on the exact PDF page beside the chat.",
        migrationNeeded: "None. Drag and drop takeover PDFs (up to 20 MB each)."
      },
      {
        workflow: "Training new CAMs & admin assistants",
        pmsHandles: "New staff take months to learn both legacy ERP screens and 30 associations' quirks.",
        hoaBudHandles: "Lets an assistant ask questions in plain English on Day 1 and verify the quoted source before replying.",
        migrationNeeded: "None. Invite 5–15 seats via Owner/Admin/Member roles."
      },
      {
        workflow: "Transparent add-on pricing vs. long contracts",
        pmsHandles: "Enumerate carries annual contracts, minimums, and custom/variable AI packaging.",
        hoaBudHandles: "Self-serve monthly or annual pricing ($49 / $149 / $399) with a 14-day no-card trial.",
        migrationNeeded: "None. Cancel or change plans anytime."
      },
      {
        workflow: "Native AI & resident communication",
        pmsHandles: "Enumerate offers Numa AI and Engage portal tools inside the Enumerate ecosystem.",
        hoaBudHandles: "Focuses strictly on internal team verification and copyable cited drafts with explicit UPL guardrails.",
        migrationNeeded: "None. Paste verified quotes into Enumerate Engage or email."
      }
    ],
    workflowTitle: "5-Minute Side-by-Side Workflow with Enumerate / TOPS",
    workflowSteps: [
      {
        stepNumber: 1,
        title: "Grab governing PDFs from Enumerate Engage or takeover folders",
        detail:
          "Pull the CC&Rs, Bylaws, Rules, and Amendments from your Enumerate association folder or local shared drive.",
        timeEstimate: "1 min"
      },
      {
        stepNumber: 2,
        title: "Create isolated community workspaces in HOA Bud",
        detail:
          "Add each HOA under your management firm workspace so rules for one association can never leak into another.",
        timeEstimate: "1 min"
      },
      {
        stepNumber: 3,
        title: "Run OCR & tag effective dates automatically",
        detail:
          "Upload the scanned PDFs (up to 250 OCR pages per document) and add document types and effective dates for clean hierarchy cues.",
        timeEstimate: "2 min"
      },
      {
        stepNumber: 4,
        title: "Verify & reply alongside Enumerate",
        detail:
          "Ask a resident's question in HOA Bud, inspect the highlighted source page, and paste the cited draft or briefing into your Enumerate workflow.",
        timeEstimate: "1 min"
      }
    ],
    sampleQuery: {
      pmsContext: "Onboarding a newly acquired 1986 association into Enumerate",
      question: "What percentage of owners must approve a special assessment?",
      budHeadline: "Verify the exact quorum and supermajority clause in two clicks.",
      budCitation: "Recorded Declaration, Article V (PDF p. 11)",
      excerptQuote:
        "Any special assessment for capital improvements shall require the assent of two-thirds (2/3) of the votes of each class of Members voting in person or by proxy at a meeting duly called...",
      handoffNote:
        "New CAM verifies the exact 2/3 threshold on the scanned 1986 page in seconds—and flags any later amendment—before scheduling a board vote."
    },
    faqs: [
      {
        q: "We are mid-migration or staying on legacy TOPS—does HOA Bud depend on Enumerate version?",
        a: "Not at all. Because HOA Bud reads the actual governing PDFs you already hold, it works identically whether you run classic TOPS, Enumerate Central, or are transitioning systems."
      },
      {
        q: "What happens if an inherited 1980s scan is 350 pages long?",
        a: "HOA Bud supports PDFs up to 20 MB each and up to 250 OCR pages per single PDF. If a recorded binder exceeds 250 scanned pages, splitting the PDF by document (Declaration vs. Bylaws vs. Exhibits) keeps each file fast and well organized."
      },
      {
        q: "How does HOA Bud handle conflicting rules in old takeover packets?",
        a: "When you label each PDF's document type and effective date, HOA Bud cites both passages and reminds managers that later-dated amendments often supersede earlier declarations—leaving legal precedence to association counsel."
      },
      {
        q: "Do we need an annual contract to start?",
        a: "No. Start with a 14-day free trial (5 communities, 50 PDFs, 150 questions), then pick monthly or annual billing on Board ($49), Portfolio ($149), or Firm ($399)."
      }
    ],
    relatedCompareSlug: "ctrl-f-shared-drive-vs-hoa-bud",
    updatedAt: "2026-12-18"
  },
  {
    slug: "townsq",
    pmsName: "TownSq",
    shortName: "TownSq",
    categoryBadge: "Community Engagement & Portal",
    cardAccent: "yellow",
    seoTitle: "HOA Bud for TownSq Teams — Internal Verification & Flat Pricing",
    seoDescription:
      "Compare and pair HOA Bud with TownSq. Keep TownSq for resident requests and portals while giving managers an internal, flat-rate governing-doc verification desk.",
    headline: "Verify every TownSq reply against the highlighted PDF page first.",
    subheadline:
      "TownSq powers homeowner portals, announcements, and request queues. HOA Bud gives your managers an internal, isolated governing-doc desk with flat portfolio pricing.",
    geoDirectAnswer:
      "HOA Bud works beside TownSq as an internal verification desk for CAM teams rather than a resident-facing portal. Keep TownSq for community engagement, architectural workflows, and requests while staff check scanned CC&Rs, verify highlighted PDF pages, and manage 15 communities for a flat $149/month instead of per-community AI add-ons.",
    verifiedContextNote:
      "Public TownSq materials (reviewed December 2026) describe TownSq AI request interception and manager reply suggestions grounded in community materials, listed as included in TownSq Business or available as a $20/month/community add-on on top of applicable base pricing. Capabilities differ: TownSq focuses on resident-facing portal workflows, whereas HOA Bud focuses strictly on internal staff and board PDF verification.",
    realityRows: [
      {
        workflow: "Homeowner portal, mobile app & requests",
        pmsHandles: "TownSq serves residents with community feeds, digital requests, amenity bookings, and ARC portals.",
        hoaBudHandles: "Internal-only staff and invited board workspace—never exposes unreviewed AI directly to residents.",
        migrationNeeded: "None. Keep TownSq as your resident experience layer."
      },
      {
        workflow: "Multi-community AI economics",
        pmsHandles: "Public TownSq release notes list AI request interception included in Business or $20/mo/community on other tiers.",
        hoaBudHandles: "Flat portfolio bundles: 15 communities for $149/mo ($9.93/HOA) or 50 communities for $399/mo ($7.98/HOA).",
        migrationNeeded: "None. Add HOA Bud only for internal document lookup."
      },
      {
        workflow: "Split-pane PDF page verification",
        pmsHandles: "TownSq focuses on request threads, resident interception, and reply drafts inside the portal.",
        hoaBudHandles: "Opens the exact 1-based PDF page beside the answer with the cited passage highlighted in yellow.",
        migrationNeeded: "None. Verify before clicking Send inside TownSq."
      },
      {
        workflow: "Portfolios using mixed portals",
        pmsHandles: "Some management companies run TownSq for select boards while other boards only use email or another PMS.",
        hoaBudHandles: "Unifies governing-document search across all 15–50 communities in one consistent sidebar.",
        migrationNeeded: "None. Every community sits in one workspace."
      },
      {
        workflow: "UPL & amendment conflict guardrails",
        pmsHandles: "Portal tools streamline homeowner communication speed.",
        hoaBudHandles: "Flags conflicting amendments vs. older CC&Rs by effective date and reminds staff not to give legal advice.",
        migrationNeeded: "None. Built into every cited response."
      }
    ],
    workflowTitle: "5-Minute Side-by-Side Workflow with TownSq",
    workflowSteps: [
      {
        stepNumber: 1,
        title: "Pull governing PDFs from TownSq Documents",
        detail:
          "Download the community's CC&Rs, Bylaws, Rules, and Amendments from TownSq Documents—plus any legacy county scans still sitting in office folders.",
        timeEstimate: "2 min"
      },
      {
        stepNumber: 2,
        title: "Upload into isolated HOA Bud community folders",
        detail:
          "Create each HOA in HOA Bud so Magnolia Creek's rules stay separated from Harbor Point's rules.",
        timeEstimate: "1 min"
      },
      {
        stepNumber: 3,
        title: "Verify every rule on the highlighted PDF page",
        detail:
          "When a TownSq Request arrives, ask Bud in plain English and click [S1] to confirm the exact clause on the rendered document.",
        timeEstimate: "1 min"
      },
      {
        stepNumber: 4,
        title: "Paste manager-reviewed replies into TownSq",
        detail:
          "Use HOA Bud's copyable cited draft reply (with section and page citation) as your starting point inside TownSq Requests.",
        timeEstimate: "1 min"
      }
    ],
    sampleQuery: {
      pmsContext: "Answering a TownSq homeowner request about amenity guests",
      question: "How many pool guests can an owner bring on Saturday?",
      budHeadline: "Check whether the rule lives in a separate Pool Policy.",
      budCitation: "Pool & Amenity Rules (PDF p. 1) vs. 1998 CC&Rs",
      excerptQuote:
        "Residents may host up to four (4) accompanied guests per household inside the pool enclosure during posted swim hours.",
      handoffNote:
        "If the Pool Rules PDF isn't uploaded yet, Bud refuses to guess—telling the manager to add the Pool Policy before replying in TownSq."
    },
    faqs: [
      {
        q: "Does HOA Bud have a resident-facing chatbot?",
        a: "No, by design. HOA Bud is built for managers, admins, and boards to verify exact governing-document language before communicating—reducing the risk of unreviewed AI replies reaching homeowners."
      },
      {
        q: "How does $149/month Portfolio compare to a $20/community add-on?",
        a: "They do different jobs: TownSq AI covers resident request interception inside TownSq, whereas HOA Bud is an internal PDF-verification desk. At 15 communities, $149/month works out to under $10/community, and at 50 communities ($399/month) under $8/community."
      },
      {
        q: "Can our TownSq boards use HOA Bud directly?",
        a: "Yes. You can invite board members under the Member role so they can ask questions against their single community's approved governing docs without accessing other associations."
      },
      {
        q: "Does HOA Bud read scanned architectural guidelines and resolutions?",
        a: "Yes. Any PDF up to 20 MB—whether digitally exported or an older photocopy/scan up to 250 OCR pages—is indexed and searchable."
      }
    ],
    relatedCompareSlug: "google-notebooklm-for-hoa",
    updatedAt: "2026-12-18"
  },
  {
    slug: "sharepoint-google-drive",
    pmsName: "SharePoint & Google Drive",
    shortName: "SharePoint / Drive",
    categoryBadge: "Shared Cloud Folders",
    cardAccent: "green",
    seoTitle: "HOA Bud for SharePoint & Google Drive — Search Every Scanned CC&R",
    seoDescription:
      "Keep QuickBooks, SharePoint, and Google Drive as your archive while turning nested HOA governing-doc folders into a cited, OCR-searchable Q&A desk in 5 minutes.",
    headline: "Keep SharePoint and Google Drive as your archive. Stop Ctrl+F'ing 30 folders.",
    subheadline:
      "Running QuickBooks plus SharePoint or Google Drive works great for archiving files—until a coordinator spends 20 minutes hunting through scanned 1988 declarations for one trailer rule.",
    geoDirectAnswer:
      "HOA Bud layers directly onto SharePoint or Google Drive without moving your accounting, backups, or master folder archive. Mirror your associations' CC&Rs, bylaws, rules, and amendments into isolated HOA Bud workspaces so staff search across scanned PDFs with OCR, spot conflicting amendments, and verify exact highlighted pages in seconds.",
    verifiedContextNote:
      "SharePoint, OneDrive, and Google Drive provide reliable cloud storage, version history, and permission controls across general business files. However, general folder search struggles with non-OCR scanned PDFs, mixes results across associations, and lacks HOA document-hierarchy awareness or split-pane clause verification. HOA Bud complements your existing drive without replacing it.",
    realityRows: [
      {
        workflow: "Master archive, financials & vendor invoices",
        pmsHandles: "SharePoint / Google Drive stores tax returns, bank statements, insurance certificates, and contracts.",
        hoaBudHandles: "Never replaces your cloud archive—keep all non-governance files exactly where they live today.",
        migrationNeeded: "None. Mirror only active governing PDFs."
      },
      {
        workflow: "Search across image-only scanned PDFs",
        pmsHandles: "Drive/SharePoint search relies on clean embedded text or basic indexing; old faxes often return zero hits.",
        hoaBudHandles: "Runs dedicated OCR on image-only pages and highlights matched passages right on the rendered PDF page.",
        migrationNeeded: "None. Drag and drop PDFs directly from your drive."
      },
      {
        workflow: "Preventing cross-association file mixups",
        pmsHandles: "Searching 'parking rules' across Drive returns 25 similarly named PDFs from 25 different HOAs.",
        hoaBudHandles: "Locks every query inside one selected community workspace so Harbor Point docs never enter Magnolia Creek answers.",
        migrationNeeded: "None. One community folder per HOA."
      },
      {
        workflow: "Catching later-dated amendments",
        pmsHandles: "Opening 'CCRs-1995.pdf' doesn't warn a new admin that 'Amendment-2023.pdf' sits two folders away.",
        hoaBudHandles: "Searches all governing files in that community together and flags docType + effectiveDate conflicts.",
        migrationNeeded: "None. Label doc types and dates once."
      },
      {
        workflow: "Board & staff role boundaries",
        pmsHandles: "Managing granular Drive/SharePoint folder sharing across rotating volunteer boards is error-prone.",
        hoaBudHandles: "Simple Owner, Admin, and Member workspace roles focused strictly on governing-doc Q&A.",
        migrationNeeded: "None. Quick invite links by email."
      }
    ],
    workflowTitle: "5-Minute Side-by-Side Workflow with SharePoint or Google Drive",
    workflowSteps: [
      {
        stepNumber: 1,
        title: "Open your existing association folder",
        detail:
          "Navigate to [Community Name] / Governing Docs in Google Drive, OneDrive, or SharePoint—no restructuring or renaming needed.",
        timeEstimate: "1 min"
      },
      {
        stepNumber: 2,
        title: "Drag-and-drop governing PDFs into HOA Bud",
        detail:
          "Upload the Declaration/CC&Rs, Bylaws, Rules & Regulations, Amendments, and recent Resolutions (up to 20 MB per PDF).",
        timeEstimate: "2 min"
      },
      {
        stepNumber: 3,
        title: "Verify OCR status & tag effective dates",
        detail:
          "Watch each document's indexing status finish in real time and tag effective dates so Bud flags superseded rules clearly.",
        timeEstimate: "1 min"
      },
      {
        stepNumber: 4,
        title: "Search in plain English & share cited drafts",
        detail:
          "Instead of opening four PDF tabs to Ctrl+F synonyms, ask Bud once, verify on the split-pane PDF viewer, and copy the cited answer.",
        timeEstimate: "1 min"
      }
    ],
    sampleQuery: {
      pmsContext: "Replacing a 15-minute Google Drive Ctrl+F hunt on a Friday afternoon",
      question: "Does our declaration call it a 'shed', 'outbuilding', or 'accessory structure'?",
      budHeadline: "Found in Section 4.4 even though the PDF says 'detached outbuilding'.",
      budCitation: "1998 CC&Rs, Section 4.4 (PDF p. 2)",
      excerptQuote:
        "No detached outbuilding, storage shed, or temporary accessory structure may be erected on any Lot without prior architectural approval...",
      handoffNote:
        "Plain-English search bridges terminology mismatches across old scans without forcing staff to guess three different legal synonyms in Ctrl+F."
    },
    faqs: [
      {
        q: "Should we delete our Google Drive or SharePoint governing-doc folders after uploading to HOA Bud?",
        a: "No! Keep SharePoint or Google Drive as your master system of record and backup archive. HOA Bud acts as the fast Q&A and page-verification layer sitting on top of copies of those governing PDFs."
      },
      {
        q: "Why does Ctrl+F miss clauses in PDFs stored in Drive or SharePoint?",
        a: "Two reasons: first, pre-2000s declarations scanned from paper or fax have no selectable text layer at all; second, Ctrl+F only matches literal keywords in one open file at a time, missing synonyms like 'outbuilding' vs. 'shed' or a separate amendment file."
      },
      {
        q: "Can we test how broken our Drive PDFs are before signing up?",
        a: "Yes. Run any local PDF through our free CC&R OCR Checker tool in your browser—it detects exactly how many pages are unsearchable image-only scans without uploading your file to a server."
      },
      {
        q: "Which HOA Bud plan works best for a QuickBooks + Drive management firm?",
        a: "Most 5–15 community firms run on Portfolio ($149/month for 15 communities, 5 seats, 250 PDFs), and 16–50 community firms step up to Firm ($399/month for 50 communities, 15 seats, setup import help)."
      }
    ],
    relatedCompareSlug: "ctrl-f-shared-drive-vs-hoa-bud",
    updatedAt: "2026-12-18"
  }
];

export const COMPARE_LIST: ComparePage[] = [
  {
    slug: "chatgpt-projects-for-hoa",
    competitorName: "ChatGPT Projects",
    shortName: "ChatGPT Projects",
    categoryBadge: "General AI Workspace",
    cardAccent: "blue",
    seoTitle: "ChatGPT Projects vs. HOA Bud for HOA Management Companies",
    seoDescription:
      "Honest comparison of ChatGPT Projects vs. HOA Bud for HOA managers and boards. Compare multi-community isolation, side-by-side PDF page highlighting, per-seat vs. portfolio pricing, and UPL guardrails.",
    headline: "ChatGPT Projects vs. HOA Bud: General AI vs. a dedicated HOA doc desk.",
    subheadline:
      "ChatGPT Projects can read uploaded PDFs. The friction starts when 5–15 staff manage 15–50 associations, need visual page-level proof on old scans, and don't want per-seat AI sprawl.",
    geoDirectAnswer:
      "ChatGPT Projects is a general-purpose AI tool priced per user ($20–$25/user/month on OpenAI Business) with 5–40 files per project depending on tier. HOA Bud is a narrow, zero-migration HOA document desk with isolated per-community workspaces, split-pane PDF page highlighting, amendment conflict cues, and flat portfolio pricing ($149/month for 15 communities).",
    fairDisclosureNote:
      "OpenAI Help & Business pricing (reviewed December 2026) documents ChatGPT Projects supporting shared file-based work with up to 5 files per project on Free and 40 files per project on Business ($20/user/month billed annually or $25/user/month monthly for Standard). ChatGPT can process PDFs and images; this comparison evaluates workflow fit for multi-community HOA management.",
    matrix: [
      {
        dimension: "Scope & purpose",
        alternativeValue: "General-purpose AI assistant for emails, coding, spreadsheets, brainstorming, and file Q&A.",
        hoaBudValue: "Narrow governing-document desk built solely for CC&Rs, bylaws, rules, amendments, and minutes.",
        buyerTakeaway: "Keep ChatGPT for drafting general emails; use HOA Bud for auditable rule lookups."
      },
      {
        dimension: "Multi-community isolation",
        alternativeValue: "Manual Projects list in a personal/team sidebar; staff must keep 15–50 Projects clean and unmixed.",
        hoaBudValue: "Dedicated per-community workspaces with unmistakable active-HOA scoping and Owner/Admin/Member roles.",
        buyerTakeaway: "Prevents Harbor Point's rules from ever leaking into Magnolia Creek's answers."
      },
      {
        dimension: "Scanned PDF OCR + exact-page highlighting",
        alternativeValue: "Reads uploaded PDFs and displays inline text/file citations inside chat responses.",
        hoaBudValue: "Dedicated OCR for 1980s scans + split-pane PDF viewer opening the exact 1-based PDF page with yellow passage highlights.",
        buyerTakeaway: "Managers visually confirm the highlighted line on the scanned page in one click."
      },
      {
        dimension: "Amendment & effective-date awareness",
        alternativeValue: "Requires custom prompt instructions per Project to weigh document dates and HOA hierarchy.",
        hoaBudValue: "Built-in docType & effectiveDate tags automatically call out conflicting amendments and remind staff to check counsel.",
        buyerTakeaway: "Reduces the risk of quoting an older 1998 rule overruled in 2024."
      },
      {
        dimension: "Refusal & UPL guardrails",
        alternativeValue: "Helpful conversational tone can extrapolate general HOA norms unless strictly constrained every chat.",
        hoaBudValue: "Hard-prompted to answer solely from community excerpts, say 'Not in your documents', and never play lawyer.",
        buyerTakeaway: "Safer retrieval boundary for CAM firms and volunteer board members."
      },
      {
        dimension: "Pricing transparency",
        alternativeValue: "Per-user Business pricing ($20–$25/user/mo; 5 seats = $100–$125/mo; 15 seats = $300–$375/mo).",
        hoaBudValue: "Published flat workspace bundles: Board $49/mo (5 seats), Portfolio $149/mo (15 HOAs, 5 seats), Firm $399/mo (50 HOAs, 15 seats).",
        buyerTakeaway: "Predictable per-community bundle economics with zero prompt setup."
      },
      {
        dimension: "Setup time",
        alternativeValue: "Fast for 1 project; building custom instructions and uploading 15–50 projects takes manual setup.",
        hoaBudValue: "5-minute onboarding per community with ready-to-use HOA hierarchy prompts and PDF viewer.",
        buyerTakeaway: "New admins become productive on Day 1."
      }
    ],
    whenToChooseAlternative: {
      heading: "When to choose ChatGPT Projects",
      intro: "ChatGPT Projects is often the right call when your needs are broad or small-scale:",
      bullets: [
        "You manage 1–2 small associations and already pay for ChatGPT Plus or Business for daily writing and analysis.",
        "You want one general AI tool to draft newsletters, summarize Excel budgets, and brainstorm board agendas alongside occasional PDF lookups.",
        "You don't need a side-by-side PDF viewer highlighting exact passages on scanned pages for junior staff or board verification."
      ]
    },
    whenToChooseHoaBud: {
      heading: "When to choose HOA Bud",
      intro: "HOA Bud wins when accuracy, team consistency, and community isolation matter:",
      bullets: [
        "You manage 5–50+ communities and want strict per-HOA walls so staff never mix up rules across associations.",
        "You inherit crooked, faxed 1980s–1990s PDFs and want 1-click split-pane verification showing the highlighted rule on the original page.",
        "You want built-in effective-date conflict callouts, explicit 'not in your documents' abstention, and copyable cited homeowner reply drafts."
      ]
    },
    switchingChecklist: [
      "Keep ChatGPT for general office writing—there's no need to cancel it to add HOA Bud.",
      "Pick your 3–5 trickiest communities (especially ones with 2020–2025 amendments over 1980s scans) for your 14-day free HOA Bud trial.",
      "Test two real homeowner questions side-by-side and compare how fast a junior admin verifies the exact PDF page in HOA Bud."
    ],
    faqs: [
      {
        q: "Can't ChatGPT Projects read PDFs and use OCR too?",
        a: "Yes—ChatGPT can read PDFs and inspect scanned images. The difference isn't basic capability on one file; it's managing 15–50 separate HOA libraries cleanly across a team, surfacing conflicting amendment dates automatically, and clicking straight into a split-pane highlighted PDF page to verify before sending a violation notice."
      },
      {
        q: "Does HOA Bud train AI models on our community documents?",
        a: "No. Your uploaded governing documents and workspace conversations are kept private to your workspace and are never used to train AI models."
      },
      {
        q: "What about file limits per community?",
        a: "ChatGPT Projects documents 5 files/project on Free and 40 files/project on Business. HOA Bud's Portfolio plan pools 250 PDFs across 15 communities ($149/mo), and Firm pools 800 PDFs across 50 communities ($399/mo), up to 20 MB per PDF."
      },
      {
        q: "Can we invite volunteer board members into HOA Bud?",
        a: "Yes. You can invite up to 5 seats on Board/Portfolio or 15 seats on Firm with clear Owner, Admin, and Member permissions without sharing personal ChatGPT logins."
      }
    ],
    relatedPmsSlug: "buildium",
    updatedAt: "2026-12-18"
  },
  {
    slug: "google-notebooklm-for-hoa",
    competitorName: "Google NotebookLM",
    shortName: "NotebookLM",
    categoryBadge: "AI Research Notebook",
    cardAccent: "yellow",
    seoTitle: "Google NotebookLM vs. HOA Bud for HOA Boards & CAM Firms",
    seoDescription:
      "Honest comparison of Google NotebookLM vs. HOA Bud for HOA governing documents. Compare extracted text citations vs. visual PDF page highlighting, multi-HOA management, and team workflows.",
    headline: "Google NotebookLM vs. HOA Bud: Research notebooks vs. CAM operations.",
    subheadline:
      "NotebookLM is genuinely great at grounded Q&A with inline citations. Here is where a single-notebook research tool stops and a multi-community HOA workspace takes over.",
    geoDirectAnswer:
      "Google NotebookLM is a free or Google Workspace AI research notebook well suited for grounded Q&A on a single association's documents. HOA Bud is built specifically for multi-community CAM firms and boards that need isolated community folders, visual yellow highlighting directly on scanned PDF pages, effective-date amendment warnings, and predictable team seats.",
    fairDisclosureNote:
      "Google NotebookLM (reviewed December 2026) offers strong source-grounded Q&A with numbered inline citations that preview extracted source passages, plus generous free access and Workspace plans. This comparison focuses on operational differences between a general research notebook and a dedicated multi-association HOA desk.",
    matrix: [
      {
        dimension: "Scope & intended user",
        alternativeValue: "Research and study notebook designed for students, writers, and analysts exploring source packs.",
        hoaBudValue: "Operational governing-document desk built specifically for CAM principals, admins, and HOA boards.",
        buyerTakeaway: "NotebookLM excels for personal research; HOA Bud fits repeatable team and board workflows."
      },
      {
        dimension: "Multi-community organization",
        alternativeValue: "Requires creating and sharing 15–50 separate notebooks inside Google accounts.",
        hoaBudValue: "Purpose-built workspace sidebar with isolated communities, document type tags, and role-based access.",
        buyerTakeaway: "One clean workspace for your whole firm instead of 40 scattered Google notebook links."
      },
      {
        dimension: "Visual PDF highlighting vs. text snippets",
        alternativeValue: "Clicking a citation jumps to extracted text chunks inside the source sidebar.",
        hoaBudValue: "Clicking [S1] opens the actual scanned or native PDF page side-by-side and highlights the quoted passage in yellow.",
        buyerTakeaway: "Seeing the stamp, signature block, or table on the original 1987 page speeds up verification."
      },
      {
        dimension: "Amendment & document hierarchy awareness",
        alternativeValue: "Treats all notebook sources neutrally unless the user queries dates explicitly.",
        hoaBudValue: "Labels Declaration, Amendment, Bylaws, and Rules with effective dates so superseding provisions are surfaced together.",
        buyerTakeaway: "Helps prevent junior admins from quoting outdated CC&R sections."
      },
      {
        dimension: "Manager workflow outputs",
        alternativeValue: "Exports notes, study guides, and audio overviews.",
        hoaBudValue: "Generates copyable homeowner reply drafts with citations and printable board/attorney briefing packets.",
        buyerTakeaway: "Built for resident inbox triage, violation prep, and counsel escalation."
      },
      {
        dimension: "Pricing transparency",
        alternativeValue: "Free consumer tier; Workspace/Plus tiers bundled with Google Workspace subscriptions.",
        hoaBudValue: "Published workspace pricing: $49/mo (1 HOA), $149/mo (15 HOAs), $399/mo (50 HOAs) with 14-day free trial.",
        buyerTakeaway: "Free works well for 1 board; flat portfolio tiers make sense once you manage multiple teams and scans."
      },
      {
        dimension: "Setup time",
        alternativeValue: "Minutes for 1 notebook; managing team permissions across dozens of notebooks takes manual upkeep.",
        hoaBudValue: "5 minutes per community with unified team permissions (Owner, Admin, Member).",
        buyerTakeaway: "Instant shared library when hiring a new coordinator."
      }
    ],
    whenToChooseAlternative: {
      heading: "When to choose Google NotebookLM",
      intro: "NotebookLM is hard to beat for light, single-association research:",
      bullets: [
        "You are a solo board member or homeowner reviewing one association's cleanly typed PDFs and want a $0 research tool.",
        "You want audio overviews or personal study notes while prepping for an annual meeting.",
        "You don't need visual highlighting on the original scanned PDF page, copyable resident reply drafts, or multi-HOA staff permissions."
      ]
    },
    whenToChooseHoaBud: {
      heading: "When to choose HOA Bud",
      intro: "HOA Bud is built for teams who answer rules questions every day:",
      bullets: [
        "You manage 5–50+ associations and need one unified workspace instead of juggling dozens of separate Google notebook links.",
        "Your governing documents include crooked scans, exhibits, or recorded stamps where seeing the highlighted original PDF page beats reading unformatted OCR text.",
        "You want built-in effective-date conflict callouts, non-legal-advice guardrails, and manager-ready cited email drafts."
      ]
    },
    switchingChecklist: [
      "Audit your worst scanned declaration first using our free browser CC&R OCR Checker.",
      "Upload those exact PDFs into a free 14-day HOA Bud trial community and click any [S1] citation badge to inspect the highlighted page.",
      "Share access with one admin or board secretary to compare how quickly they verify an amended rule."
    ],
    faqs: [
      {
        q: "Doesn't Google NotebookLM already provide inline citations?",
        a: "Yes—NotebookLM is well known for inline citations that point to extracted text passages from your sources. HOA Bud goes a step further for HOA operations by rendering the original PDF page side-by-side with yellow passage highlighting, tagging effective dates for amendments, and isolating multi-HOA staff permissions."
      },
      {
        q: "Can we use HOA Bud if our company runs Microsoft 365 instead of Google Workspace?",
        a: "Yes. HOA Bud works with email/password or Microsoft/Google sign-in and requires zero Google Workspace licensing."
      },
      {
        q: "What if we only manage one self-managed association?",
        a: "If NotebookLM meets your solo needs for free, use it! If your 5-person board wants a shared workspace where any director can open the highlighted page of a scanned declaration, HOA Bud's Board plan is $49/month after a 14-day free trial."
      },
      {
        q: "How does HOA Bud handle documents that don't mention a topic?",
        a: "Like a strict research desk, Bud refuses to guess—explicitly saying the topic is not in your documents and naming what policy or amendment might be missing."
      }
    ],
    relatedPmsSlug: "townsq",
    updatedAt: "2026-12-18"
  },
  {
    slug: "vantaca-hoai-alternative",
    competitorName: "Vantaca + HOAi",
    shortName: "Vantaca / HOAi",
    categoryBadge: "Enterprise HOA ERP + AI Fleet",
    cardAccent: "green",
    seoTitle: "Vantaca HOAi Alternative for Non-Vantaca CAM Firms — HOA Bud",
    seoDescription:
      "Looking for a Vantaca HOAi alternative without switching your PMS? Compare Vantaca + HOAi Fleet vs. HOA Bud's zero-migration governing-doc desk and flat $49–$399/mo pricing.",
    headline: "Want AI on your CC&Rs without migrating your whole firm to Vantaca?",
    subheadline:
      "Vantaca + HOAi delivers an enterprise ERP and full AI workforce. HOA Bud gives CINC, Buildium, AppFolio, and Enumerate firms instant governing-doc verification in five minutes.",
    geoDirectAnswer:
      "Vantaca + HOAi is a full-platform ERP and AI workforce suite designed around deep operational and financial automation, with a June 2026 Vantaca blog referencing $0.54/door/month alongside quote-based packaging. HOA Bud is a narrow, zero-migration alternative strictly for governing-document Q&A—working beside your current PMS at flat published rates ($49–$399/month).",
    fairDisclosureNote:
      "Per public vendor materials reviewed December 2026, Vantaca markets HOAi Fleet as a team of AI agents covering onboarding, board packets, month-end finance, and resident communications across Vantaca, Outlook, Teams, and SharePoint. A June 2026 Vantaca article referenced $0.54/door/month for HOAi; actual package scope, minimums, implementation fees, and core Vantaca ERP licensing require a custom sales quote and vary by firm.",
    matrix: [
      {
        dimension: "Scope",
        alternativeValue: "Full enterprise HOA ERP plus multi-agent AI Fleet (accounting, onboarding, board packets, voice/chat).",
        hoaBudValue: "Intentionally narrow: governing-document retrieval, OCR, page verification, and cited reply drafts only.",
        buyerTakeaway: "Choose Vantaca + HOAi to overhaul operations; choose HOA Bud to solve CC&R lookups today."
      },
      {
        dimension: "PMS requirement & migration",
        alternativeValue: "Deepest value centers on Vantaca's platform and multi-system onboarding workflows.",
        hoaBudValue: "Zero migration. Sits beside CINC, Buildium, AppFolio, Enumerate/TOPS, TownSq, or QuickBooks + Drive.",
        buyerTakeaway: "No data conversion, no lockbox change, and no staff ERP retraining."
      },
      {
        dimension: "Multi-community isolation",
        alternativeValue: "Enterprise portfolio controls and association selection inside Vantaca/HOAi.",
        hoaBudValue: "Clean per-community workspaces (`Board` 1, `Portfolio` 15, `Firm` 50, `Scale` 51+) with Owner/Admin/Member roles.",
        buyerTakeaway: "Every association's PDFs stay strictly isolated from day one."
      },
      {
        dimension: "Scanned PDF OCR + exact-page highlighting",
        alternativeValue: "Processes association documents and knowledge bases inside Fleet workflows.",
        hoaBudValue: "Built-in OCR for scans (up to 250 OCR pages/PDF) + split-pane viewer snapping to the highlighted PDF page.",
        buyerTakeaway: "Verify every rule line visually in two seconds before acting."
      },
      {
        dimension: "Pricing transparency",
        alternativeValue: "Quote-driven sales demo; June 2026 blog referenced $0.54/door/mo (e.g. $540/mo at 1,000 doors, excluding core ERP/minimums).",
        hoaBudValue: "Published self-serve pricing: $49 (1 HOA), $149 (15 HOAs), $399 (50 HOAs), $699+ (51+ HOAs), regardless of door count.",
        buyerTakeaway: "Predictable flat monthly bundles with zero per-door inflation."
      },
      {
        dimension: "Setup time & trial",
        alternativeValue: "Sales demo, scoping, and guided implementation onboarding.",
        hoaBudValue: "Self-serve 14-day free trial (no card required); upload first PDFs and ask questions in 5 minutes.",
        buyerTakeaway: "Test your hardest 1987 declaration before talking to anyone."
      }
    ],
    whenToChooseAlternative: {
      heading: "When to choose Vantaca + HOAi",
      intro: "Vantaca + HOAi makes strong sense if your strategic goal goes well beyond documents:",
      bullets: [
        "You are planning to adopt Vantaca as your core accounting, banking, violation, and operations ERP.",
        "You want automated AI agents handling month-end finance, AP coding, voice calls, and end-to-end back-office workflows.",
        "You have executive sponsorship and budget for an enterprise platform rollout and implementation project."
      ]
    },
    whenToChooseHoaBud: {
      heading: "When to choose HOA Bud",
      intro: "HOA Bud is built for CAM firms who want fast document relief with zero disruption:",
      bullets: [
        "You are happy keeping CINC, Buildium, AppFolio, Enumerate/TOPS, or QuickBooks + Drive as your system of record.",
        "You want flat per-community pricing ($149/mo for 15 communities; $399/mo for 50 communities) instead of per-door quotes.",
        "You want a self-serve 14-day trial where managers upload messy PDFs today and get page-highlighted citations in 5 minutes."
      ]
    },
    switchingChecklist: [
      "Keep your current PMS open in Tab 1—you don't migrate a single accounting ledger to try HOA Bud.",
      "Pick up to 5 associations on the 14-day no-card trial (up to 50 PDFs and 150 questions).",
      "Time how fast a coordinator resolves 10 real resident rule questions using Bud's highlighted PDF pane."
    ],
    faqs: [
      {
        q: "Is HOA Bud an ERP or full accounting alternative to Vantaca?",
        a: "No. HOA Bud only competes with the governing-document lookup job—not accounting, payables, lockbox banking, work orders, or resident billing. That narrow scope is why you can adopt it in five minutes without leaving CINC, Buildium, AppFolio, or Enumerate."
      },
      {
        q: "How does flat community pricing compare to per-door pricing?",
        a: "Per-door pricing scales with unit count (for illustration only, 1,000 doors at $0.54/door/mo equals $540/mo before any base ERP or minimums, though actual HOAi packages vary by quote). HOA Bud Portfolio is $149/month flat for up to 15 communities regardless of how many doors those communities contain."
      },
      {
        q: "What if we manage 80 or 120 communities?",
        a: "Our Scale tier starts at $699/month ($6,990/year) for 51+ communities, 30+ seats, concierge document import, and invoiced billing—still without forcing an ERP migration."
      },
      {
        q: "Does HOA Bud automate violation letters or send emails automatically?",
        a: "No. HOA Bud drafts copyable replies with page citations and prepares printable briefing packets, always requiring a manager to review the highlighted PDF page before sending or escalating to counsel."
      }
    ],
    relatedPmsSlug: "cinc-systems",
    updatedAt: "2026-12-18"
  },
  {
    slug: "ctrl-f-shared-drive-vs-hoa-bud",
    competitorName: "Ctrl+F & Shared Drives",
    shortName: "Ctrl+F & Drive",
    categoryBadge: "Manual File Search",
    cardAccent: "yellow",
    seoTitle: "Ctrl+F & Shared Drive vs. HOA Bud — Stop Missing Scanned Clauses",
    seoDescription:
      "Compare manual Ctrl+F PDF searching in SharePoint, Google Drive, or Adobe Reader against HOA Bud. See why OCR, plain-English search, and amendment conflict warnings save hours per week.",
    headline: "Ctrl+F & Shared Drives vs. HOA Bud: Why manual PDF hunting breaks at scale.",
    subheadline:
      "Ctrl+F is free and built into every computer—until you open a crooked 1987 fax scan, guess the wrong legal synonym, or miss a two-page 2024 amendment in another folder.",
    geoDirectAnswer:
      "Manual Ctrl+F inside Google Drive, SharePoint, or Adobe Reader costs $0 extra but fails completely on image-only scanned PDFs, misses legal synonyms like 'outbuilding' versus 'shed', and checks only one file at a time. HOA Bud OCRs scans automatically, searches every community document together, and highlights the exact matching PDF page.",
    fairDisclosureNote:
      "Standard PDF viewers (Chrome, Edge, Preview, Adobe Acrobat Reader) and cloud drives (Google Drive, SharePoint, Dropbox) remain essential for storing and viewing files. If you only check clean digital PDFs once a month, Ctrl+F works fine. This comparison evaluates day-to-day multi-community CAM operations.",
    matrix: [
      {
        dimension: "Scope & cost",
        alternativeValue: "$0 incremental tool cost using existing cloud folders and desktop PDF viewers.",
        hoaBudValue: "Dedicated HOA rule desk at $49/mo (1 HOA), $149/mo (15 HOAs), or $399/mo (50 HOAs) with 14-day free trial.",
        buyerTakeaway: "Pays for itself if it saves a single CAM or coordinator a few hours each month."
      },
      {
        dimension: "1980s–2000s image-only scans",
        alternativeValue: "Ctrl+F returns '0 of 0 matches' on non-OCR image scans unless manually OCR'd file by file.",
        hoaBudValue: "Automatically runs OCR on pages missing text (up to 250 OCR pages/PDF) and highlights the found passage on the page.",
        buyerTakeaway: "Turns unsearchable county-recorded scans into instant answers."
      },
      {
        dimension: "Keyword vs. plain-English meaning",
        alternativeValue: "Exact word match only—searching 'shed' misses 'detached outbuilding' or 'accessory structure'.",
        hoaBudValue: "Semantic + keyword search understands homeowner phrasing and quotes the exact legal wording.",
        buyerTakeaway: "New admins find the rule without knowing 1980s legal vocabulary."
      },
      {
        dimension: "Multi-community isolation",
        alternativeValue: "Folder-wide search can surface similarly named 'Rules.pdf' files across multiple HOAs.",
        hoaBudValue: "Every query is locked inside one community workspace so rules never cross associations.",
        buyerTakeaway: "Zero chance of opening the wrong association's PDF tab by mistake."
      },
      {
        dimension: "Amendment & effective-date trap",
        alternativeValue: "Ctrl+F inside an old CC&R PDF gives zero warning that a newer Amendment overruled that section.",
        hoaBudValue: "Searches Declaration, Bylaws, Rules, and Amendments together and flags conflicting effective dates.",
        buyerTakeaway: "Stops outdated fine or ARC notices before they go out."
      },
      {
        dimension: "Shareable proof & reply drafting",
        alternativeValue: "Manual copy-paste from awkward multi-column PDFs, often breaking line wraps and omitting page citations.",
        hoaBudValue: "1-click copyable cited reply draft and printable briefing with verbatim blockquote + exact PDF page number.",
        buyerTakeaway: "Cleaner audit trail for boards, homeowners, and attorneys."
      },
      {
        dimension: "Setup time",
        alternativeValue: "Already installed on every staff laptop.",
        hoaBudValue: "5 minutes per community; test any local PDF first in our free browser CC&R OCR Checker.",
        buyerTakeaway: "Keep your shared drive as backup while migrating zero workflows."
      }
    ],
    whenToChooseAlternative: {
      heading: "When to stick with Ctrl+F & Shared Drives",
      intro: "You don't need extra software if your governing-document volume is light:",
      bullets: [
        "You manage 1–2 newer communities whose PDFs were exported directly from Word with crisp selectable text.",
        "You only field one or two governing-document questions a month and already know every section by heart.",
        "Every amendment is already consolidated into one clean, bookmarked master PDF."
      ]
    },
    whenToChooseHoaBud: {
      heading: "When to choose HOA Bud",
      intro: "Upgrade past Ctrl+F once volume, messy scans, or new staff enter the picture:",
      bullets: [
        "Any percentage of your older declarations fail Ctrl+F because they were scanned or faxed years ago.",
        "You manage 5–50+ communities and waste hours weekly cross-checking separate Declarations, Bylaws, Rules, and Amendments.",
        "You want junior admins or volunteer board members to verify the exact highlighted PDF page in seconds instead of interrupting senior CAMs."
      ]
    },
    switchingChecklist: [
      "Run one of your oldest community CC&R PDFs through our free browser CC&R OCR Checker to see what % of pages are invisible to Ctrl+F.",
      "Upload 2–5 communities into the free 14-day HOA Bud trial alongside your existing SharePoint or Google Drive folders.",
      "Track how many senior-CAM Slack/email interruptions disappear in week one."
    ],
    faqs: [
      {
        q: "Can't we just run Adobe Acrobat OCR on our Google Drive PDFs?",
        a: "Batch-OCR helps Ctrl+F read characters, but it still searches one file at a time, still misses legal synonyms ('trailer' vs. 'recreational vehicle', 'shed' vs. 'outbuilding'), and still won't warn you when a 2024 amendment overrides a 1998 declaration."
      },
      {
        q: "What if we already keep neat subfolders by community in Google Drive?",
        a: "Great—that makes uploading to HOA Bud take under two minutes per community! Keep Drive as your master storage and use HOA Bud as your team's fast search and citation desk."
      },
      {
        q: "Does HOA Bud tell us which exact PDF page a quote lives on?",
        a: "Yes. Every citation uses the 1-based PDF page number (so PDF p. 14 matches what opens in the split-pane viewer), avoiding confusion when scanned page numbers printed at the bottom differ from PDF pagination."
      },
      {
        q: "How quickly can we test if our PDFs are unsearchable?",
        a: "Instantaneous: open our free CC&R OCR Checker tool right in your browser—your PDF stays on your machine while it scores every page for text searchability."
      }
    ],
    relatedPmsSlug: "sharepoint-google-drive",
    updatedAt: "2026-12-18"
  }
];

export const PMS_COMPANIONS_BY_SLUG: Record<PmsSlug, PmsCompanionPage> = PMS_COMPANION_LIST.reduce(
  (acc, item) => {
    acc[item.slug] = item;
    return acc;
  },
  {} as Record<PmsSlug, PmsCompanionPage>
);

export const COMPARE_BY_SLUG: Record<CompareSlug, ComparePage> = COMPARE_LIST.reduce(
  (acc, item) => {
    acc[item.slug] = item;
    return acc;
  },
  {} as Record<CompareSlug, ComparePage>
);

export function getPmsCompanion(slug: string): PmsCompanionPage | undefined {
  return (PMS_SLUGS as readonly string[]).includes(slug)
    ? PMS_COMPANIONS_BY_SLUG[slug as PmsSlug]
    : undefined;
}

export function getComparePage(slug: string): ComparePage | undefined {
  return (COMPARE_SLUGS as readonly string[]).includes(slug)
    ? COMPARE_BY_SLUG[slug as CompareSlug]
    : undefined;
}

export function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}
