export type BlogSlug =
  | "ccrs-vs-bylaws-vs-amendments-hoa-hierarchy"
  | "why-ctrl-f-fails-on-scanned-hoa-ccrs"
  | "texas-hoa-governing-documents-chapter-209-guide"
  | "florida-hb-1203-hb-1021-hoa-condo-records-checklist"
  | "california-davis-stirling-hoa-document-requests-guide"
  | "how-hoa-boards-avoid-unauthorized-practice-of-law";

export type BlogCategory = "Governance" | "Document Ops" | "State Law" | "Board Risk";

export type BlogAccentColor = "yellow" | "blue" | "green";

export type BlogListItem = {
  title?: string;
  text: string;
};

export type BlogContentBlock =
  | { type: "paragraph"; text: string }
  | { type: "list"; style: "checklist" | "bullet" | "numbered"; items: readonly BlogListItem[] }
  | {
      type: "table";
      caption?: string;
      headers: readonly string[];
      rows: readonly (readonly string[])[];
    }
  | {
      type: "callout";
      tone: BlogAccentColor;
      label: string;
      text: string;
      cta?: { href: string; label: string };
      secondaryCta?: { href: string; label: string };
    }
  | { type: "quote"; citation: string; text: string };

export type BlogSection = {
  id: string;
  heading: string;
  blocks: readonly BlogContentBlock[];
};

export type BlogSource = {
  title: string;
  citation: string;
  url: string;
  note?: string;
};

export type BlogFaq = {
  q: string;
  a: string;
};

export type BlogPost = {
  slug: BlogSlug;
  title: string;
  description: string;
  category: BlogCategory;
  topicBadge: string;
  accentColor: BlogAccentColor;
  readingTimeMinutes: number;
  publishedAt: string;
  updatedAt: string;
  audience: string;
  disclaimer: string;
  quickAnswer: string;
  keyCitations: readonly string[];
  sections: readonly BlogSection[];
  sources: readonly BlogSource[];
  faqs: readonly BlogFaq[];
  relatedSlugs: readonly BlogSlug[];
};

export const BLOG_LEGAL_DISCLAIMER =
  "Informational only — not legal advice. Statutes, case law, and agency enforcement directives change over time, and county-recorded declarations vary by community. Always confirm compliance decisions and enforcement actions with your association's legal counsel.";

export const BLOG_SLUGS: readonly BlogSlug[] = [
  "ccrs-vs-bylaws-vs-amendments-hoa-hierarchy",
  "why-ctrl-f-fails-on-scanned-hoa-ccrs",
  "texas-hoa-governing-documents-chapter-209-guide",
  "florida-hb-1203-hb-1021-hoa-condo-records-checklist",
  "california-davis-stirling-hoa-document-requests-guide",
  "how-hoa-boards-avoid-unauthorized-practice-of-law"
] as const;

export const BLOG_CATEGORIES: readonly BlogCategory[] = [
  "Governance",
  "Document Ops",
  "State Law",
  "Board Risk"
] as const;

export const BLOG_POSTS: readonly BlogPost[] = [
  {
    slug: "ccrs-vs-bylaws-vs-amendments-hoa-hierarchy",
    title: "CC&Rs vs. Bylaws vs. Amendments: The HOA Governing Document Hierarchy",
    description:
      "A practical reference for HOA boards and community managers on resolving rule conflicts—from federal overrides and state HOA codes down through CC&Rs, amendments, bylaws, and board policies.",
    category: "Governance",
    topicBadge: "Document Hierarchy",
    accentColor: "yellow",
    readingTimeMinutes: 8,
    publishedAt: "2026-12-18",
    updatedAt: "2026-12-18",
    audience: "HOA Boards & Community Association Managers",
    disclaimer: BLOG_LEGAL_DISCLAIMER,
    quickAnswer:
      "When HOA rules conflict, federal and state statutes sit at the top, followed by the recorded Declaration (CC&Rs) and its recorded amendments, Articles of Incorporation, Bylaws, and board-adopted Rules and Resolutions. Lower rules cannot contradict higher ones, and newer recorded amendments supersede earlier clauses on the exact same topic.",
    keyCitations: [
      "47 C.F.R. § 1.4000 (OTARD)",
      "42 U.S.C. § 3604(f)(3)(B)",
      "24 C.F.R. § 100.204",
      "Pub. L. 109-243 (4 U.S.C. § 5 note)"
    ],
    sections: [
      {
        id: "why-hierarchy-decides-disputes",
        heading: "Why document hierarchy prevents costly enforcement mistakes",
        blocks: [
          {
            type: "paragraph",
            text: "Every community association accumulates layers of paperwork over decades: an original 1980s or 1990s Declaration of Covenants, Conditions, and Restrictions (CC&Rs), two or three recorded amendments, corporate bylaws, architectural guidelines, and annual board resolutions. When an owner applies to install a satellite dish, park a work truck, or lease a unit, quoting a single PDF page without checking where that document sits in the legal hierarchy is one of the fastest ways a board creates unenforceable fines."
          },
          {
            type: "paragraph",
            text: "In community association governance, authority flows downward from public law into private recorded covenants and then into corporate operating rules. No lower-tier document—such as a board-adopted rule or fine schedule—can grant authority that contradicts a higher-tier document or preemptive federal or state law."
          }
        ]
      },
      {
        id: "seven-tier-hierarchy-table",
        heading: "The 7-tier HOA governing document hierarchy",
        blocks: [
          {
            type: "paragraph",
            text: "Use this standard precedence ladder whenever two community rules or statutes appear to give conflicting answers:"
          },
          {
            type: "table",
            caption: "Standard HOA legal authority ladder from highest precedence (1) to lowest (7)",
            headers: ["Priority", "Document or Law", "Primary Scope", "Conflict Rule"],
            rows: [
              [
                "1 (Highest)",
                "Federal Statutes & Regulations",
                "Fair housing accommodations, OTARD antennas/dishes, U.S. flag display, military protections",
                "Overrides conflicting state laws, CC&Rs, bylaws, and board rules nationwide"
              ],
              [
                "2",
                "State Condominium / HOA Statutes",
                "Records transparency, notice timelines, security/solar/flag overrides, voting & lien procedures",
                "Supersedes conflicting recorded covenants or bylaws unless the statute defers to the declaration"
              ],
              [
                "3",
                "Recorded Plat & CC&Rs + Recorded Amendments",
                "Property use restrictions, maintenance duties, assessments, architectural authority, easements",
                "Newer recorded amendments override older CC&R clauses on the same subject"
              ],
              [
                "4",
                "Articles of Incorporation",
                "Legal creation of the nonprofit corporate entity, corporate purpose, basic powers",
                "Controls over bylaws if corporate structure provisions conflict"
              ],
              [
                "5",
                "Bylaws",
                "Internal corporate governance: board size, elections, quorum, officer roles, meeting notice",
                "Controls over board rules/resolutions, but yields to statutes, CC&Rs, and Articles"
              ],
              [
                "6",
                "Rules, Regulations & Architectural Guidelines",
                "Day-to-day amenity hours, parking logistics, paint palettes, ARC submission checklists",
                "Valid only within rule-making power granted by the CC&Rs or statute"
              ],
              [
                "7 (Lowest)",
                "Board Policies & Operational Resolutions",
                "Collection steps, fine schedules, records inspection workflows, vendor charters",
                "Must conform to every higher tier and statutory notice/adoption rules"
              ]
            ]
          }
        ]
      },
      {
        id: "federal-overrides-boards-miss",
        heading: "Three federal overrides HOA boards miss most often",
        blocks: [
          {
            type: "paragraph",
            text: "Old CC&Rs almost always contain categorical prohibitions written before modern federal protections—or written broadly without carve-outs. Before denying an owner request based on a 25-year-old covenant, boards and managers should check three common federal preemptions:"
          },
          {
            type: "table",
            caption: "Federal laws and rules that override conflicting HOA covenants",
            headers: ["Federal Authority", "What It Protects", "What Boards May Still Regulate", "Common Board Trap"],
            rows: [
              [
                "FCC OTARD Rule (47 C.F.R. § 1.4000)",
                "DBS satellite dishes 1 meter (39.37 in.) or less, TV antennas, and qualifying fixed wireless antennas inside an owner's or tenant's exclusive-use area",
                "Neutral, clearly defined safety rules or official historic-district preservation rules; shared common areas not under exclusive use",
                "Requiring prior architectural approval that delays installation or forces relocation that impairs signal quality or imposes unreasonable cost"
              ],
              [
                "Fair Housing Act (42 U.S.C. § 3604(f)(3)(B) & 24 C.F.R. § 100.204)",
                "Reasonable accommodations in rules, policies, or services (including pet limits, breed bans, and pet fees) needed for a person with a disability",
                "Direct threats to health or safety or fundamental alterations; verifying disability-related need within lawful bounds",
                "Treating the 2025–2026 withdrawal of HUD FHEO-2020-01 as repealing the Fair Housing Act itself"
              ],
              [
                "Freedom to Display the American Flag Act of 2005 (Pub. L. 109-243, 4 U.S.C. § 5 note)",
                "Display of the U.S. flag on property owned or under the resident's exclusive use or possession",
                "Reasonable time, place, or manner rules protecting a substantial association interest, consistent with the U.S. Flag Code",
                "Enforcing blanket 'no flags or signs' clauses drafted before July 2006"
              ]
            ]
          },
          {
            type: "callout",
            tone: "blue",
            label: "2026 HUD Update on Assistance Animals",
            text: "HUD formally withdrew sub-regulatory guidance FHEO-2020-01 and FHEO-2013-01 (effective September 17, 2025; published in the Federal Register on April 6, 2026) and FHEO narrowed its administrative enforcement focus in May 2026 toward individually trained assistance animals. However, 42 U.S.C. § 3604(f)(3)(B), 24 C.F.R. § 100.204, private civil Fair Housing Act lawsuits, and broader state or local fair housing laws remain fully active. Route every accommodation request to association legal counsel rather than issuing an automatic pet-rule denial."
          }
        ]
      },
      {
        id: "amendments-and-effective-dates",
        heading: "How amendments interact with original CC&Rs",
        blocks: [
          {
            type: "paragraph",
            text: "A frequent point of confusion on boards is assuming an amendment replaces the entire declaration, or conversely relying on an unamended PDF copy of the original 1998 declaration while a 2024 recorded amendment changed the leasing or parking section."
          },
          {
            type: "list",
            style: "bullet",
            items: [
              {
                title: "Targeted Amendment",
                text: "Modifies, deletes, or adds specific numbered sections. Every untouched section of the original CC&Rs remains binding, while the newer amendment governs the exact clause it replaced."
              },
              {
                title: "Amended and Restated Declaration",
                text: "Consolidates the original declaration and prior amendments into one fresh recorded instrument so boards do not have to cross-reference five separate recordings."
              },
              {
                title: "Effective Date vs. Upload Date",
                text: "Always track the recording or adoption effective date—not the date a manager uploaded the PDF into a shared folder. Two amendments in the same library can only be reconciled cleanly by effective date."
              }
            ]
          }
        ]
      },
      {
        id: "five-step-triage-checklist",
        heading: "5-step rule-lookup workflow for boards and CAMs",
        blocks: [
          {
            type: "list",
            style: "checklist",
            items: [
              {
                title: "1. Screen for federal or state preemption",
                text: "If the request involves an antenna, disability accommodation, flag, solar panel, security fence, or pickup truck, flag statutory overrides before reading the CC&Rs in isolation."
              },
              {
                title: "2. Check recorded amendments first (newest effective date)",
                text: "Verify whether any later amendment modified the parking, rental, pet, or architectural article."
              },
              {
                title: "3. Read the base CC&Rs clause verbatim",
                text: "Confirm whether the restriction lives in the recorded covenants or only in a board policy."
              },
              {
                title: "4. Verify Bylaws and Board Rules match authority",
                text: "Check that quorum, notice periods, and fine policies align with both the Bylaws and state law."
              },
              {
                title: "5. Verify the PDF itself is actually searchable",
                text: "Older recorded amendments are often image scans invisible to Ctrl+F. Run a quick local check with HOA Bud's free CC&R OCR Checker or test multi-document rule lookup in the Magnolia Creek live demo."
              }
            ]
          },
          {
            type: "callout",
            tone: "yellow",
            label: "Verify every rule on the exact page",
            text: "Inside HOA Bud, each community keeps its Amendments, CC&Rs, Bylaws, Rules, and Policies labeled by hierarchy rank and effective date so answers cite the exact PDF page.",
            cta: { href: "/tools/ccr-ocr-checker", label: "Audit a PDF free" },
            secondaryCta: { href: "/demo", label: "Try live demo" }
          }
        ]
      }
    ],
    sources: [
      {
        title: "47 C.F.R. § 1.4000 — Over-the-Air Reception Devices (OTARD) Rule",
        citation: "47 C.F.R. § 1.4000 (eCFR)",
        url: "https://www.ecfr.gov/current/title-47/chapter-I/subchapter-A/part-1/subpart-S/section-1.4000",
        note: "Federal preemption barring restrictions that impair qualifying satellite dishes, TV antennas, and fixed wireless antennas on exclusive-use property."
      },
      {
        title: "FCC Information Sheet: Over-the-Air Reception Devices Rule",
        citation: "Federal Communications Commission",
        url: "https://www.fcc.gov/media/over-air-reception-devices-rule",
        note: "Official FCC guidance explaining covered antenna sizes, exclusive-use boundaries, and safety/historic exceptions."
      },
      {
        title: "Freedom to Display the American Flag Act of 2005",
        citation: "Pub. L. 109-243, 120 Stat. 572 (4 U.S.C. § 5 note)",
        url: "https://www.govinfo.gov/app/details/PLAW-109publ243",
        note: "Prohibits HOAs, condos, and co-ops from banning U.S. flag displays on property within a member's ownership or exclusive use."
      },
      {
        title: "24 C.F.R. § 100.204 — Reasonable Accommodations",
        citation: "24 C.F.R. § 100.204 (eCFR)",
        url: "https://www.ecfr.gov/current/title-24/subtitle-B/chapter-I/subchapter-A/part-100/subpart-D/section-100.204",
        note: "Implementing regulation under the Fair Housing Act requiring reasonable accommodations in rules, policies, practices, or services."
      },
      {
        title: "HUD Withdrawal of FHEO Guidance Documents",
        citation: "Docket No. FR-6571-N-01 (April 6, 2026)",
        url: "https://www.federalregister.gov/documents/2026/04/06",
        note: "Formal Federal Register publication confirming withdrawal of FHEO-2020-01 and FHEO Notice 2013-01 while underlying statutory obligations under 42 U.S.C. § 3604 remain."
      },
      {
        title: "DOJ Civil Rights Division: Fair Housing Act Overview",
        citation: "42 U.S.C. §§ 3601–3619",
        url: "https://www.justice.gov/crt/housing",
        note: "Department of Justice overview of federal Fair Housing Act statutory protections."
      }
    ],
    faqs: [
      {
        q: "When HOA bylaws and CC&Rs conflict, which document controls?",
        a: "The recorded CC&Rs (Declaration) almost always control over Bylaws. Bylaws govern internal corporate administration—such as elections, board terms, officer roles, and meeting quorums—whereas CC&Rs create real property covenants running with the land."
      },
      {
        q: "Can an HOA board pass a rental cap through Rules & Regulations without amending the CC&Rs?",
        a: "Usually no. Courts and state HOA statutes generally treat permanent leasing prohibitions or occupancy limits as property-use restrictions that must live in the recorded Declaration (CC&Rs) via a membership vote, unless the CC&Rs explicitly delegate leasing-cap authority to the board and state law permits it. Always ask association counsel before enforcing a board-adopted leasing rule."
      },
      {
        q: "What is the difference between a recorded amendment and an Amended and Restated Declaration?",
        a: "A targeted amendment changes only specific sections while leaving the rest of the prior declaration intact. An Amended and Restated Declaration rewrites and consolidates the entire document into one current recorded text, replacing earlier versions once properly approved and recorded."
      },
      {
        q: "Does the FCC OTARD rule allow homeowners to mount a satellite dish on a shared condo roof?",
        a: "No. Under 47 C.F.R. § 1.4000, OTARD protects antennas placed inside areas where the resident holds ownership or exclusive use or control, such as a single-family home yard or a condo's exclusive-use balcony or patio—not shared common elements like a common building roof or hallway."
      }
    ],
    relatedSlugs: [
      "why-ctrl-f-fails-on-scanned-hoa-ccrs",
      "texas-hoa-governing-documents-chapter-209-guide",
      "how-hoa-boards-avoid-unauthorized-practice-of-law"
    ]
  },
  {
    slug: "why-ctrl-f-fails-on-scanned-hoa-ccrs",
    title: "Why Ctrl+F Fails on Scanned HOA CC&Rs (and How Boards Fix It)",
    description:
      "How image-only county recorder scans, partial header stamps, and legacy OCR errors cause HOA boards and CAMs to miss critical amendments—plus how to audit any PDF locally in seconds.",
    category: "Document Ops",
    topicBadge: "OCR & PDF Search",
    accentColor: "blue",
    readingTimeMinutes: 7,
    publishedAt: "2026-12-18",
    updatedAt: "2026-12-18",
    audience: "HOA Boards & Community Association Managers",
    disclaimer: BLOG_LEGAL_DISCLAIMER,
    quickAnswer:
      "Ctrl+F fails on older HOA CC&Rs because county-recorded deeds and faxed amendments are often saved as flat raster page images without an embedded Unicode text layer. Worse, sloppy legacy OCR creates partial or garbled text, producing false zero-match searches. Auditing pages and running modern OCR prevents missed amendments.",
    keyCitations: [
      "ISO 19005 (PDF/A Family)",
      "PDF/A-1b vs. PDF/A-1a / PDF/A-u",
      "Unicode Text Layer Standards"
    ],
    sections: [
      {
        id: "why-readable-pdfs-return-zero-hits",
        heading: "The silent trap: why a readable PDF returns '0 results found'",
        blocks: [
          {
            type: "paragraph",
            text: "Open a 1994 Declaration or a 2008 recorded amendment on screen and every word looks legible to your eyes. Press Ctrl+F, type 'leasing', 'trailer', or 'fence', and the viewer says '0 matches.' That mismatch happens because PDF is a container format that can store either real selectable text streams or flat scanned pictures of paper."
          },
          {
            type: "paragraph",
            text: "County clerk imaging systems, title company packets, and 1990s office copiers historically exported scanned recordings as raster images wrapped inside a PDF—often conforming only to basic visual preservation standards like PDF/A-1b. As Library of Congress preservation documentation notes, basic visual conformance preserves how a page looks on screen and can contain purely raster images with no usable text layer, whereas higher Unicode and accessible profiles (such as PDF/A-1a or PDF/A-u) require mapped Unicode characters and logical reading order."
          }
        ]
      },
      {
        id: "three-failure-modes-table",
        heading: "Three hidden search failures inside HOA PDF libraries",
        blocks: [
          {
            type: "paragraph",
            text: "Even worse than an obviously dead scan is a 'hybrid' or partially OCR'd PDF that tricks staff into believing Ctrl+F worked:"
          },
          {
            type: "table",
            caption: "Common PDF text-layer defects in HOA governing documents",
            headers: ["Failure Mode", "What It Looks Like", "Why Ctrl+F Tricks Staff", "Diagnostic Signal"],
            rows: [
              [
                "Pure Image Scan",
                "Crisp or fax-grainy page image; cursor stays a hand/crosshair and cannot select words",
                "Ctrl+F quietly returns zero results, leading managers to assume 'our CC&Rs have no rule on this'",
                "0 extractable characters on the page"
              ],
              [
                "Header / Recorder Stamp Only",
                "County recorder stamped 'INSTR #2006-04192 Page 12 of 48' across a scanned covenant page",
                "Ctrl+F finds the word 'Page' or '2006', convincing staff the PDF is searchable while the actual covenant body is an unsearchable image",
                "1 to 79 extractable characters on the page"
              ],
              [
                "Broken Legacy OCR / Multi-Column Skew",
                "1990s OCR misread two-column type, notary seals, or fax lines ('fence' becomes 'fcnco' or columns merge across lines)",
                "Some words match and others vanish silently, breaking exact-phrase searches and legal section lookups",
                "Garbled characters, split words, or scrambled reading order"
              ]
            ]
          }
        ]
      },
      {
        id: "why-broken-search-costs-boards-money",
        heading: "Operational risks when boards rely on broken PDF search",
        blocks: [
          {
            type: "list",
            style: "bullet",
            items: [
              {
                title: "Missed superseding amendments",
                text: "If pages 1–40 of your original Declaration are digital text (converted from Word) but the 2019 recorded Amendment is a scanned county PDF, Ctrl+F across your folder surfaces the repealed 1998 rule and misses the 2019 override."
              },
              {
                title: "Missed statutory response deadlines",
                text: "States like California (10-calendar-day resale packets under Civ. Code § 4530 and 10-business-day inspection clocks under § 5210) and Florida (30-day condominium portal uploads under § 718.111(12)(g)) leave little room for manual page-by-page skimming."
              },
              {
                title: "Inconsistent architectural and violation enforcement",
                text: "When a manager cannot find a section during an email reply, boards risk issuing conflicting ARC denials or citing the wrong subsection—exposing the association to challenges and attorney fee disputes."
              }
            ]
          }
        ]
      },
      {
        id: "how-to-audit-pdfs-locally",
        heading: "How to audit every HOA PDF in 30 seconds without uploading private files",
        blocks: [
          {
            type: "paragraph",
            text: "Before migrating documents into a homeowner portal or relying on desktop search, community managers should run a page-by-page text-layer audit across every Declaration, Bylaw, and Amendment in the portfolio."
          },
          {
            type: "list",
            style: "checklist",
            items: [
              {
                title: "1. Inspect page character counts locally",
                text: "Open HOA Bud's free CC&R Searchability & OCR Checker. It runs 100% locally in your browser using pdf.js—your confidential governing documents never leave your device."
              },
              {
                title: "2. Review the color-coded page heatmap (up to 300 pages)",
                text: "Green pages (80+ extractable characters) support reliable Ctrl+F. Yellow pages (1–79 characters) reveal recorder stamps or partial fragments hiding an image scan. Dark-ink pages (0 characters) are pure unsearchable scans."
              },
              {
                title: "3. Prioritize recorded amendments and fine schedules",
                text: "Even a 3-page scanned amendment overrides a 90-page digital declaration. Fix or ingest scanned amendments first so every rule lookup reflects current law."
              },
              {
                title: "4. Pair OCR with page-locked citations",
                text: "Running modern OCR restores searchable text, and pairing it with a page-pinned citation viewer lets board members verify the exact highlighted sentence on the original scanned page in seconds."
              }
            ]
          },
          {
            type: "callout",
            tone: "yellow",
            label: "Audit your community's PDFs right now",
            text: "Drop any CC&R or recorded amendment into HOA Bud's free CC&R OCR Checker to spot pages invisible to Ctrl+F—or test clean and scanned documents together inside the Magnolia Creek Live Demo.",
            cta: { href: "/tools/ccr-ocr-checker", label: "Check your CC&Rs free" },
            secondaryCta: { href: "/demo", label: "Open live demo" }
          }
        ]
      }
    ],
    sources: [
      {
        title: "Library of Congress: PDF/A Family (ISO 19005) Format Description",
        citation: "Library of Congress Sustainability of Digital Formats (fdd000318)",
        url: "https://www.loc.gov/preservation/digital/formats/fdd/fdd000318.shtml",
        note: "Explains archival PDF/A conformance levels and when raster scans lack searchable text layers."
      },
      {
        title: "Library of Congress: PDF/A-1 (ISO 19005-1:2005) Specification",
        citation: "Library of Congress Sustainability of Digital Formats (fdd000125)",
        url: "https://www.loc.gov/preservation/digital/formats/fdd/fdd000125.shtml",
        note: "Details visual preservation (Level B) versus full text-layer and structural requirements."
      },
      {
        title: "Library of Congress: PDF/A-1a Accessible Conformance",
        citation: "Library of Congress Sustainability of Digital Formats (fdd000251)",
        url: "https://www.loc.gov/preservation/digital/formats/fdd/fdd000251.shtml",
        note: "Outlines Unicode mapping and logical reading order requirements for reliable text extraction and accessibility."
      }
    ],
    faqs: [
      {
        q: "Why can I highlight the page number at the bottom of a scanned CC&R PDF when Ctrl+F misses the covenants?",
        a: "Many county recording systems stamp a digital barcode, instrument number, or page footer onto an image scan. That adds 10–40 characters of real text on top of an image-only page, tricking basic PDF viewers into acting searchable while the covenant paragraphs remain invisible."
      },
      {
        q: "Is it safe to check confidential board minutes or unredacted CC&Rs in HOA Bud's CC&R OCR Checker?",
        a: "Yes. The CC&R Searchability & OCR Checker processes up to 300 pages 100% locally inside your web browser using pdf.js. No file bytes or text are transmitted to a server."
      },
      {
        q: "Does desktop OCR fix crooked 1980s faxes and two-column declarations?",
        a: "Legacy desktop OCR often struggles with skewed baselines, fax speckles, notary seals, and two-column text wrapping—creating garbled words or merged columns. Modern document AI OCR handles multi-column layouts and low-contrast scans much more accurately, though boards should still verify highlighted source pages."
      },
      {
        q: "How does HOA Bud handle a PDF that mixes typed digital pages and scanned signature exhibits?",
        a: "HOA Bud inspects every page individually. Born-digital pages with usable text layers are indexed immediately from their native text, while image-only or sparse-text pages are routed through OCR so signature exhibits and scanned amendments are searched alongside typed pages."
      }
    ],
    relatedSlugs: [
      "ccrs-vs-bylaws-vs-amendments-hoa-hierarchy",
      "florida-hb-1203-hb-1021-hoa-condo-records-checklist",
      "california-davis-stirling-hoa-document-requests-guide"
    ]
  },
  {
    slug: "texas-hoa-governing-documents-chapter-209-guide",
    title: "Texas Property Code Chapter 209 & SB 1588: Board Guide to Governing Documents",
    description:
      "What Texas HOA boards and CAMs must post online under § 207.006, file with TREC within 7 days under § 209.004, adopt under HB 614, and honor before fining or sending accounts to collections.",
    category: "State Law",
    topicBadge: "Texas · Ch. 209",
    accentColor: "green",
    readingTimeMinutes: 9,
    publishedAt: "2026-12-18",
    updatedAt: "2026-12-18",
    audience: "Texas HOA Boards & Community Association Managers",
    disclaimer: BLOG_LEGAL_DISCLAIMER,
    quickAnswer:
      "Under Texas Property Code §§ 207.006 and 209.004 (expanded by SB 1588), Texas HOAs with 60 or more lots or a management company must post current dedicatory instruments online and file management certificates with the county and TREC within 7 days, or risk losing attorney's fees and interest recovery.",
    keyCitations: [
      "Tex. Prop. Code § 207.006",
      "Tex. Prop. Code § 209.004",
      "Tex. Prop. Code § 209.006 & § 209.0061",
      "Tex. Prop. Code § 209.0064",
      "Tex. Prop. Code § 202.012 & § 202.023"
    ],
    sections: [
      {
        id: "sb-1588-website-and-trec-filing",
        heading: "SB 1588 website posting & the 7-day TREC management certificate rule",
        blocks: [
          {
            type: "paragraph",
            text: "Passed during the 87th Texas Legislature (effective September 1, 2021), Senate Bill 1588 tied two compliance duties tightly together for single-family residential Property Owners' Associations (POAs) governed by Chapters 207 and 209: public website access to current governing documents and statewide filing of Management Certificates with the Texas Real Estate Commission (TREC)."
          },
          {
            type: "list",
            style: "checklist",
            items: [
              {
                title: "Website threshold (Tex. Prop. Code § 207.006)",
                text: "Applies to any subdivision with at least 60 lots OR any association that has contracted with a management company, regardless of lot count. Current dedicatory instruments filed in county deed records (declarations, covenants, bylaws, certificate of formation, rules, and amendments) must be posted on an internet website accessible to members."
              },
              {
                title: "County recording & 30-day update clock (Tex. Prop. Code § 209.004)",
                text: "The association must record a Management Certificate in the real property records of each county where the subdivision sits, listing recording data, managing agent contact details, transfer/resale fees, and the website URL hosting dedicatory instruments. Changes require an amended certificate recorded within 30 days after notice of the change."
              },
              {
                title: "7-day TREC electronic filing rule (§ 209.004(b-1))",
                text: "No later than the 7th day after filing a new or amended Management Certificate with the county clerk, the association must electronically file it on TREC's statewide database (hoa.texas.gov)."
              },
              {
                title: "Financial penalty for missed filings",
                text: "During any period a required Management Certificate is unrecorded in the county or unfiled with TREC, an owner is not liable for attorney's fees or interest incurred on delinquent amounts, and bona fide purchasers/lenders receive statutory protections."
              }
            ]
          }
        ]
      },
      {
        id: "enforcement-policies-and-notices",
        heading: "Written fine policies, certified mail notices & cure windows",
        blocks: [
          {
            type: "paragraph",
            text: "Even when a violation clearly breaks a recorded covenant, procedural errors under Chapter 209 frequently invalidate fines or delay collections. Boards and managers must align every violation workflow with § 209.0061 (enacted by HB 614, effective January 1, 2024), § 209.006, and § 209.0064."
          },
          {
            type: "table",
            caption: "Texas Property Code Chapter 209 compliance timelines for boards and CAMs",
            headers: ["Action or Request", "Statutory Citation", "Mandatory Deadline / Rule", "Key Board Guardrail"],
            rows: [
              [
                "Enforcement & Fine Policy Adoption",
                "Tex. Prop. Code § 209.0061 (HB 614)",
                "Written policy with covenant categories, fine schedule, and § 209.007 hearing rights; post on website or send annually",
                "Fines assessed outside an adopted and published policy risk unenforceability"
              ],
              [
                "Curable Violation Notice",
                "Tex. Prop. Code § 209.006(a)–(c), (i)",
                "Certified mail describing violation, reasonable period to cure (commonly 30 days), 30-day hearing request right, and SCRA notice",
                "Examples: parking, lawn maintenance, non-compliant construction, ongoing barking dog. No fine if cured in time (§ 209.006(e))"
              ],
              [
                "Uncurable Violation Notice",
                "Tex. Prop. Code § 209.006(g)–(h)",
                "Certified mail notice & § 209.007 hearing rights; no cure period required for completed one-time acts",
                "Examples: fireworks, health/safety threat, non-ongoing noise, landscape/property damage, prohibited garage sale"
              ],
              [
                "Repeat Violation Exception",
                "Tex. Prop. Code § 209.006(d)",
                "Applies if owner received § 209.006 notice and opportunity for rights on the same violation within preceding 6 months",
                "Document exact prior certified mail tracking and dates before bypassing initial notice"
              ],
              [
                "Third-Party Collection Agent Hand-off",
                "Tex. Prop. Code § 209.0064",
                "Certified mail notice detailing delinquency, payment plan options, and at least 45 days to cure before collection agent fees attach",
                "Bars contingency-fee structures that inflate owner penalties; wait the full 45-day cure period"
              ],
              [
                "Owner Books & Records Request",
                "Tex. Prop. Code § 209.005",
                "10 business days from certified-mail request to produce or set inspection; optional written notice extending up to 15 additional business days",
                "Requests must go to the address on the current Management Certificate"
              ]
            ]
          }
        ]
      },
      {
        id: "texas-chapter-202-overrides",
        heading: "Chapter 202 statutory overrides: flags and perimeter security fences",
        blocks: [
          {
            type: "paragraph",
            text: "Before citing an architectural restriction in an older Texas declaration, verify Chapter 202 overrides. Two recurring flashpoints for Texas architectural review committees are flag displays and security fencing:"
          },
          {
            type: "list",
            style: "bullet",
            items: [
              {
                title: "Flags (Tex. Prop. Code § 202.012)",
                text: "Associations cannot enforce covenants banning the U.S. flag, Texas state flag, or official flags of U.S. military branches. Boards may adopt reasonable rules governing flagpole height, location, illumination, and flag count or size so long as they do not operate as a prohibition."
              },
              {
                title: "Security Measures & Perimeter Fences (Tex. Prop. Code § 202.023)",
                text: "Single-family Chapter 209 POAs (excluding condominiums and Chapter 215 mixed-use associations) cannot prohibit owners from building or installing security measures—including security cameras, motion detectors, and perimeter fences. Under § 202.023(c), the HOA may regulate fence type, materials, and aesthetic guidelines, but cannot craft rules so restrictive that they effectively prohibit security fencing."
              }
            ]
          }
        ]
      },
      {
        id: "keeping-texas-dedicatory-instruments-searchable",
        heading: "Why your § 207.006 PDF portal needs clean OCR before audit season",
        blocks: [
          {
            type: "paragraph",
            text: "Uploading a stack of crooked 1990s deed restrictions onto an HOA website technically puts the files online—but leaves board directors and property managers blind when an owner challenges a fine policy or asks where the architectural guideline lives."
          },
          {
            type: "callout",
            tone: "green",
            label: "Check your Texas dedicatory instruments",
            text: "Before uploading or auditing your § 207.006 document library, run your Declarations and Amendments through HOA Bud's free CC&R Searchability & OCR Checker to spot unsearchable scanned pages—or test multi-document rule lookups with page highlights in the Magnolia Creek Demo.",
            cta: { href: "/tools/ccr-ocr-checker", label: "Run CC&R OCR Checker" },
            secondaryCta: { href: "/demo", label: "Try live demo" }
          }
        ]
      }
    ],
    sources: [
      {
        title: "Texas Property Code Chapter 209 — Texas Residential Property Owners Protection Act",
        citation: "Tex. Prop. Code §§ 209.001–209.017",
        url: "https://statutes.capitol.texas.gov/Docs/PR/htm/PR.209.htm",
        note: "Covers Management Certificates (§ 209.004), books and records (§ 209.005), enforcement notices (§ 209.006), fine policies (§ 209.0061), hearings (§ 209.007), and third-party collections (§ 209.0064)."
      },
      {
        title: "Texas Property Code Chapter 207 — Disclosure of Information by Property Owners' Associations",
        citation: "Tex. Prop. Code § 207.006",
        url: "https://statutes.capitol.texas.gov/Docs/PR/htm/PR.207.htm",
        note: "Mandates internet website publication of current dedicatory instruments for 60+ lot subdivisions or managed associations."
      },
      {
        title: "Texas Property Code Chapter 202 — Construction and Enforcement of Restrictive Covenants",
        citation: "Tex. Prop. Code §§ 202.012, 202.023",
        url: "https://statutes.capitol.texas.gov/Docs/PR/htm/PR.202.htm",
        note: "Protects protected flag displays and residential perimeter security measures including fences and cameras."
      },
      {
        title: "Texas Real Estate Commission (TREC) HOA Management Certificate Portal",
        citation: "hoa.texas.gov (Tex. Prop. Code § 209.004(b-1))",
        url: "https://www.hoa.texas.gov/",
        note: "Official state repository where Texas POAs electronically file recorded Management Certificates within 7 days of county filing."
      }
    ],
    faqs: [
      {
        q: "Does a self-managed Texas HOA with 45 lots have to maintain a website for dedicatory instruments?",
        a: "Under Texas Property Code § 207.006, the online dedicatory instrument requirement applies to subdivisions with at least 60 lots OR any association that contracts with a management company. However, even a smaller self-managed association must still record its Management Certificate with the county and file it electronically with TREC within 7 days under § 209.004."
      },
      {
        q: "What happens if a Texas HOA forgets to update its TREC management certificate within 7 days?",
        a: "Under § 209.004, an owner is not liable for attorney's fees or interest incurred during any period when the Management Certificate is not properly recorded in the county and filed with TREC—directly impairing assessment collection recovery."
      },
      {
        q: "Can a Texas HOA skip the § 209.006 cure period for unapproved exterior paint or unapproved construction?",
        a: "No. Texas Property Code § 209.006(i) explicitly lists 'failure to construct improvements or modifications in accordance with approved plans and specifications' as a curable violation, requiring certified mail notice and a reasonable cure window unless the 6-month repeat-notice exception in § 209.006(d) applies."
      },
      {
        q: "Can our architectural committee ban all front-yard perimeter fences under § 202.023?",
        a: "For single-family Chapter 209 POAs, § 202.023 prohibits covenants that stop owners from installing perimeter security fences, though § 202.023(c) allows reasonable aesthetic regulations on fence type and materials. Work with Texas HOA counsel before adopting or enforcing blanket front-yard security fence bans."
      }
    ],
    relatedSlugs: [
      "ccrs-vs-bylaws-vs-amendments-hoa-hierarchy",
      "why-ctrl-f-fails-on-scanned-hoa-ccrs",
      "how-hoa-boards-avoid-unauthorized-practice-of-law"
    ]
  },
  {
    slug: "florida-hb-1203-hb-1021-hoa-condo-records-checklist",
    title: "Florida HB 1203 & HB 1021: Official Records & Covenant Compliance Checklist",
    description:
      "A side-by-side compliance checklist for Florida HOA (Chapter 720) and Condominium (Chapter 718) boards covering website portal deadlines, the 30-day upload clock, pickup trucks, flags, and hurricane protection.",
    category: "State Law",
    topicBadge: "Florida · HB 1203 & 1021",
    accentColor: "blue",
    readingTimeMinutes: 9,
    publishedAt: "2026-12-18",
    updatedAt: "2026-12-18",
    audience: "Florida HOA & Condo Boards and Licensed CAMs",
    disclaimer: BLOG_LEGAL_DISCLAIMER,
    quickAnswer:
      "Florida HB 1203 required HOAs with 100 or more parcels to post official records online by January 1, 2025, while HB 1021 and HB 913 require condominiums with 25 or more units to launch password-protected portals by January 1, 2026, uploading new records within 30 days.",
    keyCitations: [
      "Fla. Stat. § 720.303(4) (HB 1203)",
      "Fla. Stat. § 718.111(12)(g) (HB 1021 & HB 913)",
      "Fla. Stat. § 720.3035(4), (6)",
      "Fla. Stat. § 720.304 & § 720.3045",
      "Fla. Stat. § 720.3075(3)"
    ],
    sections: [
      {
        id: "hoa-vs-condo-digital-portals",
        heading: "HB 1203 vs. HB 1021: HOA and Condo digital records comparison",
        blocks: [
          {
            type: "paragraph",
            text: "Florida management companies often juggle both single-family homeowners' associations (Chapter 720) and condominium associations (Chapter 718) in the same portfolio. While HB 1203 (2024) brought digital records rules to larger HOAs first, HB 1021 (2024) and follow-up HB 913 (2025) drastically expanded condominium website mandates down to smaller 25-unit buildings starting January 1, 2026."
          },
          {
            type: "table",
            caption: "Side-by-side comparison of Florida HOA and Condominium website mandates",
            headers: ["Requirement", "Florida HOAs (Ch. 720 / HB 1203)", "Florida Condos (Ch. 718 / HB 1021 & HB 913)"],
            rows: [
              [
                "Statutory Section",
                "Fla. Stat. § 720.303(4)(b)",
                "Fla. Stat. § 718.111(12)(g)"
              ],
              [
                "Community Size Threshold",
                "100 or more parcels",
                "25 or more units (excluding timeshare units; lowered from 150 units)"
              ],
              [
                "Portal Go-Live Deadline",
                "January 1, 2025",
                "January 1, 2026"
              ],
              [
                "Ongoing Posting Deadline",
                "Keep current records & 7-year official records maintained and posted; meeting notices conspicuously linked",
                "Post new or created official records within 30 days (unless a shorter statutory notice rule applies)"
              ],
              [
                "Access & Redaction Control",
                "Password-protected subpage/app for parcel owners & employees; confidential/exempt owner data must be redacted",
                "Password-protected portal/app accessible to unit owners via login; protected/confidential items excluded or redacted"
              ]
            ]
          }
        ]
      },
      {
        id: "official-records-posting-checklist",
        heading: "Mandatory official records checklist for your portal",
        blocks: [
          {
            type: "paragraph",
            text: "Under § 720.303(4)(b) (and corresponding § 718.111(12)(g) categories as expanded by HB 1021 and HB 913), verify every category below is uploaded, current, and properly redacted before owners inspect your portal:"
          },
          {
            type: "list",
            style: "checklist",
            items: [
              {
                title: "Governing Documents & Every Amendment",
                text: "Articles of Incorporation, recorded Bylaws, Declaration of Covenants or Condominium, each recorded amendment, and current Rules & Regulations."
              },
              {
                title: "Contracts & Closed Bids",
                text: "List of current executory contracts (management agreements, leases, vendor contracts) and a list of bids received within the past year once bidding closes."
              },
              {
                title: "Budgets & Financial Reports",
                text: "Current and proposed annual budgets, statutory financial reports, monthly income/expense statements considered at meetings, plus condo ledgers and bank statements added under HB 913."
              },
              {
                title: "Insurance & Director Certifications",
                text: "Current association insurance policies and director education certifications required under § 720.3033(1)(a) or Chapter 718 equivalents."
              },
              {
                title: "Conflicts of Interest",
                text: "All contracts, notices, minutes, and disclosure documents covering related-party or director conflict transactions."
              },
              {
                title: "Meeting Notices, Agendas & Voting Packets",
                text: "Membership and board meeting notices, agendas, and all enclosures to be considered or voted on—linked conspicuously on the homepage or a visible Notices subpage (and condo video-conference recordings where required)."
              }
            ]
          }
        ]
      },
      {
        id: "hb-1203-substantive-overrides",
        heading: "Four HB 1203 substantive covenant overrides boards must respect",
        blocks: [
          {
            type: "paragraph",
            text: "HB 1203 did not stop at digital transparency—it overrode decades of legacy HOA covenant language across Florida. Boards and CAMs must stop enforcing old declaration clauses that conflict with these Chapter 720 provisions:"
          },
          {
            type: "table",
            caption: "Florida Chapter 720 homeowner protections overriding legacy HOA restrictions",
            headers: ["Topic", "Statute", "What Your CC&Rs Can No Longer Ban", "What Boards May Still Enforce"],
            rows: [
              [
                "Personal Vehicles & Pickup Trucks",
                "Fla. Stat. § 720.3075(3)(d)",
                "Personal vehicles—including pickup trucks—or non-commercial work vehicles (not a commercial motor vehicle under § 320.01(25)) parked in driveways or lawful spaces, regardless of insignia",
                "True commercial motor vehicles under § 320.01(25) or unauthorized blocking of common streets/fire lanes"
              ],
              [
                "Hurricane Protection",
                "Fla. Stat. § 720.3035(6)",
                "Code-compliant roof systems, impact glass, shutters, reinforced garage doors, fixed generators, fuel tanks, and erosion controls that conform to board-adopted written specifications",
                "Must adopt written specs; may regulate reasonable color/style alignment without preventing installation or code compliance"
              ],
              [
                "Flags & Flagpoles",
                "Fla. Stat. § 720.304",
                "Up to 2 portable, removable flags (up to 4.5 x 6 ft: U.S., Florida, U.S. military branches, POW-MIA, first responder) and a freestanding flagpole up to 20 ft",
                "Sightline obstructions and easement encroachments for freestanding poles"
              ],
              [
                "Screened Rear-Yard Items",
                "Fla. Stat. § 720.3045",
                "Items like artificial turf, boats, flags, RVs, vegetable gardens, and clotheslines when not visible from frontage, adjacent parcels, common areas, or golf courses",
                "Visibility restrictions from protected sightlines and local ordinances"
              ]
            ]
          },
          {
            type: "callout",
            tone: "yellow",
            label: "Written specificity required for every ARC denial",
            text: "Under Fla. Stat. § 720.3035(4)(a), if an HOA or architectural review committee denies an owner's improvement request, it must issue written notice stating with specificity the exact rule or covenant relied upon. Under § 720.3035(4)(b), willful infringement exposes the association to damages and attorney fees."
          }
        ]
      },
      {
        id: "florida-ocr-and-verification-workflow",
        heading: "Stop uploading unreadable scans to your Florida portal",
        blocks: [
          {
            type: "paragraph",
            text: "Posting a 1996 scanned declaration where Ctrl+F fails slows down your compliance team every time a unit owner requests records or submits a hurricane-shutter ARC application. Worse, missing a recorded amendment during an ARC denial letter violates the specificity standard in § 720.3035(4)(a)."
          },
          {
            type: "paragraph",
            text: "Audit your community PDFs locally in seconds with HOA Bud's free CC&R OCR Checker to spot image-only pages before uploading to your portal, or explore how Bud cites exact document pages with highlights in our interactive demo."
          },
          {
            type: "callout",
            tone: "blue",
            label: "Prepare your Florida portal documents faster",
            text: "Inspect every scanned declaration and amendment locally before uploading, then see how page-pinned citations speed up ARC reviews and official records lookups.",
            cta: { href: "/tools/ccr-ocr-checker", label: "Check PDF searchability" },
            secondaryCta: { href: "/demo", label: "Try live demo" }
          }
        ]
      }
    ],
    sources: [
      {
        title: "Florida Statutes § 720.303 — Association Powers, Meetings, and Official Records",
        citation: "Fla. Stat. § 720.303",
        url: "https://www.flsenate.gov/Laws/Statutes/2026/720.303",
        note: "Establishes the 7-year official records retention rule and mandatory website/app portal for 100+ parcel HOAs (HB 1203)."
      },
      {
        title: "Florida Statutes § 718.111 — Condominium Association Official Records & Web Portal",
        citation: "Fla. Stat. § 718.111",
        url: "https://www.flsenate.gov/Laws/Statutes/718.111",
        note: "Sets the 25-unit threshold (Jan 1, 2026) and 30-day digital upload rule under § 718.111(12)(g) (HB 1021 & HB 913)."
      },
      {
        title: "Florida Statutes § 720.3035 — Architectural Control Covenants & Hurricane Protection",
        citation: "Fla. Stat. § 720.3035",
        url: "https://www.flsenate.gov/Laws/Statutes/720.3035",
        note: "Requires written specificity for ARC denials and mandatory hurricane protection specifications."
      },
      {
        title: "Florida Statutes § 720.304 — Display of Flags & Flagpoles",
        citation: "Fla. Stat. § 720.304",
        url: "https://www.flsenate.gov/Laws/Statutes/720.304",
        note: "Protects portable removable flags and 20-foot freestanding flagpoles."
      },
      {
        title: "Florida Statutes § 720.3045 — Installation, Display, and Storage of Items",
        citation: "Fla. Stat. § 720.3045",
        url: "https://www.flsenate.gov/Laws/Statutes/720.3045",
        note: "Protects non-visible rear-yard items regardless of restrictive covenants."
      },
      {
        title: "Florida Statutes § 720.3075 — Prohibited Clauses in HOA Documents",
        citation: "Fla. Stat. § 720.3075",
        url: "https://www.flsenate.gov/Laws/Statutes/720.3075",
        note: "Prohibits bans on personal vehicles including pickup trucks, qualifying work vehicles, and non-preferred contractor entry."
      }
    ],
    faqs: [
      {
        q: "Does a 30-unit Florida condominium have to maintain a password-protected records portal?",
        a: "Yes. Under Fla. Stat. § 718.111(12)(g) as amended by HB 1021 and HB 913, condominium associations with 25 or more units (excluding timeshare units) were required to launch an owner-accessible website or mobile app by January 1, 2026, and post new official records within 30 days."
      },
      {
        q: "Can a Florida HOA still fine a homeowner for parking a pickup truck in their driveway if the 1998 CC&Rs ban trucks?",
        a: "No, unless the truck meets the statutory definition of a commercial motor vehicle under § 320.01(25), F.S. Under § 720.3075(3)(d), HOA governing documents cannot bar owners, tenants, guests, or invitees from parking personal vehicles—explicitly including pickup trucks—or non-commercial work vehicles in driveways or authorized parking spaces."
      },
      {
        q: "What should a CAM redact before uploading official records to the HOA or condo portal?",
        a: "Associations must redact or withhold statutorily exempt and confidential information—such as personal owner email addresses/phone numbers where exempt, Social Security numbers, medical/personnel records, attorney-client privileged materials, and electronic security data—before publishing documents to the owner portal."
      },
      {
        q: "Can an architectural review committee issue a one-line 'Denied — does not match community aesthetics' email in Florida?",
        a: "No. Under Fla. Stat. § 720.3035(4)(a), written denial notice must state with specificity the exact rule or covenant relied upon. Attaching or quoting the exact page and subsection helps boards avoid statutory damages claims under § 720.3035(4)(b)."
      }
    ],
    relatedSlugs: [
      "how-hoa-boards-avoid-unauthorized-practice-of-law",
      "why-ctrl-f-fails-on-scanned-hoa-ccrs",
      "ccrs-vs-bylaws-vs-amendments-hoa-hierarchy"
    ]
  },
  {
    slug: "california-davis-stirling-hoa-document-requests-guide",
    title: "California Davis-Stirling Document Requests: Civil Code §§ 4525 & 5200 Guide",
    description:
      "Statutory checklists, 10-day and 30-day deadlines, standardized § 4528 billing rules, and redaction fee limits for California HOA boards and CAMs managing resale disclosures and member record requests.",
    category: "State Law",
    topicBadge: "California · Davis-Stirling",
    accentColor: "yellow",
    readingTimeMinutes: 8,
    publishedAt: "2026-12-18",
    updatedAt: "2026-12-18",
    audience: "California HOA Boards & Community Association Managers",
    disclaimer: BLOG_LEGAL_DISCLAIMER,
    quickAnswer:
      "California's Davis-Stirling Act separates member record inspection rights under Civil Code §§ 5200 and 5210 from buyer resale disclosures under §§ 4525 through 4530. Associations must deliver resale packets within 10 calendar days, current fiscal year records within 10 business days, and prior two years' records within 30 calendar days.",
    keyCitations: [
      "Cal. Civ. Code § 4525",
      "Cal. Civ. Code § 4528 & § 4530",
      "Cal. Civ. Code § 5200",
      "Cal. Civ. Code § 5210"
    ],
    sections: [
      {
        id: "two-statutory-tracks",
        heading: "Two distinct request tracks: Escrow disclosures vs. member inspections",
        blocks: [
          {
            type: "paragraph",
            text: "Under California's Davis-Stirling Common Interest Development Act (Civil Code § 4000 et seq.), management companies routinely mix up two completely separate statutory duties: assembling a seller's prospective-buyer disclosure package under Civil Code §§ 4525–4530, and answering a current member's inspection or copying request under Civil Code §§ 5200–5210."
          },
          {
            type: "paragraph",
            text: "Because each track has different deadlines, different document scopes, and strict billing limits, treating a § 5200 member request like an escrow fee packet—or missing a § 4530 10-day resale window—creates immediate exposure for the association."
          }
        ]
      },
      {
        id: "davis-stirling-deadlines-table",
        heading: "California Davis-Stirling production deadlines & retention windows",
        blocks: [
          {
            type: "table",
            caption: "Statutory timelines and fee limits for California HOA records",
            headers: ["Request Type", "Civil Code Section", "Statutory Deadline", "Retention & Fee Limits"],
            rows: [
              [
                "Prospective Buyer Resale Disclosure Packet",
                "Civ. Code §§ 4525, 4528, 4530",
                "10 calendar days from mailing or delivery of written request",
                "Actual/reasonable costs itemized upfront on § 4528 form; no extra surcharge for electronic delivery"
              ],
              [
                "Current Fiscal Year Association Records",
                "Civ. Code §§ 5200, 5210",
                "10 business days after receipt of written request",
                "Direct, actual copying/mailing costs agreed to in advance"
              ],
              [
                "Prior 2 Fiscal Years Association Records",
                "Civ. Code §§ 5200, 5210",
                "30 calendar days after receipt of written request",
                "Standard retention window covers current fiscal year plus previous 2 fiscal years"
              ],
              [
                "Board & Member Open Meeting Minutes",
                "Civ. Code § 5210",
                "Current year: 10 business days; prior years: 30 calendar days (open board minutes available within 30 days after meeting)",
                "Permanently inspectable (decision-making committee minutes available within 15 days after approval)"
              ],
              [
                "Enhanced Association Records (Invoices, Checks, Receipts)",
                "Civ. Code §§ 5200(b), 5210",
                "10 business days (current year) / 30 calendar days (prior 2 years)",
                "Actual copying cost plus redaction labor up to $10/hour, capped at $200 per request"
              ],
              [
                "Membership List (Non-Opt-Out)",
                "Civ. Code § 5200 & Corp. Code § 8330",
                "5 business days from proper written demand",
                "Must exclude members who exercised statutory opt-out rights"
              ]
            ]
          }
        ]
      },
      {
        id: "section-4525-resale-checklist",
        heading: "Civil Code § 4525 resale disclosure checklist (and § 4528 billing)",
        blocks: [
          {
            type: "paragraph",
            text: "When an owner sells a separate interest, § 4525 requires delivering a complete statutory package to the buyer as soon as practicable before title transfer or execution of a sales contract. Upon written request, § 4530(a)(1) gives the HOA 10 calendar days to furnish these items:"
          },
          {
            type: "list",
            style: "checklist",
            items: [
              {
                title: "All Governing Documents",
                text: "Articles of Incorporation (or unincorporated written statement), CC&Rs, Bylaws, and current Operating Rules."
              },
              {
                title: "Occupancy, Age & Rental Statements",
                text: "Written summaries of any age/residency restrictions and any governing-document prohibitions on renting or leasing separate interests."
              },
              {
                title: "Article 7 Annual Financial & Policy Disclosures",
                text: "Most recent budget report, reserve funding disclosure, and annual policy statement distributed under § 5300 et seq."
              },
              {
                title: "Statement of Assessments, Fines & Pending Changes",
                text: "Written statement of current regular/special assessments, unpaid assessments or fines, late charges, collection costs, and any board-approved increases not yet due."
              },
              {
                title: "Unresolved Violation Notices (§ 5855)",
                text: "Copies or summaries of any unresolved disciplinary/violation notices sent to the seller's parcel."
              },
              {
                title: "Construction Defect Lists & Settlements (§§ 6000 & 6100)",
                text: "Initial defect lists (with statutory accuracy disclaimer) and latest defect settlement disclosures."
              },
              {
                title: "Past 12 Months Approved Board Minutes & § 5551 Balcony Report",
                text: "Approved open board minutes from the prior 12 months (upon buyer request) and the most recent Exterior Elevated Element inspection report under § 5551 for attached 3+ unit condo buildings."
              }
            ]
          },
          {
            type: "callout",
            tone: "blue",
            label: "Mandatory § 4528 Billing Form",
            text: "Before processing a § 4525 package, Civil Code §§ 4528 and 4530 require providing an itemized written or electronic fee estimate using the statutory form titled 'Charges for Documents Provided as Required by Section 4525' (at least 10-point type). Associations may charge only actual procurement, preparation, reproduction, and delivery costs and cannot tack on extra surcharges for electronic delivery."
          }
        ]
      },
      {
        id: "speeding-up-california-compliance",
        heading: "How California CAMs hit 10-day windows without burning staff hours",
        blocks: [
          {
            type: "paragraph",
            text: "Half the scramble in a California 10-day disclosure or § 5200 inspection request happens when staff have to manually read through poorly scanned governing documents, missing board minutes, or unorganized amendment folders to verify rental prohibitions or fine policies."
          },
          {
            type: "paragraph",
            text: "Audit your association's scanned governing documents privately in seconds with HOA Bud's CC&R OCR Checker, and see how clean page-cited answers cut manager lookup time inside the Magnolia Creek Live Demo."
          },
          {
            type: "callout",
            tone: "green",
            label: "Make every California governing doc searchable",
            text: "Catch image-only pages inside recorded amendments before a 10-calendar-day § 4530 resale deadline or 10-business-day § 5210 inspection request lands on your desk.",
            cta: { href: "/tools/ccr-ocr-checker", label: "Audit a PDF free" },
            secondaryCta: { href: "/demo", label: "Open live demo" }
          }
        ]
      }
    ],
    sources: [
      {
        title: "California Civil Code § 4525 — Resale Documents Provided to Prospective Purchaser",
        citation: "Cal. Civ. Code § 4525",
        url: "https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=CIV&sectionNum=4525.",
        note: "Lists the mandatory governing, financial, assessment, violation, rental, and elevated-element inspection disclosures."
      },
      {
        title: "California Civil Code § 4528 — Statutory Billing Form for Resale Disclosures",
        citation: "Cal. Civ. Code § 4528",
        url: "https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=CIV&sectionNum=4528.",
        note: "Prescribes the mandatory itemized billing form and 10-point type requirement."
      },
      {
        title: "California Civil Code § 4530 — 10-Day Association Delivery Duty & Fee Limits",
        citation: "Cal. Civ. Code § 4530",
        url: "https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=CIV&sectionNum=4530.",
        note: "Establishes the 10-calendar-day delivery clock and prohibits extra electronic delivery surcharges."
      },
      {
        title: "California Civil Code § 5200 — Definition of Association & Enhanced Records",
        citation: "Cal. Civ. Code § 5200",
        url: "https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=CIV&sectionNum=5200.",
        note: "Defines inspectable association records versus enhanced financial records."
      },
      {
        title: "California Civil Code § 5210 — Record Inspection Timeframes & Retention",
        citation: "Cal. Civ. Code § 5210",
        url: "https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=CIV&sectionNum=5210.",
        note: "Sets the 10-business-day, 30-calendar-day, and permanent minute inspection rules."
      }
    ],
    faqs: [
      {
        q: "What is the difference between the 10-calendar-day § 4530 deadline and the 10-business-day § 5210 deadline?",
        a: "Civil Code § 4530 governs resale disclosure requests for prospective buyers and gives the association 10 calendar days from delivery of the request. Civil Code § 5210 governs member record inspection requests and gives 10 business days for current fiscal year records (and 30 calendar days for the prior two fiscal years)."
      },
      {
        q: "Can a California HOA management company charge an extra fee to email a § 4525 disclosure PDF?",
        a: "No. Under Civil Code § 4530, fees must reflect actual reasonable costs itemized on the § 4528 form, and the statute expressly prohibits charging an additional fee for electronic delivery."
      },
      {
        q: "How much can a California HOA charge to redact invoices and canceled checks under § 5200?",
        a: "In addition to direct, actual copying and mailing costs agreed to in advance, associations producing enhanced association records (such as invoices, receipts, and canceled checks) may charge up to $10 per hour—capped at $200 per written request—for time spent redacting confidential or privileged information."
      },
      {
        q: "Do member and board meeting minutes expire after two fiscal years under § 5210?",
        a: "No. While most financial and operational association records only need to be produced for the current fiscal year and the prior two fiscal years, approved minutes of member meetings, open board meetings, and decision-making committee meetings (from January 1, 2007 onward) remain permanently inspectable."
      }
    ],
    relatedSlugs: [
      "why-ctrl-f-fails-on-scanned-hoa-ccrs",
      "florida-hb-1203-hb-1021-hoa-condo-records-checklist",
      "how-hoa-boards-avoid-unauthorized-practice-of-law"
    ]
  },
  {
    slug: "how-hoa-boards-avoid-unauthorized-practice-of-law",
    title: "How HOA Boards & Managers Avoid the Unauthorized Practice of Law (UPL)",
    description:
      "Where routine community association administration stops and the unauthorized practice of law begins—grounded in Florida Supreme Court Advisory Opinion SC13-889 and state bar statutes.",
    category: "Board Risk",
    topicBadge: "Risk & UPL",
    accentColor: "green",
    readingTimeMinutes: 8,
    publishedAt: "2026-12-18",
    updatedAt: "2026-12-18",
    audience: "HOA Boards, CAMs & Portfolio Management Firms",
    disclaimer: BLOG_LEGAL_DISCLAIMER,
    quickAnswer:
      "Community association managers and volunteer HOA directors cross into the unauthorized practice of law when they draft recorded governing document amendments, prepare contracts or liens, or apply statutes to advise on specific legal disputes. Quoting exact governing document text and routing legal interpretation to association counsel keeps operations safely administrative.",
    keyCitations: [
      "The Florida Bar re: Advisory Opinion—Activities of CAMs, 177 So. 3d 941 (Fla. 2015) (SC13-889)",
      "Cal. Bus. & Prof. Code § 6125",
      "Tex. Gov't Code Ch. 81 (§ 81.101)"
    ],
    sections: [
      {
        id: "why-upl-hits-boards-and-cams",
        heading: "Why UPL is a silent liability trap for boards and managers",
        blocks: [
          {
            type: "paragraph",
            text: "Every busy community manager has heard the board ask: 'Can't you just tweak the parking amendment language before the annual meeting so we don't pay legal fees?' or 'Tell the owner our state statute lets us fine them anyway.' Even when a manager or volunteer director tries to be helpful, stepping into legal drafting or statutory interpretation exposes the individual to Unauthorized Practice of Law (UPL) enforcement, threatens professional CAM licenses, and risks voiding E&O or D&O insurance coverage."
          },
          {
            type: "paragraph",
            text: "Under the landmark test applied in The Florida Bar re: Advisory Opinion—Activities of Community Association Managers, 177 So. 3d 941 (Fla. 2015) (Case No. SC13-889, decided May 14, 2015), an activity crosses into the practice of law when it affects important legal rights and requires legal skill, statutory or case-law analysis, or legal judgment beyond that of an ordinary citizen."
          }
        ]
      },
      {
        id: "sc13-889-boundary-table",
        heading: "Florida Supreme Court SC13-889: Permitted vs. context-dependent vs. UPL",
        blocks: [
          {
            type: "paragraph",
            text: "Even outside Florida, SC13-889 remains the clearest national judicial roadmap dividing routine administrative management from restricted legal practice:"
          },
          {
            type: "table",
            caption: "Summary of CAM activities reviewed by the Florida Supreme Court in SC13-889",
            headers: ["Permitted (Ministerial / Not UPL)", "Context-Dependent (Fact Specific)", "Prohibited UPL (Licensed Attorney Only)"],
            rows: [
              [
                "Preparing certificates of assessments due and estoppel certificates (even on delinquent, disputed, or foreclosed accounts)",
                "Modifying state-promulgated limited proxy forms depending on whether edits require legal discretion",
                "Drafting governing document amendments (declarations, bylaws, articles of incorporation) for recording and member vote"
              ],
              [
                "Drafting routine first and second election notices, ballots, meeting notices, agendas, and affidavits of mailing",
                "Determining statutory notice periods or calculating quorum/vote thresholds when governing documents or statutes require legal analysis",
                "Drafting, reviewing, or negotiating construction, management, or vendor contracts and preparing construction or assessment liens"
              ],
              [
                "Completing basic Secretary of State corporate filings (annual reports, registered agent changes) and statutory pre-arbitration demand letters",
                "Preparing owner/purchaser approval forms or reviewing title records to identify owners for pre-lien letters",
                "Completing legal-discretion disclosure forms (e.g., BPR Form 33-032) or advising the board on how statutes/case law apply to a dispute"
              ]
            ]
          }
        ]
      },
      {
        id: "state-bar-rules-across-jurisdictions",
        heading: "How state UPL statutes apply across California, Texas, and licensed states",
        blocks: [
          {
            type: "list",
            style: "bullet",
            items: [
              {
                title: "California (Cal. Bus. & Prof. Code § 6125)",
                text: "Bars anyone other than an active State Bar licensee from practicing law—which encompasses giving legal opinions on ambiguous CC&R clauses, drafting customized settlement agreements, or tailoring legal enforcement demands."
              },
              {
                title: "Texas (Tex. Gov't Code Ch. 81, § 81.101)",
                text: "Defines the practice of law to include out-of-court services requiring legal skill or preparing instruments whose legal effect must be determined. Non-lawyer CAMs cannot draft restrictive covenant amendments or render legal interpretations of Chapter 209 remedies."
              },
              {
                title: "Licensed CAM Jurisdictions (e.g., Florida & Nevada NAC Ch. 116A)",
                text: "Regulatory boards layer professional standards of practice onto general UPL statutes, meaning stepping into legal advice risks both state bar UPL proceedings and CAM license discipline."
              }
            ]
          }
        ]
      },
      {
        id: "safe-communication-guardrails",
        heading: "Quoting vs. interpreting: safe communication guardrails for teams",
        blocks: [
          {
            type: "paragraph",
            text: "Managers and boards do not have to call an attorney just to look up what page a pet weight limit or quiet-hour rule sits on. The safe dividing line is simple: factual lookup and verbatim quotation of your community's documents is administrative; deciding legal validity, statutory preemption, or litigation strategy belongs to counsel."
          },
          {
            type: "quote",
            citation: "Safe Administrative Lookup vs. Unsafe Legal Advice",
            text: "Safe: 'Section 6.1 of the Rules & Regulations (page 9) states: \"No more than three (3) household pets may be kept on any Lot.\" Because your request raises a Fair Housing Act disability accommodation question, the board has forwarded it to association legal counsel for review.'\n\nUnsafe: 'Our rules limit you to 3 pets and under federal law your request doesn't qualify, so the board is denying it.'"
          },
          {
            type: "callout",
            tone: "yellow",
            label: "How HOA Bud stays strictly on the safe side",
            text: "HOA Bud never plays lawyer and never guesses. It retrieves what your community's uploaded documents actually say, links directly to the highlighted PDF page, and reminds boards that legal interpretation belongs with the association's attorney.",
            cta: { href: "/demo", label: "Try live demo" },
            secondaryCta: { href: "/tools/ccr-ocr-checker", label: "Run CC&R OCR Checker" }
          }
        ]
      }
    ],
    sources: [
      {
        title: "The Florida Bar re: Advisory Opinion—Activities of Community Association Managers (SC13-889)",
        citation: "177 So. 3d 941 (Fla. 2015)",
        url: "https://www.floridasupremecourt.org/content/download/332152/file/sc13-889.pdf",
        note: "Official Florida Supreme Court opinion detailing permitted ministerial tasks versus prohibited UPL for non-lawyer CAMs."
      },
      {
        title: "Justia Case Summary: The Florida Bar re: Advisory Opinion—Activities of CAMs",
        citation: "Case No. SC13-889 (May 14, 2015)",
        url: "https://law.justia.com/cases/florida/supreme-court/2015/sc13-889.html",
        note: "Full HTML case text and procedural posture of SC13-889."
      },
      {
        title: "California Business & Professions Code § 6125 — Unlawful Practice of Law",
        citation: "Cal. Bus. & Prof. Code § 6125",
        url: "https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=BPC&sectionNum=6125.",
        note: "Prohibits practicing law in California without active State Bar licensure."
      },
      {
        title: "Texas Government Code Chapter 81 — State Bar & Practice of Law",
        citation: "Tex. Gov't Code Ch. 81 (§ 81.101)",
        url: "https://statutes.capitol.texas.gov/Docs/GV/htm/GV.81.htm",
        note: "Defines out-of-court legal advice and instrument preparation restricted to licensed attorneys."
      }
    ],
    faqs: [
      {
        q: "Can a community association manager quote CC&R sections in a homeowner email without committing UPL?",
        a: "Yes. Locating and quoting exact wording from recorded CC&Rs, bylaws, or adopted rules is an administrative retrieval task. UPL risk begins when a non-lawyer interprets ambiguous legal meaning, applies state statutes to resolve a dispute, or advises a party on their legal rights or remedies."
      },
      {
        q: "Can a volunteer board member draft a governing document amendment if the board approves it?",
        a: "While board members oversee policy, drafting recorded covenant or bylaw amendments affects real property and corporate voting rights. Under SC13-889 and state bar rules, non-lawyer CAMs are barred from drafting recorded amendments, and associations routinely require licensed HOA counsel to draft any instrument meant for member vote and county recording."
      },
      {
        q: "Why does SC13-889 allow CAMs to prepare assessment certificates but forbid preparing claims of lien?",
        a: "The Florida Supreme Court drew the line between arithmetic/administrative reporting (tallying assessments due from ledger balances) and creating legal instruments that encumber real property title and require statutory legal analysis (claims of lien and satisfactions of lien)."
      },
      {
        q: "How does an AI document tool avoid creating UPL problems for an HOA board?",
        a: "General chatbots that invent legal advice or speculate about state statutes increase risk. A strictly grounded document assistant like HOA Bud only retrieves passages present in your community's uploaded PDFs, cites the exact page for human verification, and explicitly hands legal interpretation back to your association attorney."
      }
    ],
    relatedSlugs: [
      "ccrs-vs-bylaws-vs-amendments-hoa-hierarchy",
      "florida-hb-1203-hb-1021-hoa-condo-records-checklist",
      "texas-hoa-governing-documents-chapter-209-guide"
    ]
  }
];

const POSTS_BY_SLUG = new Map<string, BlogPost>(BLOG_POSTS.map((post) => [post.slug, post]));

export function getBlogPost(slug: string): BlogPost | undefined {
  return POSTS_BY_SLUG.get(slug);
}

export function getRelatedBlogPosts(slug: string, limit = 3): BlogPost[] {
  const current = getBlogPost(slug);
  if (!current) return BLOG_POSTS.slice(0, limit);

  const explicit = current.relatedSlugs
    .map((relatedSlug) => getBlogPost(relatedSlug))
    .filter((post): post is BlogPost => Boolean(post && post.slug !== slug));

  if (explicit.length >= limit) {
    return explicit.slice(0, limit);
  }

  const seen = new Set<string>([slug, ...explicit.map((post) => post.slug)]);
  const fallback = BLOG_POSTS.filter((post) => !seen.has(post.slug));
  return [...explicit, ...fallback].slice(0, limit);
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}
