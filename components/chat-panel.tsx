"use client";

import { FormEvent, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Send } from "lucide-react";

type Citation = {
  documentId: string;
  documentName: string;
  pageStart: number | null;
  pageEnd: number | null;
  chunkIndex: number;
};

type Message = {
  role: "user" | "assistant";
  content: string;
  citations?: Citation[];
};

type ChatPanelProps = {
  propertyId: string;
  conversationId?: string;
  initialMessages?: Message[];
};

function parseServerEvent(raw: string) {
  const lines = raw.split("\n");
  const event = lines.find((line) => line.startsWith("event:"))?.slice(6).trim();
  const data = lines
    .filter((line) => line.startsWith("data:"))
    .map((line) => line.slice(5).trim())
    .join("\n");

  return { event, data };
}

const emptyStateMessage: Message = {
  role: "assistant",
  content:
    "Ask a question about the selected property's indexed bylaws, policies, or uploaded documents."
};

export function ChatPanel({ propertyId, conversationId, initialMessages = [] }: ChatPanelProps) {
  const router = useRouter();
  const [activeConversationId, setActiveConversationId] = useState<string | null>(
    conversationId ?? null
  );
  const [messages, setMessages] = useState<Message[]>(
    initialMessages.length ? initialMessages : [emptyStateMessage]
  );
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const activeAssistantIndex = useRef<number | null>(null);

  const canSend = useMemo(() => input.trim().length > 0 && !isLoading, [input, isLoading]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const question = input.trim();
    if (!question) return;

    setInput("");
    setIsLoading(true);
    activeAssistantIndex.current = messages.length + 1;
    setMessages((current) => [
      ...current,
      { role: "user", content: question },
      { role: "assistant", content: "" }
    ]);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propertyId,
          message: question,
          conversationId: activeConversationId ?? undefined
        })
      });

      if (!response.ok || !response.body) {
        const payload = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(payload?.error ?? "Assistant request failed");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const events = buffer.split("\n\n");
        buffer = events.pop() ?? "";

        for (const raw of events) {
          const parsed = parseServerEvent(raw);
          if (parsed.event === "delta") {
            setMessages((current) => {
              const next = [...current];
              const index = activeAssistantIndex.current;
              if (index !== null && next[index]) {
                next[index] = {
                  ...next[index],
                  content: next[index].content + JSON.parse(parsed.data)
                };
              }
              return next;
            });
          }

          if (parsed.event === "citations") {
            const citations = JSON.parse(parsed.data) as Citation[];
            setMessages((current) => {
              const next = [...current];
              const index = activeAssistantIndex.current;
              if (index !== null && next[index]) {
                next[index] = { ...next[index], citations };
              }
              return next;
            });
          }

          if (parsed.event === "done") {
            const done = JSON.parse(parsed.data) as { conversationId?: string };
            if (done.conversationId) {
              setActiveConversationId(done.conversationId);
            }
            router.refresh();
          }
        }
      }
    } catch (error) {
      setMessages((current) => {
        const next = [...current];
        const index = activeAssistantIndex.current;
        if (index !== null && next[index]) {
          next[index] = {
            role: "assistant",
            content: error instanceof Error ? error.message : "Assistant request failed."
          };
        }
        return next;
      });
    } finally {
      setIsLoading(false);
      activeAssistantIndex.current = null;
    }
  }

  return (
    <div className="chat-panel">
      <div className="chat-log" aria-live="polite">
        {messages.map((message, index) => (
          <div className={`chat-message ${message.role}`} key={`${message.role}-${index}`}>
            {message.content || "Thinking..."}
            {message.citations?.length ? (
              <ol className="citation-list">
                {message.citations.map((citation) => (
                  <li key={`${citation.documentId}-${citation.chunkIndex}`}>
                    {citation.documentName}
                    {citation.pageStart ? `, page ${citation.pageStart}` : ""}
                  </li>
                ))}
              </ol>
            ) : null}
          </div>
        ))}
      </div>
      <form className="chat-form" onSubmit={submit}>
        <div className="field">
          <label className="muted" htmlFor="question">
            Question
          </label>
          <input
            id="question"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Can residents park trailers in driveways?"
            disabled={isLoading}
          />
        </div>
        <button className="button" type="submit" disabled={!canSend}>
          <Send size={18} aria-hidden="true" />
          Send
        </button>
      </form>
    </div>
  );
}
