"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Menu, X } from "lucide-react";
import { Logo } from "@/components/logo";

// React Bits Pro navigation-1, adapted for HOA Bud: the mega-menus are replaced
// by anchor links (the page has five destinations), and the bar gains a border
// and blurred background once the visitor scrolls.

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-neutral-950";

const links = [
  { name: "Features", href: "/#features" },
  { name: "How it works", href: "/#how-it-works" },
  { name: "Compare", href: "/#compare" },
  { name: "Pricing", href: "/#pricing" },
  { name: "FAQ", href: "/#faq" }
];

export default function Navigation1() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <nav
      aria-label="Main navigation"
      className={`sticky top-0 z-50 w-full border-b py-4 transition-colors duration-200 ${
        scrolled
          ? "border-neutral-200 bg-white/90 backdrop-blur dark:border-neutral-800 dark:bg-neutral-950/90"
          : "border-transparent bg-white dark:bg-neutral-950"
      }`}
    >
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <motion.div
          className="flex items-center justify-between"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="flex items-center gap-8">
            <Logo />

            <div className="hidden items-center gap-1 lg:flex">
              {links.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className={`rounded-lg px-3 py-2 text-sm font-medium text-neutral-600 no-underline transition-colors duration-200 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white ${focusRing}`}
                >
                  {link.name}
                </a>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href="/login"
              className={`hidden h-10 items-center rounded-lg border border-neutral-200 px-5 text-sm font-medium text-neutral-900 no-underline transition-colors duration-200 hover:bg-neutral-50 lg:inline-flex dark:border-neutral-800 dark:text-white dark:hover:bg-neutral-900 ${focusRing}`}
            >
              Sign in
            </a>

            <a
              href="/signup"
              className={`hidden h-10 items-center rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground no-underline transition-colors duration-200 hover:bg-primary/90 lg:inline-flex ${focusRing}`}
            >
              Start free trial
            </a>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className={`z-50 flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-neutral-200 text-neutral-900 transition-colors duration-200 hover:bg-neutral-50 lg:hidden dark:border-neutral-800 dark:text-white dark:hover:bg-neutral-900 ${focusRing}`}
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" strokeWidth={1.75} />
              ) : (
                <Menu className="h-5 w-5" strokeWidth={1.75} />
              )}
            </button>
          </div>
        </motion.div>
      </div>

      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-x-0 bottom-0 top-[73px] z-40 bg-white lg:hidden dark:bg-neutral-950"
          >
            <div className="mx-auto flex h-full max-w-[1280px] flex-col px-4 sm:px-6">
              <div className="flex flex-1 flex-col gap-1 overflow-y-auto py-6">
                {links.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`rounded-lg py-3 text-2xl font-medium tracking-tight text-neutral-900 no-underline dark:text-white ${focusRing}`}
                  >
                    {link.name}
                  </a>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2 py-6">
                <a
                  href="/login"
                  className={`inline-flex h-11 items-center justify-center rounded-lg border border-neutral-200 px-5 text-sm font-medium text-neutral-900 no-underline transition-colors duration-200 hover:bg-neutral-50 dark:border-neutral-800 dark:text-white dark:hover:bg-neutral-900 ${focusRing}`}
                >
                  Sign in
                </a>
                <a
                  href="/signup"
                  className={`inline-flex h-11 items-center justify-center rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground no-underline transition-colors duration-200 hover:bg-primary/90 ${focusRing}`}
                >
                  Start free trial
                </a>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
