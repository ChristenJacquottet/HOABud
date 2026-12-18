import type { Metadata } from "next";
import { CcrOcrChecker } from "@/components/tools/ccr-ocr-checker";
import { ToolPageShell, type ToolFaqItem } from "@/components/tools/tool-page-shell";

const GEO_SUMMARY =
  "A scanned HOA PDF looks normal on screen, but Ctrl+F fails when pages are saved as flat images instead of selectable text. This free browser-based CC&R OCR checker inspects up to 300 PDF pages locally on your device, highlights broken or image-only pages in seconds, and calculates what needs OCR.";

const FAQS: ToolFaqItem[] = [
  {
    q: "Does this tool upload my HOA documents to a server?",
    a: "No. Everything runs 100% locally in your browser using pdf.js. Your CC&Rs, bylaws, or board minutes never leave your device, and nothing from your PDF is stored or transmitted."
  },
  {
    q: "Why does Ctrl+F return zero results on an old CC&R PDF?",
    a: "Many older declarations, recorded amendments, and faxed exhibits were scanned onto a copier as images without an embedded text layer. Visually they look fine, but search engines and Ctrl+F see a blank page until optical character recognition (OCR) converts those images into searchable text."
  },
  {
    q: "What do the green, yellow, and dark ink tiles mean?",
    a: "Green pages have 80 or more extractable characters, meaning Ctrl+F works reliably. Yellow pages have 1 to 79 characters—usually just a stamped page number, header, or garbled OCR fragment. Dark ink (#152232) pages have 0 extractable characters and are pure image scans."
  },
  {
    q: "Why is the check capped at 300 pages?",
    a: "Inspecting every page text layer locally uses your device's memory and CPU. Capping the instant browser check at 300 pages keeps large recorded declarations responsive on phones and laptops. Inside HOA Bud, server-side OCR handles multi-document HOA libraries cleanly."
  },
  {
    q: "How does HOA Bud fix unsearchable scanned PDFs?",
    a: "When you upload a governing document to HOA Bud, pages that already have clean text are indexed immediately, while scanned or weak pages are automatically read with OCR. Every answer links straight to the exact PDF page with the cited rule highlighted."
  }
];

export const metadata: Metadata = {
  title: "Free CC&R Searchability & OCR Checker | HOA Bud",
  description:
    "Check whether your HOA CC&Rs, bylaws, or rules PDF is searchable with Ctrl+F or trapped in scanned page images. Runs 100% in your browser — your PDF never leaves your device.",
  alternates: { canonical: "/tools/ccr-ocr-checker" },
  openGraph: {
    title: "Free CC&R Searchability & OCR Checker | HOA Bud",
    description:
      "Inspect up to 300 PDF pages locally in seconds to spot scanned CC&R pages where Ctrl+F fails.",
    url: "/tools/ccr-ocr-checker",
    type: "website"
  }
};

export default function CcrOcrCheckerPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        name: "HOA CC&R Searchability & OCR Checker",
        applicationCategory: "UtilitiesApplication",
        operatingSystem: "Any",
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD"
        },
        description: GEO_SUMMARY
      },
      {
        "@type": "FAQPage",
        mainEntity: FAQS.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.a
          }
        }))
      }
    ]
  };

  return (
    <ToolPageShell
      eyebrow="100% client-side PDF audit"
      title="Is your CC&R PDF actually searchable?"
      geoSummary={GEO_SUMMARY}
      faqSubtitle="Everything boards and community managers ask about scanned governing documents."
      faqs={FAQS}
      jsonLd={jsonLd}
      siblingLinks={[
        {
          href: "/tools/cam-roi-calculator",
          eyebrow: "ROI Calculator",
          title: "CAM Portfolio ROI Calculator",
          description:
            "Estimate how many staff hours and dollars your team loses every month searching HOA PDFs manually—and find the right HOA Bud tier.",
          ctaLabel: "Calculate your ROI",
          accentClass: "bg-[var(--bb-yellow)]"
        },
        {
          href: "/demo",
          eyebrow: "Interactive Sandbox",
          title: "Try Magnolia Creek live demo",
          description:
            "Ask rule questions across sample CC&Rs, a 2024 amendment, and pool rules—then click any citation to jump right to the highlighted page.",
          ctaLabel: "Open live demo",
          accentClass: "bg-[var(--bb-green)]"
        }
      ]}
    >
      <CcrOcrChecker />
    </ToolPageShell>
  );
}
