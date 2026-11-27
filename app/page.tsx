import type { Metadata } from "next";
import Comparison6 from "@/components/blocks/comparison-6";
import CTA1 from "@/components/blocks/cta-1";
import FAQ2 from "@/components/blocks/faq-2";
import Features1 from "@/components/blocks/features-1";
import Footer1 from "@/components/blocks/footer-1";
import Hero15 from "@/components/blocks/hero-15";
import HowItWorks8 from "@/components/blocks/how-it-works-8";
import Navigation1 from "@/components/blocks/navigation-1";
import Pricing1 from "@/components/blocks/pricing-1";
import CitationProof from "@/components/landing/citation-proof";
import { LandingMotion } from "@/components/landing/landing-motion";
import ProblemBento from "@/components/landing/problem-bento";

export const metadata: Metadata = {
  title: "HOA Bud: answers from your HOA documents, cited to the page",
  description:
    "Upload your community's CC&Rs, bylaws, rules and amendments, then ask in plain English. Every answer comes from your documents and links to the exact page."
};

/**
 * Landing page assembled from React Bits Pro blocks (components/blocks/*) and
 * starter components (components/react-bits/*), following the
 * recipe-saas-homepage narrative with blocks chosen for a document-AI product.
 * Logo bar, stats and testimonial blocks are omitted until there is real proof.
 */
export default function HomePage() {
  return (
    <LandingMotion>
      <div
        className="min-h-screen bg-white font-sans text-neutral-900 antialiased dark:bg-neutral-950 dark:text-white"
        // Stacked blocks take their natural height instead of a viewport-tall minimum.
        style={{ "--rb-section-min-h": "0px" } as React.CSSProperties}
      >
        <Navigation1 />
        <main>
          <Hero15 />
          <ProblemBento />
          <Features1 />
          <CitationProof />
          <HowItWorks8 />
          <Comparison6 />
          <Pricing1 />
          <FAQ2 />
          <CTA1 />
        </main>
        <Footer1 />
      </div>
    </LandingMotion>
  );
}
