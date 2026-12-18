import type { MetadataRoute } from "next";
import { BLOG_POSTS } from "@/lib/blog/posts";
import { COMPARE_SLUGS, PMS_SLUGS } from "@/lib/marketing/pms-and-compare";
import { absoluteUrl } from "@/lib/seo/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date("2026-12-18");

  const corePages: MetadataRoute.Sitemap = [
    { url: absoluteUrl("/"), lastModified: now, changeFrequency: "weekly", priority: 1.0 },
    { url: absoluteUrl("/demo"), lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: absoluteUrl("/tools"), lastModified: now, changeFrequency: "monthly", priority: 0.85 },
    { url: absoluteUrl("/tools/ccr-ocr-checker"), lastModified: now, changeFrequency: "monthly", priority: 0.9 },
    { url: absoluteUrl("/tools/cam-roi-calculator"), lastModified: now, changeFrequency: "monthly", priority: 0.85 },
    { url: absoluteUrl("/for"), lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: absoluteUrl("/compare"), lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: absoluteUrl("/blog"), lastModified: now, changeFrequency: "weekly", priority: 0.85 },
    { url: absoluteUrl("/privacy"), lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: absoluteUrl("/terms"), lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: absoluteUrl("/data-deletion"), lastModified: now, changeFrequency: "yearly", priority: 0.3 }
  ];

  const pmsPages: MetadataRoute.Sitemap = PMS_SLUGS.map((slug) => ({
    url: absoluteUrl(`/for/${slug}`),
    lastModified: now,
    changeFrequency: "monthly",
    priority: 0.8
  }));

  const comparePages: MetadataRoute.Sitemap = COMPARE_SLUGS.map((slug) => ({
    url: absoluteUrl(`/compare/${slug}`),
    lastModified: now,
    changeFrequency: "monthly",
    priority: 0.8
  }));

  const blogPages: MetadataRoute.Sitemap = BLOG_POSTS.map((post) => ({
    url: absoluteUrl(`/blog/${post.slug}`),
    lastModified: new Date(post.updatedAt || post.publishedAt),
    changeFrequency: "monthly",
    priority: 0.8
  }));

  return [...corePages, ...pmsPages, ...comparePages, ...blogPages];
}
