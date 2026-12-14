"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import type { ConversationSummary } from "@/lib/app/context";

type ConversationsStore = {
  conversations: ConversationSummary[];
  /** Adds or moves a conversation to the top (used when a new chat gets its first answer). */
  upsert: (conversation: ConversationSummary) => void;
  remove: (id: string) => void;
  rename: (id: string, title: string) => void;
};

const Context = createContext<ConversationsStore | null>(null);

/**
 * Client copy of the sidebar's chat history. Seeded from the server and
 * re-synced whenever the server list changes, so a new chat can appear in the
 * sidebar the moment it is answered, without re-rendering the open chat.
 */
export function ConversationsProvider({
  initial,
  children
}: {
  initial: ConversationSummary[];
  children: ReactNode;
}) {
  const [conversations, setConversations] = useState(initial);
  const [seed, setSeed] = useState(initial);

  // Re-sync when the server sends a new list (navigation, revalidation).
  if (initial !== seed) {
    setSeed(initial);
    setConversations(initial);
  }

  const upsert = useCallback((conversation: ConversationSummary) => {
    setConversations((current) => [conversation, ...current.filter((c) => c.id !== conversation.id)]);
  }, []);
  const remove = useCallback((id: string) => {
    setConversations((current) => current.filter((c) => c.id !== id));
  }, []);
  const rename = useCallback((id: string, title: string) => {
    setConversations((current) => current.map((c) => (c.id === id ? { ...c, title } : c)));
  }, []);

  const value = useMemo(
    () => ({ conversations, upsert, remove, rename }),
    [conversations, upsert, remove, rename]
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useConversations() {
  const store = useContext(Context);
  if (!store) throw new Error("useConversations must be used inside ConversationsProvider");
  return store;
}
