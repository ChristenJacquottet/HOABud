"use client";

import { useEffect } from "react";

const KEY = "hoabud:pending-question";

/**
 * Remembers a question asked on the landing page (`/dashboard?q=...`) so it
 * survives onboarding (creating a workspace, a property, uploading documents)
 * and can pre-fill the first chat.
 */
export function PendingQuestionCapture({ question }: { question?: string }) {
  useEffect(() => {
    if (!question) return;
    try {
      window.sessionStorage.setItem(KEY, question.slice(0, 300));
    } catch {
      // Storage unavailable (private mode): the question is simply not carried over.
    }
  }, [question]);
  return null;
}

/** Returns and clears the remembered question, if any. */
export function takePendingQuestion(): string | null {
  try {
    const value = window.sessionStorage.getItem(KEY);
    if (value) window.sessionStorage.removeItem(KEY);
    return value;
  } catch {
    return null;
  }
}
