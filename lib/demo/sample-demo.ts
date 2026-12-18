export type DemoDocumentSlug = "ccrs" | "amendment" | "pool-rules";

export type DemoDocumentMeta = {
  slug: DemoDocumentSlug;
  documentId: string;
  title: string;
  shortTitle: string;
  fileName: string;
  docType: string;
  effectiveDate: string;
  pageCount: number;
  pdfUrl: string;
  accentBg: string;
};

export type DemoCitation = {
  id: string;
  label: "S1" | "S2" | "S3";
  number: number;
  slug: DemoDocumentSlug;
  documentId: string;
  fileName: string;
  docTitle: string;
  page: number;
  section: string;
  /** Exact verbatim substring present on `page` of the PDF so PdfViewer highlights it. */
  quote: string;
  pdfUrl: string;
};

export type DemoAnswer = {
  id: string;
  found: boolean;
  headline: string;
  /** Markdown-lite paragraphs & `> "..."` blockquotes with inline `[S1]`, `[S2]` markers. */
  bodyMarkdown: string;
  citations: DemoCitation[];
};

export type DemoQaEntry = {
  id: string;
  topic: string;
  suggestedQuestion?: string;
  chipLabel?: string;
  /** Weighted keyword / phrase rules for deterministic zero-API-cost matching. */
  phrases: { text: string; weight: number }[];
  keywords: { word: string; weight: number }[];
  answer: DemoAnswer;
};

export const DEMO_DOCUMENTS: Record<DemoDocumentSlug, DemoDocumentMeta> = {
  ccrs: {
    slug: "ccrs",
    documentId: "demo-ccrs",
    title: "Magnolia Creek CC&Rs (1998)",
    shortTitle: "CC&Rs (1998)",
    fileName: "Magnolia-Creek-CCRs-1998.pdf",
    docType: "Declaration / CC&Rs",
    effectiveDate: "1998-05-14",
    pageCount: 2,
    pdfUrl: "/api/demo/pdf/ccrs",
    accentBg: "bg-[var(--bb-blue)]"
  },
  amendment: {
    slug: "amendment",
    documentId: "demo-amendment",
    title: "2024 First Amendment",
    shortTitle: "2024 Amendment",
    fileName: "Magnolia-Creek-Rules-Amendment-2024.pdf",
    docType: "Amendment",
    effectiveDate: "2024-03-01",
    pageCount: 1,
    pdfUrl: "/api/demo/pdf/amendment",
    accentBg: "bg-[var(--bb-yellow)]"
  },
  "pool-rules": {
    slug: "pool-rules",
    documentId: "demo-pool-rules",
    title: "Pool & Amenity Rules",
    shortTitle: "Pool & Amenity Rules",
    fileName: "Magnolia-Creek-Pool-and-Amenity-Rules.pdf",
    docType: "Rules & Regulations",
    effectiveDate: "2024-05-01",
    pageCount: 1,
    pdfUrl: "/api/demo/pdf/pool-rules",
    accentBg: "bg-[var(--bb-green)]"
  }
};

export const DEMO_DOCUMENT_LIST: DemoDocumentMeta[] = [
  DEMO_DOCUMENTS.ccrs,
  DEMO_DOCUMENTS.amendment,
  DEMO_DOCUMENTS["pool-rules"]
];

function makeCitation({
  id,
  label,
  number,
  slug,
  page,
  section,
  quote
}: {
  id: string;
  label: "S1" | "S2" | "S3";
  number: number;
  slug: DemoDocumentSlug;
  page: number;
  section: string;
  quote: string;
}): DemoCitation {
  const doc = DEMO_DOCUMENTS[slug];
  return {
    id,
    label,
    number,
    slug,
    documentId: doc.documentId,
    fileName: doc.fileName,
    docTitle: doc.title,
    page,
    section,
    quote,
    pdfUrl: doc.pdfUrl
  };
}

export const DEMO_QA_ENTRIES: DemoQaEntry[] = [
  {
    id: "fences",
    topic: "Fences",
    suggestedQuestion: "How tall can my fence be?",
    chipLabel: "Fence height",
    phrases: [
      { text: "perimeter fence", weight: 7 },
      { text: "perimeter lot", weight: 7 },
      { text: "fence height", weight: 7 },
      { text: "how tall", weight: 4 },
      { text: "front yard", weight: 4 },
      { text: "red cedar", weight: 5 },
      { text: "build a fence", weight: 6 },
      { text: "replace my fence", weight: 6 }
    ],
    keywords: [
      { word: "fence", weight: 6 },
      { word: "fences", weight: 6 },
      { word: "fencing", weight: 6 },
      { word: "perimeter", weight: 5 },
      { word: "cedar", weight: 4 },
      { word: "height", weight: 3 },
      { word: "setback", weight: 4 },
      { word: "feet", weight: 2 },
      { word: "wood", weight: 2 }
    ],
    answer: {
      id: "answer-fences",
      found: true,
      headline: "6 feet on interior lots — 8 feet on perimeter lots.",
      bodyMarkdown: [
        "It depends on where the lot sits. Under the **2024 First Amendment** (effective March 1, 2024), fences on **Perimeter Lots** bordering major roads may be built up to **8 feet** tall with prior written ACC approval — explicitly superseding the 1998 CC&Rs for those lots [S1].",
        "Fences on **interior lots** remain capped at **6 feet** from natural grade, must be Western Red Cedar or Board-approved wood, and are limited to rear and side yards behind the front building setback line [S1][S2].",
        '> "Fences on Perimeter Lots bordering major roads may be built up to eight (8) feet in height with prior written approval from the Architectural Control Committee (ACC), constructed of Western Red Cedar or approved wood. Fences on interior Lots remain capped at six (6) feet." [S1]',
        '> "All residential fences shall not exceed a maximum height of six (6) feet measured from natural grade and must be constructed of Western Red Cedar or another Board-approved wood material." [S2]'
      ].join("\n\n"),
      citations: [
        makeCitation({
          id: "fences-s1",
          label: "S1",
          number: 1,
          slug: "amendment",
          page: 1,
          section: "Section 1.1",
          quote:
            "Fences on Perimeter Lots bordering major roads may be built up to eight (8) feet in height with prior written approval from the Architectural Control Committee (ACC), constructed of Western Red Cedar or approved wood. Fences on interior Lots remain capped at six (6) feet."
        }),
        makeCitation({
          id: "fences-s2",
          label: "S2",
          number: 2,
          slug: "ccrs",
          page: 2,
          section: "Section 4.2",
          quote:
            "All residential fences shall not exceed a maximum height of six (6) feet measured from natural grade and must be constructed of Western Red Cedar or another Board-approved wood material. Fences are permitted in rear and side yards only and may not extend past the front building setback line."
        })
      ]
    }
  },
  {
    id: "rentals",
    topic: "Short-term rentals",
    suggestedQuestion: "Are short-term rentals or Airbnb allowed?",
    chipLabel: "Short-term rentals",
    phrases: [
      { text: "short-term rental", weight: 8 },
      { text: "short term rental", weight: 8 },
      { text: "short-term rentals", weight: 8 },
      { text: "short term rentals", weight: 8 },
      { text: "minimum lease", weight: 7 },
      { text: "lease term", weight: 7 },
      { text: "rent out", weight: 6 },
      { text: "rent my", weight: 6 },
      { text: "30 days", weight: 5 },
      { text: "12 months", weight: 5 }
    ],
    keywords: [
      { word: "airbnb", weight: 8 },
      { word: "vrbo", weight: 8 },
      { word: "leasing", weight: 7 },
      { word: "lease", weight: 6 },
      { word: "leases", weight: 6 },
      { word: "rental", weight: 6 },
      { word: "rentals", weight: 6 },
      { word: "rent", weight: 5 },
      { word: "renting", weight: 6 },
      { word: "tenant", weight: 5 },
      { word: "tenants", weight: 5 },
      { word: "sublease", weight: 5 },
      { word: "str", weight: 6 }
    ],
    answer: {
      id: "answer-rentals",
      found: true,
      headline: "No short-term rentals under 30 days. 12-month lease minimum.",
      bodyMarkdown: [
        "Under **Section 2.1 of the 2024 First Amendment** (effective March 1, 2024), **short-term rentals under 30 days are strictly prohibited** [S1].",
        "All residential leases must have a **minimum lease term of 12 months**, and owners must provide a complete copy of every executed lease to Association management within **15 days** of signing [S1].",
        '> "All residential leases within Magnolia Creek HOA must have a minimum lease term of twelve (12) months. Short-term rentals under thirty (30) days are strictly prohibited. Owners must provide a complete copy of any executed lease to Association management within fifteen (15) days of signing." [S1]'
      ].join("\n\n"),
      citations: [
        makeCitation({
          id: "rentals-s1",
          label: "S1",
          number: 1,
          slug: "amendment",
          page: 1,
          section: "Section 2.1",
          quote:
            "All residential leases within Magnolia Creek HOA must have a minimum lease term of twelve (12) months. Short-term rentals under thirty (30) days are strictly prohibited. Owners must provide a complete copy of any executed lease to Association management within fifteen (15) days of signing."
        })
      ]
    }
  },
  {
    id: "pool-hours",
    topic: "Pool hours",
    suggestedQuestion: "What are the pool hours and guest limits?",
    chipLabel: "Pool hours",
    phrases: [
      { text: "pool hours", weight: 8 },
      { text: "pool open", weight: 7 },
      { text: "pool close", weight: 7 },
      { text: "key fob", weight: 6 },
      { text: "guest limit", weight: 6 },
      { text: "how many guests", weight: 6 },
      { text: "pool season", weight: 6 },
      { text: "pool rules", weight: 5 }
    ],
    keywords: [
      { word: "pool", weight: 6 },
      { word: "swim", weight: 5 },
      { word: "swimming", weight: 5 },
      { word: "hours", weight: 3 },
      { word: "fob", weight: 6 },
      { word: "fobs", weight: 6 },
      { word: "guest", weight: 4 },
      { word: "guests", weight: 4 },
      { word: "deck", weight: 3 }
    ],
    answer: {
      id: "answer-pool-hours",
      found: true,
      headline: "Open daily 6:00 AM to 10:00 PM (May 1 – Oct 15). Up to 4 guests per lot.",
      bodyMarkdown: [
        "Under **Section 1.1** of the Pool & Amenity Rules (effective May 1, 2024), the community pool and deck are open daily from **6:00 AM to 10:00 PM**, **May 1 through October 15**, unless closed for maintenance or severe weather [S1].",
        "Entry requires an active household **key fob** for a Lot in good standing, and each Lot may bring up to **four (4) guests** per visit accompanied by a resident at all times [S2].",
        '> "The Magnolia Creek community pool and deck are open daily from 6:00 AM to 10:00 PM, May 1 through October 15, unless closed by the Board for maintenance or severe weather." [S1]',
        '> "Pool entry requires an active household key fob issued to a Lot in good standing. Each Lot may bring up to four (4) guests per visit, and residents must accompany their guests at all times inside the pool area." [S2]'
      ].join("\n\n"),
      citations: [
        makeCitation({
          id: "pool-s1",
          label: "S1",
          number: 1,
          slug: "pool-rules",
          page: 1,
          section: "Section 1.1",
          quote:
            "The Magnolia Creek community pool and deck are open daily from 6:00 AM to 10:00 PM, May 1 through October 15, unless closed by the Board for maintenance or severe weather."
        }),
        makeCitation({
          id: "pool-s2",
          label: "S2",
          number: 2,
          slug: "pool-rules",
          page: 1,
          section: "Section 1.2",
          quote:
            "Pool entry requires an active household key fob issued to a Lot in good standing. Each Lot may bring up to four (4) guests per visit, and residents must accompany their guests at all times inside the pool area."
        })
      ]
    }
  },
  {
    id: "parking",
    topic: "Parking & trailers",
    suggestedQuestion: "Can I park a boat trailer in the driveway?",
    chipLabel: "Boat & RV parking",
    phrases: [
      { text: "boat trailer", weight: 8 },
      { text: "utility trailer", weight: 7 },
      { text: "recreational vehicle", weight: 7 },
      { text: "in the driveway", weight: 6 },
      { text: "street parking", weight: 6 },
      { text: "48 hours", weight: 5 },
      { text: "48 consecutive hours", weight: 6 }
    ],
    keywords: [
      { word: "parking", weight: 6 },
      { word: "park", weight: 5 },
      { word: "parked", weight: 5 },
      { word: "boat", weight: 6 },
      { word: "boats", weight: 6 },
      { word: "trailer", weight: 7 },
      { word: "trailers", weight: 7 },
      { word: "camper", weight: 7 },
      { word: "campers", weight: 7 },
      { word: "rv", weight: 7 },
      { word: "rvs", weight: 7 },
      { word: "driveway", weight: 5 },
      { word: "garage", weight: 4 },
      { word: "vehicle", weight: 4 },
      { word: "vehicles", weight: 4 }
    ],
    answer: {
      id: "answer-parking",
      found: true,
      headline: "Yes, for up to 48 consecutive hours.",
      bodyMarkdown: [
        "Under **Section 3.2** of the 1998 CC&Rs, operational passenger vehicles must be parked in enclosed garages or on paved driveways, and a boat, boat trailer, camper, RV, or utility trailer may not be parked on any driveway, yard, or street for more than **48 consecutive hours** without prior written Board approval [S1].",
        '> "No boat, boat trailer, camper, recreational vehicle, or utility trailer may be parked or stored on any driveway, yard, or street within the community for more than 48 consecutive hours without prior written approval from the Board of Directors." [S1]'
      ].join("\n\n"),
      citations: [
        makeCitation({
          id: "parking-s1",
          label: "S1",
          number: 1,
          slug: "ccrs",
          page: 1,
          section: "Section 3.2",
          quote:
            "No boat, boat trailer, camper, recreational vehicle, or utility trailer may be parked or stored on any driveway, yard, or street within the community for more than 48 consecutive hours without prior written approval from the Board of Directors."
        })
      ]
    }
  },
  {
    id: "pets",
    topic: "Pets & animals",
    suggestedQuestion: "How many pets are allowed?",
    chipLabel: "Pets & dogs",
    phrases: [
      { text: "how many pets", weight: 8 },
      { text: "how many dogs", weight: 8 },
      { text: "how many cats", weight: 8 },
      { text: "pets at the pool", weight: 10 },
      { text: "pet at the pool", weight: 10 },
      { text: "dogs at the pool", weight: 10 },
      { text: "dog at the pool", weight: 10 },
      { text: "dogs in the pool", weight: 10 },
      { text: "pets in the pool", weight: 10 },
      { text: "pet waste", weight: 6 },
      { text: "service animal", weight: 5 },
      { text: "pool deck", weight: 3 }
    ],
    keywords: [
      { word: "pet", weight: 7 },
      { word: "pets", weight: 7 },
      { word: "dog", weight: 7 },
      { word: "dogs", weight: 7 },
      { word: "cat", weight: 6 },
      { word: "cats", weight: 6 },
      { word: "animal", weight: 5 },
      { word: "animals", weight: 5 },
      { word: "leash", weight: 6 },
      { word: "livestock", weight: 6 },
      { word: "poultry", weight: 6 },
      { word: "chicken", weight: 6 },
      { word: "chickens", weight: 6 },
      { word: "breeding", weight: 5 }
    ],
    answer: {
      id: "answer-pets",
      found: true,
      headline: "Up to 3 dogs or cats per lot, leashed in common areas.",
      bodyMarkdown: [
        "Under **Section 3.3** of the 1998 CC&Rs, up to **three (3) domesticated dogs or cats** may be kept per Lot as household pets [S1]. Dogs must stay on a **leash** whenever outside an enclosed yard or in Common Areas, pet waste must be removed promptly, and no livestock, poultry, or commercial breeding is allowed [S1].",
        "Inside the fenced pool deck, **no pets** are permitted except trained service animals [S2].",
        '> "Up to three (3) domesticated dogs or cats may be kept per Lot as household pets. All dogs must be kept on a leash at all times when in Common Areas or outside an enclosed yard, and owners must promptly remove pet waste." [S1]',
        '> "No glass containers, pets (except trained service animals), or bicycles are permitted inside the fenced pool deck." [S2]'
      ].join("\n\n"),
      citations: [
        makeCitation({
          id: "pets-s1",
          label: "S1",
          number: 1,
          slug: "ccrs",
          page: 1,
          section: "Section 3.3",
          quote:
            "Up to three (3) domesticated dogs or cats may be kept per Lot as household pets. All dogs must be kept on a leash at all times when in Common Areas or outside an enclosed yard, and owners must promptly remove pet waste."
        }),
        makeCitation({
          id: "pets-s2",
          label: "S2",
          number: 2,
          slug: "pool-rules",
          page: 1,
          section: "Section 2.1",
          quote:
            "No glass containers, pets (except trained service animals), or bicycles are permitted inside the fenced pool deck."
        })
      ]
    }
  },
  {
    id: "architectural",
    topic: "Architectural approval",
    suggestedQuestion: "Do exterior paint or patio changes need approval?",
    chipLabel: "ACC approval",
    phrases: [
      { text: "architectural control", weight: 8 },
      { text: "architectural approval", weight: 8 },
      { text: "paint color", weight: 7 },
      { text: "front door", weight: 6 },
      { text: "patio cover", weight: 7 },
      { text: "exterior alteration", weight: 7 },
      { text: "deemed approved", weight: 6 },
      { text: "30 days", weight: 4 }
    ],
    keywords: [
      { word: "acc", weight: 7 },
      { word: "architectural", weight: 7 },
      { word: "architecture", weight: 6 },
      { word: "paint", weight: 6 },
      { word: "painting", weight: 6 },
      { word: "color", weight: 5 },
      { word: "exterior", weight: 5 },
      { word: "patio", weight: 5 },
      { word: "alteration", weight: 6 },
      { word: "structure", weight: 5 },
      { word: "shed", weight: 5 },
      { word: "approval", weight: 4 },
      { word: "approve", weight: 3 },
      { word: "application", weight: 4 }
    ],
    answer: {
      id: "answer-architectural",
      found: true,
      headline: "Yes — written ACC approval is required, with a 30-day review clock.",
      bodyMarkdown: [
        "Under **Section 4.1** of the 1998 CC&Rs, no exterior alteration, structure, fence, patio cover, or paint color change may start without **prior written approval from the Architectural Control Committee (ACC)** [S1].",
        "The ACC has **30 days** from receiving a complete written application to issue a decision — if it fails to respond in writing within 30 days, the application is **deemed approved** [S1].",
        '> "No exterior alteration, structure, fence, patio cover, or paint color change may be commenced on any Lot without prior written approval from the Architectural Control Committee (ACC). The ACC shall have thirty (30) days from receipt of a complete written application to issue a decision." [S1]'
      ].join("\n\n"),
      citations: [
        makeCitation({
          id: "acc-s1",
          label: "S1",
          number: 1,
          slug: "ccrs",
          page: 2,
          section: "Section 4.1",
          quote:
            "No exterior alteration, structure, fence, patio cover, or paint color change may be commenced on any Lot without prior written approval from the Architectural Control Committee (ACC). The ACC shall have thirty (30) days from receipt of a complete written application to issue a decision."
        })
      ]
    }
  },
  {
    id: "assessments",
    topic: "Assessments & late fees",
    phrases: [
      { text: "late fee", weight: 8 },
      { text: "annual assessment", weight: 8 },
      { text: "due date", weight: 6 },
      { text: "hoa dues", weight: 7 }
    ],
    keywords: [
      { word: "assessment", weight: 7 },
      { word: "assessments", weight: 7 },
      { word: "dues", weight: 7 },
      { word: "late", weight: 5 },
      { word: "fee", weight: 4 },
      { word: "fees", weight: 4 },
      { word: "interest", weight: 5 },
      { word: "lien", weight: 6 },
      { word: "january", weight: 4 }
    ],
    answer: {
      id: "answer-assessments",
      found: true,
      headline: "Due January 1. Late fee is $25/month plus 12% annual interest after 30 days.",
      bodyMarkdown: [
        "Under **Section 5.1** of the 1998 CC&Rs, annual assessments are due on **January 1** each year [S1]. Any amount unpaid more than **30 days** past due incurs a **$25 per month late fee** plus **12% annual interest** and becomes a continuing lien on the Lot [S1].",
        '> "Any assessment remaining unpaid more than thirty (30) days after the due date shall incur a late fee of $25 per month plus interest at twelve percent (12%) per annum until paid in full." [S1]'
      ].join("\n\n"),
      citations: [
        makeCitation({
          id: "assessments-s1",
          label: "S1",
          number: 1,
          slug: "ccrs",
          page: 2,
          section: "Section 5.1",
          quote:
            "Any assessment remaining unpaid more than thirty (30) days after the due date shall incur a late fee of $25 per month plus interest at twelve percent (12%) per annum until paid in full."
        })
      ]
    }
  },
  {
    id: "clubhouse",
    topic: "Clubhouse & pool safety",
    phrases: [
      { text: "quiet hours", weight: 7 },
      { text: "cleaning deposit", weight: 7 },
      { text: "glass containers", weight: 7 },
      { text: "reserve the clubhouse", weight: 8 },
      { text: "clubhouse reservation", weight: 8 }
    ],
    keywords: [
      { word: "clubhouse", weight: 8 },
      { word: "reserve", weight: 5 },
      { word: "reservation", weight: 6 },
      { word: "reservations", weight: 6 },
      { word: "deposit", weight: 6 },
      { word: "music", weight: 5 },
      { word: "quiet", weight: 5 },
      { word: "glass", weight: 6 },
      { word: "bicycle", weight: 5 },
      { word: "bicycles", weight: 5 },
      { word: "children", weight: 4 }
    ],
    answer: {
      id: "answer-clubhouse",
      found: true,
      headline: "Reserve up to 60 days ahead ($150 deposit); outdoor music ends at 10:00 PM.",
      bodyMarkdown: [
        "Under **Section 2.2** of the Pool & Amenity Rules, residents in good standing may reserve the clubhouse up to **60 days in advance** with a refundable **$150 cleaning deposit**, and all outdoor amenity music and gatherings must conclude by **10:00 PM** [S1].",
        "On the fenced pool deck, **no glass containers, pets (except trained service animals), or bicycles** are allowed, and children under 14 require adult supervision [S2].",
        '> "Residents in good standing may reserve the Magnolia Creek clubhouse up to sixty (60) days in advance with a refundable $150 cleaning deposit. All outdoor amenity music and gatherings must conclude by 10:00 PM." [S1]',
        '> "No glass containers, pets (except trained service animals), or bicycles are permitted inside the fenced pool deck. Children under fourteen (14) years of age must be supervised by an adult resident eighteen (18) years or older." [S2]'
      ].join("\n\n"),
      citations: [
        makeCitation({
          id: "clubhouse-s1",
          label: "S1",
          number: 1,
          slug: "pool-rules",
          page: 1,
          section: "Section 2.2",
          quote:
            "Residents in good standing may reserve the Magnolia Creek clubhouse up to sixty (60) days in advance with a refundable $150 cleaning deposit. All outdoor amenity music and gatherings must conclude by 10:00 PM."
        }),
        makeCitation({
          id: "clubhouse-s2",
          label: "S2",
          number: 2,
          slug: "pool-rules",
          page: 1,
          section: "Section 2.1",
          quote:
            "No glass containers, pets (except trained service animals), or bicycles are permitted inside the fenced pool deck. Children under fourteen (14) years of age must be supervised by an adult resident eighteen (18) years or older."
        })
      ]
    }
  },
  {
    id: "residential-use",
    topic: "Home businesses & residential use",
    phrases: [
      { text: "home business", weight: 8 },
      { text: "run a business", weight: 8 },
      { text: "work from home", weight: 6 },
      { text: "single-family", weight: 6 },
      { text: "customer traffic", weight: 7 }
    ],
    keywords: [
      { word: "business", weight: 7 },
      { word: "commercial", weight: 7 },
      { word: "retail", weight: 6 },
      { word: "industrial", weight: 6 },
      { word: "office", weight: 5 },
      { word: "signage", weight: 6 },
      { word: "residential", weight: 4 }
    ],
    answer: {
      id: "answer-residential-use",
      found: true,
      headline: "Single-family residential only — no customer traffic or commercial signs.",
      bodyMarkdown: [
        "Under **Section 3.1** of the 1998 CC&Rs, every Lot must be used exclusively for **single-family residential purposes**, and any commercial, retail, industrial, or business enterprise that generates regular customer traffic, exterior storage, or commercial signage is prohibited [S1].",
        '> "Each Lot in Magnolia Creek shall be used exclusively for single-family residential purposes. No commercial, retail, industrial, or business enterprise that generates regular customer traffic, exterior storage, or commercial signage may be conducted on any Lot." [S1]'
      ].join("\n\n"),
      citations: [
        makeCitation({
          id: "residential-s1",
          label: "S1",
          number: 1,
          slug: "ccrs",
          page: 1,
          section: "Section 3.1",
          quote:
            "Each Lot in Magnolia Creek shall be used exclusively for single-family residential purposes. No commercial, retail, industrial, or business enterprise that generates regular customer traffic, exterior storage, or commercial signage may be conducted on any Lot."
        })
      ]
    }
  }
];

export const DEMO_NOT_FOUND_SUGGESTION = "Are drones allowed in the community?";

export type DemoSuggestedChip = {
  id: string;
  question: string;
  label: string;
  isNotFoundExample?: boolean;
};

export const DEMO_SUGGESTED_QUESTIONS: DemoSuggestedChip[] = [
  { id: "fences", question: "How tall can my fence be?", label: "Fence height" },
  { id: "rentals", question: "Are short-term rentals or Airbnb allowed?", label: "Short-term rentals" },
  { id: "pool-hours", question: "What are the pool hours and guest limits?", label: "Pool hours" },
  { id: "parking", question: "Can I park a boat trailer in the driveway?", label: "Boat & trailer parking" },
  { id: "pets", question: "How many pets are allowed?", label: "Pets & dogs" },
  { id: "architectural", question: "Do exterior paint or patio changes need approval?", label: "ACC approval" },
  {
    id: "drones-not-found",
    question: DEMO_NOT_FOUND_SUGGESTION,
    label: "Drones (not in docs)",
    isNotFoundExample: true
  }
];

const OUT_OF_SCOPE_PATTERNS: { pattern: RegExp; topicLabel: string; hint: string }[] = [
  {
    pattern: /\b(drones?|uavs?|quadcopters?)\b/i,
    topicLabel: "drones or unmanned aircraft",
    hint: "a drone policy or board rules resolution"
  },
  {
    pattern: /\b(solar\s+panels?|solar)\b/i,
    topicLabel: "solar panels",
    hint: "an architectural solar policy or state-law addendum"
  },
  {
    pattern: /\b(trash|garbage|bins?|recycling|curbside)\b/i,
    topicLabel: "trash or recycling bins",
    hint: "a community trash & sanitation rule"
  },
  {
    pattern: /\b(ev\s+chargers?|electric\s+vehicle|charging\s+station)\b/i,
    topicLabel: "EV charging stations",
    hint: "an EV charger architectural guideline"
  },
  {
    pattern: /\b(fireworks?|grill|bbq|fire\s+pit|trampoline|basketball|holiday|christmas|halloween|satellite|antenna|golf\s+cart)\b/i,
    topicLabel: "that specific restriction",
    hint: "a supplemental board policy or rules update"
  }
];

function buildNotFoundAnswer(question: string): DemoAnswer {
  const matchedOutOfScope = OUT_OF_SCOPE_PATTERNS.find((item) => item.pattern.test(question));
  const detail = matchedOutOfScope
    ? `I checked all 3 Magnolia Creek sample PDFs (**CC&Rs**, **2024 First Amendment**, and **Pool & Amenity Rules**) and found nothing about **${matchedOutOfScope.topicLabel}**.`
    : "I checked all 3 Magnolia Creek sample PDFs (**CC&Rs**, **2024 First Amendment**, and **Pool & Amenity Rules**) and didn't find a clause covering that question.";
  const suggestion = matchedOutOfScope
    ? `In HOA Bud, I never guess when a rule isn't on the page — if the board adopts ${matchedOutOfScope.hint}, upload that PDF and ask again.`
    : "In HOA Bud, I never guess when a rule isn't on the page. Try asking about **fences**, **pets**, **short-term rentals**, **boat trailers & parking**, **pool hours**, **ACC approval**, or **late fees** — or upload your own community's PDFs to test your real rules.";

  return {
    id: `notfound-${Date.now()}`,
    found: false,
    headline: "Not in Magnolia Creek's documents.",
    bodyMarkdown: `${detail}\n\n${suggestion}`,
    citations: []
  };
}

function normalizeForMatch(raw: string): { normalized: string; tokens: Set<string> } {
  const normalized = raw
    .toLowerCase()
    .replace(/[’'`]/g, "")
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const tokens = new Set(
    normalized
      .split(/[\s-]+/)
      .map((t) => t.trim())
      .filter(Boolean)
  );
  return { normalized, tokens };
}

/**
 * Matches a visitor's question against the pre-authored Magnolia Creek corpus
 * with zero AI API calls, returning cited answers or an honest "not found" fallback.
 */
export function matchDemoQuestion(question: string): DemoAnswer {
  const trimmed = question.trim();
  if (!trimmed) {
    return buildNotFoundAnswer(trimmed);
  }

  // If the visitor explicitly asks about a known un-covered topic (e.g. "Are drones allowed?"),
  // return the honest "Not in Magnolia Creek's documents" response rather than matching weakly.
  if (OUT_OF_SCOPE_PATTERNS.some((item) => item.pattern.test(trimmed))) {
    return buildNotFoundAnswer(trimmed);
  }

  const { normalized, tokens } = normalizeForMatch(trimmed);

  let bestEntry: DemoQaEntry | null = null;
  let bestScore = 0;

  for (const entry of DEMO_QA_ENTRIES) {
    let score = 0;
    for (const phrase of entry.phrases) {
      if (normalized.includes(phrase.text)) {
        score += phrase.weight;
      }
    }
    for (const kw of entry.keywords) {
      if (tokens.has(kw.word)) {
        score += kw.weight;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestEntry = entry;
    }
  }

  if (!bestEntry || bestScore < 4) {
    return buildNotFoundAnswer(trimmed);
  }

  return bestEntry.answer;
}

export function getDemoEntryById(id: string): DemoQaEntry | undefined {
  return DEMO_QA_ENTRIES.find((entry) => entry.id === id);
}
