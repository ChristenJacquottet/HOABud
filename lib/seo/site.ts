import { createElement } from "react";
import { DEFAULT_TRIAL_DAYS, PLAN_ORDER, PLANS, SALES_EMAIL } from "../billing/plans.ts";

export const SITE_URL = "https://hoabud.com";
export const SITE_NAME = "HOA Bud";
export const SITE_TAGLINE = "Where does it say that? I'll show you the page.";
export const SITE_DESCRIPTION =
  "Upload your community's CC&Rs, bylaws, rules and amendments, then ask in plain English. Every answer comes from your documents and points to the exact page.";
export const SITE_EMAIL = SALES_EMAIL;

const SITE_ORIGIN = new URL(SITE_URL).origin;
const ORGANIZATION_ID = `${SITE_URL}/#organization`;
const SOFTWARE_ID = `${SITE_URL}/#software`;

export type JsonLdPrimitive = string | number | boolean | null;
export type JsonLdValue =
  | JsonLdPrimitive
  | readonly JsonLdValue[]
  | { readonly [key: string]: JsonLdValue | undefined };

/**
 * Resolves a relative path (or validates an existing URL) against `SITE_URL`.
 * Normalizes leading slashes so protocol-relative paths cannot escape the domain.
 */
export function absoluteUrl(path = "/"): string {
  const trimmed = path.trim();
  if (!trimmed || trimmed === "/") {
    return `${SITE_URL}/`;
  }

  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  const normalized = `/${trimmed.replace(/^\/+/, "")}`;
  return new URL(normalized, SITE_ORIGIN).toString();
}

export type OrganizationJsonLd = {
  "@context": "https://schema.org";
  "@type": "Organization";
  "@id": string;
  name: string;
  url: string;
  logo: {
    "@type": "ImageObject";
    url: string;
  };
  description: string;
  email: string;
  contactPoint: {
    "@type": "ContactPoint";
    contactType: string;
    email: string;
    url: string;
  };
};

export function organizationJsonLd(): OrganizationJsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": ORGANIZATION_ID,
    name: SITE_NAME,
    url: SITE_URL,
    logo: {
      "@type": "ImageObject",
      url: absoluteUrl("/assets/hoa-bud-logo.png")
    },
    description: SITE_DESCRIPTION,
    email: SITE_EMAIL,
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer support",
      email: SITE_EMAIL,
      url: SITE_URL
    }
  };
}

export type PlanOfferJsonLd = {
  "@type": "Offer";
  name: string;
  description: string;
  price: number;
  priceCurrency: "USD";
  url: string;
  availability: string;
  priceSpecification: {
    "@type": "UnitPriceSpecification";
    price: number;
    priceCurrency: "USD";
    unitCode: "MON";
    referenceQuantity: {
      "@type": "QuantitativeValue";
      value: 1;
      unitCode: "MON";
    };
  };
};

export type SoftwareApplicationJsonLd = {
  "@context": "https://schema.org";
  "@type": "SoftwareApplication";
  "@id": string;
  name: string;
  url: string;
  applicationCategory: string;
  applicationSubCategory: string;
  operatingSystem: string;
  description: string;
  image: string;
  screenshot: string;
  featureList: string[];
  publisher: {
    "@id": string;
  };
  offers: {
    "@type": "AggregateOffer";
    lowPrice: number;
    highPrice: number;
    priceCurrency: "USD";
    offerCount: number;
    offers: PlanOfferJsonLd[];
  };
};

export function softwareApplicationJsonLd(): SoftwareApplicationJsonLd {
  const planOffers: PlanOfferJsonLd[] = PLAN_ORDER.map((planId) => {
    const plan = PLANS[planId];
    return {
      "@type": "Offer",
      name: `${plan.name} Plan`,
      description: `${plan.tagline} Includes ${plan.features.join(", ")}.`,
      price: plan.monthlyPrice,
      priceCurrency: "USD",
      url: absoluteUrl("/#plans"),
      availability: "https://schema.org/InStock",
      priceSpecification: {
        "@type": "UnitPriceSpecification",
        price: plan.monthlyPrice,
        priceCurrency: "USD",
        unitCode: "MON",
        referenceQuantity: {
          "@type": "QuantitativeValue",
          value: 1,
          unitCode: "MON"
        }
      }
    };
  });

  const prices = PLAN_ORDER.map((id) => PLANS[id].monthlyPrice);

  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "@id": SOFTWARE_ID,
    name: SITE_NAME,
    url: SITE_URL,
    applicationCategory: "BusinessApplication",
    applicationSubCategory: "HOA and Community Association Document Assistant",
    operatingSystem: "Web",
    description: SITE_DESCRIPTION,
    image: absoluteUrl("/opengraph-image"),
    screenshot: absoluteUrl("/assets/product-chat.png"),
    featureList: [
      "Plain-English Q&A strictly grounded in uploaded CC&Rs, bylaws, rules, and amendments",
      "Page-locked PDF citation viewer with OCR and fuzzy passage highlighting",
      "Hybrid vector and full-text search per community",
      "Multi-tenant workspace and community isolation enforced with database row-level security",
      `${DEFAULT_TRIAL_DAYS}-day free trial without a credit card`,
      "Customer documents are never used to train AI models"
    ],
    publisher: {
      "@id": ORGANIZATION_ID
    },
    offers: {
      "@type": "AggregateOffer",
      lowPrice: Math.min(...prices),
      highPrice: Math.max(...prices),
      priceCurrency: "USD",
      offerCount: planOffers.length,
      offers: planOffers
    }
  };
}

export type FaqItem =
  | { question: string; answer: string }
  | { q: string; a: string };

export type FaqPageJsonLd = {
  "@context": "https://schema.org";
  "@type": "FAQPage";
  mainEntity: Array<{
    "@type": "Question";
    name: string;
    acceptedAnswer: {
      "@type": "Answer";
      text: string;
    };
  }>;
};

export function faqPageJsonLd(items: readonly FaqItem[]): FaqPageJsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: "question" in item ? item.question : item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: "answer" in item ? item.answer : item.a
      }
    }))
  };
}

export type ArticleJsonLdInput = {
  title: string;
  description: string;
  path: string;
  publishedTime: string;
  modifiedTime?: string;
  authorName?: string;
  authorType?: "Person" | "Organization";
  image?: string;
  section?: string;
  keywords?: readonly string[];
  type?: "Article" | "BlogPosting" | "TechArticle";
};

export type ArticleJsonLd = {
  "@context": "https://schema.org";
  "@type": "Article" | "BlogPosting" | "TechArticle";
  headline: string;
  description: string;
  url: string;
  mainEntityOfPage: {
    "@type": "WebPage";
    "@id": string;
  };
  image: string[];
  datePublished: string;
  dateModified: string;
  author: {
    "@type": "Person" | "Organization";
    name: string;
    url: string;
  };
  publisher: {
    "@type": "Organization";
    "@id": string;
    name: string;
    logo: {
      "@type": "ImageObject";
      url: string;
    };
  };
  articleSection?: string;
  keywords?: string[];
};

export function articleJsonLd(input: ArticleJsonLdInput): ArticleJsonLd {
  const url = absoluteUrl(input.path);
  const authorName = input.authorName ?? SITE_NAME;
  const authorType =
    input.authorType ?? (input.authorName && input.authorName !== SITE_NAME ? "Person" : "Organization");

  return {
    "@context": "https://schema.org",
    "@type": input.type ?? "Article",
    headline: input.title,
    description: input.description,
    url,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": url
    },
    image: [absoluteUrl(input.image ?? "/opengraph-image")],
    datePublished: input.publishedTime,
    dateModified: input.modifiedTime ?? input.publishedTime,
    author: {
      "@type": authorType,
      name: authorName,
      url: SITE_URL
    },
    publisher: {
      "@type": "Organization",
      "@id": ORGANIZATION_ID,
      name: SITE_NAME,
      logo: {
        "@type": "ImageObject",
        url: absoluteUrl("/assets/hoa-bud-logo.png")
      }
    },
    ...(input.section ? { articleSection: input.section } : {}),
    ...(input.keywords?.length ? { keywords: [...input.keywords] } : {})
  };
}

export type BreadcrumbItem =
  | { name: string; path: string }
  | { name: string; url: string };

export type BreadcrumbListJsonLd = {
  "@context": "https://schema.org";
  "@type": "BreadcrumbList";
  itemListElement: Array<{
    "@type": "ListItem";
    position: number;
    name: string;
    item: string;
  }>;
};

export function breadcrumbJsonLd(items: readonly BreadcrumbItem[]): BreadcrumbListJsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((entry, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: entry.name,
      item: absoluteUrl("path" in entry ? entry.path : entry.url)
    }))
  };
}

/**
 * Serializes JSON-LD safely for embedding inside `<script type="application/ld+json">`.
 * Escapes `</` to `<\/` (and HTML comment openers / line separators) so injected
 * closing tags cannot break out of the script element.
 */
export function serializeJsonLd(data: unknown): string {
  const raw = JSON.stringify(data) ?? "null";
  return raw
    .replace(/<\//g, "<\\/")
    .replace(/<!--/g, "\\u003c!--")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

export function JsonLd({ data }: { data: JsonLdValue }) {
  return createElement("script", {
    type: "application/ld+json",
    dangerouslySetInnerHTML: { __html: serializeJsonLd(data) }
  });
}
