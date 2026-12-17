import type { Metadata } from "next";
import { DemoSandbox } from "@/components/demo/demo-sandbox";
import { PublicFooter, PublicHeader } from "@/components/landing/bold-landing";

export const metadata: Metadata = {
  title: "Live Demo — Magnolia Creek HOA | HOA Bud",
  description:
    "Explore Magnolia Creek HOA's CC&Rs, 2024 Amendment, and Pool & Amenity Rules in an interactive sandbox. Click any citation to inspect the highlighted PDF page with no account needed."
};

export default function DemoPage() {
  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <PublicHeader compact />
      <main className="flex min-h-0 flex-1 flex-col">
        <DemoSandbox />
      </main>
      <PublicFooter />
    </div>
  );
}
