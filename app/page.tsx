import type { Metadata } from "next";
import { BoldLanding } from "@/components/landing/bold-landing";

export const metadata: Metadata = {
  title: "HOA Bud: your HOA's little buddy — ask anything about your community's rules",
  description:
    "Upload your community's CC&Rs, bylaws, rules and amendments, then ask in plain English. Every answer comes from your documents and points to the exact page."
};

export default function HomePage() {
  return <BoldLanding />;
}
