import type { Metadata } from "next";
import Comparison1 from "@/components/blocks/comparison-1";
import CTA1 from "@/components/blocks/cta-1";
import FAQ1 from "@/components/blocks/faq-1";
import Features1 from "@/components/blocks/features-1";
import Features2 from "@/components/blocks/features-2";
import Footer1 from "@/components/blocks/footer-1";
import Hero1 from "@/components/blocks/hero-1";
import HowItWorks1 from "@/components/blocks/how-it-works-1";
import Navigation1 from "@/components/blocks/navigation-1";
import Pricing1 from "@/components/blocks/pricing-1";
import { LandingMotion } from "@/components/landing/landing-motion";

export const metadata: Metadata = {
  title: "HOA Bud: answers from your HOA documents, cited to the page",
  description:
    "Upload your community's CC&Rs, bylaws, rules and amendments, then ask in plain English. Every answer comes from your documents and links to the exact page."
};

/**
 * Landing page assembled from React Bits Pro blocks following the
 * recipe-saas-homepage plan (components/blocks/*). The logo bar, stats and
 * testimonial blocks are intentionally omitted until there is real proof.
 */
export default function HomePage() {
  return (
    <LandingMotion>
      <div className="min-h-screen bg-white font-sans text-neutral-900 antialiased dark:bg-neutral-950 dark:text-white">
        <Navigation1 />
        <main>
          <Hero1 />
          <Features2 />
          <Features1 />
          <HowItWorks1 />
          <Comparison1 />
          <Pricing1 />
          <FAQ1 />
          <CTA1 />
        </main>
        <Footer1 />
      </div>
    </LandingMotion>
  );
}
