"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BLOG_CATEGORIES, type BlogAccentColor, type BlogCategory, type BlogPost } from "@/lib/blog/posts";
import { cn } from "@/lib/utils";

const ACCENT_SURFACE: Record<BlogAccentColor, string> = {
  yellow: "bg-[var(--bb-yellow)] text-[#152232]",
  blue: "bg-[var(--bb-blue)] text-[#152232]",
  green: "bg-[var(--bb-green)] text-[#152232]"
};

type FilterValue = "All" | BlogCategory;

export function BlogHub({ posts }: { posts: readonly BlogPost[] }) {
  const [selectedCategory, setSelectedCategory] = useState<FilterValue>("All");

  const visiblePosts =
    selectedCategory === "All"
      ? posts
      : posts.filter((post) => post.category === selectedCategory);

  const countFor = (category: FilterValue) =>
    category === "All" ? posts.length : posts.filter((post) => post.category === category).length;

  return (
    <div>
      {/* Category filter pills */}
      <div
        className="flex flex-wrap items-center gap-3"
        role="group"
        aria-label="Filter HOA guides by topic"
      >
        {(["All", ...BLOG_CATEGORIES] as const).map((category) => {
          const active = selectedCategory === category;
          const label = category === "All" ? "All guides" : category;
          return (
            <button
              key={category}
              type="button"
              aria-pressed={active}
              onClick={() => setSelectedCategory(category)}
              className={cn(
                "inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-[8px] border-[3px] border-border px-4 py-1.5 text-sm font-extrabold tracking-[0.02em] bb-shadow-sm bb-press-sm",
                active
                  ? "bg-[var(--bb-yellow)] text-[#152232]"
                  : "bg-card text-card-foreground"
              )}
            >
              <span>{label}</span>
              <span
                className={cn(
                  "rounded-[6px] border-2 px-1.5 py-0.5 text-xs leading-none font-black",
                  active
                    ? "border-[#152232] bg-[#FAF8F4] text-[#152232]"
                    : "border-border bg-secondary text-foreground"
                )}
              >
                {countFor(category)}
              </span>
            </button>
          );
        })}
      </div>

      {/* Guides grid */}
      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {visiblePosts.map((post) => (
          <article
            key={post.slug}
            className="flex flex-col rounded-lg border-[3px] border-border bg-card p-6 text-card-foreground bb-shadow-lg"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className={cn(
                  "inline-flex items-center rounded-[6px] border-2 border-[#152232] px-2.5 py-0.5 text-xs font-extrabold tracking-[0.04em] uppercase",
                  ACCENT_SURFACE[post.accentColor]
                )}
              >
                {post.topicBadge}
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold tracking-[0.03em] text-muted-foreground uppercase">
                <Clock className="size-3.5" aria-hidden="true" />
                {post.readingTimeMinutes} min read
              </span>
            </div>

            <h2 className="mt-4 text-xl leading-[1.15] font-black tracking-[-0.025em] sm:text-2xl">
              <Link
                href={`/blog/${post.slug}`}
                className="underline-offset-4 hover:underline hover:decoration-[3px]"
              >
                {post.title}
              </Link>
            </h2>

            <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
              {post.description}
            </p>

            <div className="mt-4 flex flex-wrap gap-1.5 border-t-2 border-border/15 pt-4">
              {post.keyCitations.slice(0, 3).map((citation) => (
                <span
                  key={citation}
                  className="font-doc rounded-[6px] border-2 border-border bg-secondary px-2 py-0.5 text-[11px] font-bold text-foreground"
                >
                  {citation}
                </span>
              ))}
            </div>

            <div className="mt-6 pt-2">
              <Button asChild variant="outline" size="sm" className="w-full justify-between">
                <Link href={`/blog/${post.slug}`}>
                  <span className="inline-flex items-center gap-2">
                    <BookOpen className="size-4" aria-hidden="true" />
                    Read guide
                  </span>
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
