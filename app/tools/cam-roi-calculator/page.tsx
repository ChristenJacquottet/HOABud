import type { Metadata } from "next";
import { CamRoiCalculator } from "@/components/tools/cam-roi-calculator";
import { ToolPageShell, type ToolFaqItem } from "@/components/tools/tool-page-shell";

const GEO_SUMMARY =
  "Community association managers lose dozens of hours each month digging through long CC&Rs, bylaws, and old amendments to answer routine rule questions. This free HOA ROI calculator estimates your team's monthly PDF search hours, loaded staff labor cost, time reclaimed with instant page-cited answers, and the right HOA Bud plan.";

const FAQS: ToolFaqItem[] = [
  {
    q: "How are monthly PDF lookup hours and savings calculated?",
    a: "We multiply your communities by weekly rule questions per community and 4.33 weeks per month, then multiply by your average manual lookup time. For HOA Bud time, the calculator models roughly 1 minute per question to verify Bud's highlighted PDF page citation."
  },
  {
    q: "How does the calculator choose between Board, Portfolio, Firm, and Scale?",
    a: "It matches your portfolio against real HOA Bud plan limits: Board ($49/mo for 1 community, 5 seats, 250 questions/mo), Portfolio ($149/mo for up to 15 communities, 5 seats, 2,000 questions/mo), Firm ($399/mo for up to 50 communities, 15 seats, 6,000 questions/mo), and Scale ($699+/mo for 51+ communities or larger teams)."
  },
  {
    q: "Can a self-managed HOA board use this calculator too?",
    a: "Yes. Choose the 'Self-managed board (1 HOA)' preset or set communities to 1. Volunteer boards spend hours rereading declarations for architectural requests, parking rules, and leasing limits, and the Board plan starts at $49/month after a 14-day free trial."
  },
  {
    q: "What if our community documents are old image scans?",
    a: "All HOA Bud plans include OCR for scanned PDFs, so old 1980s faxes and recorded amendments are searched right alongside newer digital rules. You can check how many scanned pages are hiding in a PDF with our free CC&R OCR Checker."
  },
  {
    q: "Does HOA Bud replace our association attorney?",
    a: "No. HOA Bud finds and quotes what your governing documents say and links straight to the exact PDF page so managers and boards can verify it fast. Legal interpretation in a dispute always belongs with the association's attorney."
  }
];

export const metadata: Metadata = {
  title: "CAM Portfolio ROI Calculator | HOA Bud",
  description:
    "Calculate how many hours and dollars your community association management team spends searching HOA PDFs each month—and see your net savings and recommended HOA Bud plan.",
  alternates: { canonical: "/tools/cam-roi-calculator" },
  openGraph: {
    title: "CAM Portfolio ROI Calculator | HOA Bud",
    description:
      "Estimate monthly CC&R lookup labor cost, hours reclaimed with HOA Bud citations, and the right plan for your portfolio.",
    url: "/tools/cam-roi-calculator",
    type: "website"
  }
};

export default function CamRoiCalculatorPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        name: "CAM Portfolio HOA ROI Calculator",
        applicationCategory: "BusinessApplication",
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
      eyebrow="Portfolio ROI calculator"
      title="How much time is your team losing inside HOA PDFs?"
      geoSummary={GEO_SUMMARY}
      faqSubtitle="Clear numbers, real plan limits, and zero guesswork for boards and CAM firms."
      faqs={FAQS}
      jsonLd={jsonLd}
      siblingLinks={[
        {
          href: "/tools/ccr-ocr-checker",
          eyebrow: "100% in your browser",
          title: "CC&R Searchability & OCR Checker",
          description:
            "Drop any HOA PDF to see page-by-page where Ctrl+F works and which pages are trapped as unsearchable image scans.",
          ctaLabel: "Audit a PDF free",
          accentClass: "bg-[var(--bb-green)]"
        },
        {
          href: "/demo",
          eyebrow: "Interactive Sandbox",
          title: "Try Magnolia Creek live demo",
          description:
            "See how fast Bud answers real resident questions across CC&Rs, a 2024 amendment, and pool rules—with clickable page highlights.",
          ctaLabel: "Open live demo",
          accentClass: "bg-[var(--bb-blue)]"
        }
      ]}
    >
      <CamRoiCalculator />
    </ToolPageShell>
  );
}
