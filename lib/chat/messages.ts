import type { UIMessage } from "ai";
import type { Json } from "@/lib/supabase/database.types";

export type StoredMessageRow = {
  id: string;
  role: string;
  content: string;
  parts: Json;
};

/** Plain text of a UI message, used for the `content` column and titles. */
export function messageText(message: Pick<UIMessage, "parts">) {
  return message.parts
    .flatMap((part) => (part.type === "text" ? [part.text] : []))
    .join("")
    .trim();
}

/** Rebuilds UI messages from stored rows. Older rows without parts fall back to text. */
export function rowsToUIMessages(rows: StoredMessageRow[]): UIMessage[] {
  return rows
    .filter((row) => row.role === "user" || row.role === "assistant")
    .map((row) => {
      const parts =
        Array.isArray(row.parts) && row.parts.length
          ? (row.parts as unknown as UIMessage["parts"])
          : [{ type: "text" as const, text: row.content }];

      return {
        id: row.id,
        role: row.role as "user" | "assistant",
        parts
      };
    });
}

export function conversationTitle(text: string) {
  const singleLine = text.replace(/\s+/g, " ").trim();
  return singleLine.length > 80 ? `${singleLine.slice(0, 77)}...` : singleLine || "New conversation";
}
