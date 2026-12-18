"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode
} from "react";
import { trackEvent } from "@/lib/analytics/posthog";
import { cn } from "@/lib/utils";

export const TEXT_SIZE_STORAGE_KEY = "hoabud:text-size";
const TEXT_SIZE_CHANGE_EVENT = "hoabud:text-size-change";

export type TextSizeContextValue = {
  largerText: boolean;
  setLargerText: (next: boolean | ((prev: boolean) => boolean)) => void;
  toggleLargerText: () => void;
};

const TextSizeContext = createContext<TextSizeContextValue | null>(null);

// In-memory fallback when localStorage is blocked (e.g. private browsing).
let memoryLargerText = false;

function getServerTextSizeSnapshot(): boolean {
  return false;
}

function getTextSizeSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(TEXT_SIZE_STORAGE_KEY) === "large";
  } catch {
    return memoryLargerText;
  }
}

function syncDocumentTextSize(largerText: boolean): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (largerText) {
    root.setAttribute("data-text-size", "large");
  } else {
    root.removeAttribute("data-text-size");
  }
}

function setStoredLargerText(next: boolean): void {
  memoryLargerText = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(TEXT_SIZE_STORAGE_KEY, next ? "large" : "default");
    } catch {
      // Storage unavailable (private mode or disabled): in-memory state still applies for this session.
    }
    syncDocumentTextSize(next);
    window.dispatchEvent(new Event(TEXT_SIZE_CHANGE_EVENT));
  }
}

function toggleStoredLargerText(): void {
  const next = !getTextSizeSnapshot();
  setStoredLargerText(next);
  trackEvent("text_size_toggled", { larger_text: next });
}

function subscribeTextSize(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};

  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === TEXT_SIZE_STORAGE_KEY) {
      onStoreChange();
    }
  };

  window.addEventListener(TEXT_SIZE_CHANGE_EVENT, onStoreChange);
  window.addEventListener("storage", handleStorage);
  return () => {
    window.removeEventListener(TEXT_SIZE_CHANGE_EVENT, onStoreChange);
    window.removeEventListener("storage", handleStorage);
  };
}

/**
 * Persists the "Aa Larger text" preference in localStorage (`hoabud:text-size`)
 * and mirrors `data-text-size="large"` onto `document.documentElement` after
 * hydration so SSR never mismatches.
 */
export function TextSizeProvider({ children }: { children: ReactNode }) {
  const largerText = useSyncExternalStore(
    subscribeTextSize,
    getTextSizeSnapshot,
    getServerTextSizeSnapshot
  );

  useEffect(() => {
    syncDocumentTextSize(largerText);
  }, [largerText]);

  const setLargerText = useCallback((next: boolean | ((prev: boolean) => boolean)) => {
    const current = getTextSizeSnapshot();
    const resolved = typeof next === "function" ? next(current) : next;
    setStoredLargerText(resolved);
  }, []);

  const toggleLargerText = useCallback(() => {
    toggleStoredLargerText();
  }, []);

  const value = useMemo<TextSizeContextValue>(
    () => ({ largerText, setLargerText, toggleLargerText }),
    [largerText, setLargerText, toggleLargerText]
  );

  return <TextSizeContext.Provider value={value}>{children}</TextSizeContext.Provider>;
}

/**
 * Accesses the persistent text-size preference. Falls back safely to the shared
 * localStorage store if rendered outside `TextSizeProvider`.
 */
export function useTextSize(): TextSizeContextValue {
  const ctx = useContext(TextSizeContext);
  const storeLargerText = useSyncExternalStore(
    subscribeTextSize,
    getTextSizeSnapshot,
    getServerTextSizeSnapshot
  );

  useEffect(() => {
    if (ctx) return;
    syncDocumentTextSize(storeLargerText);
  }, [ctx, storeLargerText]);

  const fallbackSetLargerText = useCallback((next: boolean | ((prev: boolean) => boolean)) => {
    const current = getTextSizeSnapshot();
    const resolved = typeof next === "function" ? next(current) : next;
    setStoredLargerText(resolved);
  }, []);

  const fallbackToggleLargerText = useCallback(() => {
    toggleStoredLargerText();
  }, []);

  return useMemo(
    () =>
      ctx ?? {
        largerText: storeLargerText,
        setLargerText: fallbackSetLargerText,
        toggleLargerText: fallbackToggleLargerText
      },
    [ctx, storeLargerText, fallbackSetLargerText, fallbackToggleLargerText]
  );
}

export type TextSizeToggleProps = {
  className?: string;
  compact?: boolean;
};

/** Bold Buddy `Aa Larger text` accessibility toggle button. */
export function TextSizeToggle({ className, compact = false }: TextSizeToggleProps) {
  const { largerText, toggleLargerText } = useTextSize();

  return (
    <button
      type="button"
      aria-pressed={largerText}
      aria-label={largerText ? "Larger text is on. Switch to standard text size" : "Switch to larger text size"}
      title={largerText ? "Larger text is on (click for standard size)" : "Make text larger across HOA Bud"}
      onClick={toggleLargerText}
      className={cn(
        "bb-no-print inline-flex min-h-10 cursor-pointer items-center gap-1 rounded-lg border-[3px] border-border px-3 text-sm font-extrabold bb-shadow-sm bb-press-sm focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-ring",
        largerText
          ? "bg-[var(--bb-yellow)] text-[#152232]"
          : "bg-card text-card-foreground hover:bg-muted",
        className
      )}
    >
      <span aria-hidden="true">Aa</span>
      {!compact ? <span className="hidden sm:inline"> Larger text</span> : null}
    </button>
  );
}
