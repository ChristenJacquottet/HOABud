import type { MetadataRoute } from "next";
import { absoluteUrl } from "../lib/seo/site.ts";

const ALLOWED_CRAWLERS = [
  "*",
  "Googlebot",
  "OAI-SearchBot",
  "GPTBot",
  "ClaudeBot",
  "PerplexityBot",
  "Applebot-Extended"
] as const;

const DISALLOWED_PATHS = [
  "/api/",
  "/chat",
  "/dashboard",
  "/documents",
  "/settings",
  "/welcome",
  "/invite"
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: ALLOWED_CRAWLERS.map((userAgent) => ({
      userAgent,
      allow: "/",
      disallow: DISALLOWED_PATHS
    })),
    sitemap: absoluteUrl("/sitemap.xml")
  };
}
