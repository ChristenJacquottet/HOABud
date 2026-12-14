"use client";

import { useEffect, useMemo } from "react";
import Link from "next/link";
import { FileText, Search } from "lucide-react";
import type { UIMessage } from "ai";
import { AssistantRuntimeProvider } from "@assistant-ui/react";
import { AssistantChatTransport, useChatRuntime } from "@assistant-ui/ai-sdk";
import { Thread } from "@/components/assistant-ui/elements/thread.aui";
import { useConversations } from "@/components/app/conversations-store";
import { DocumentPanelLayout } from "@/components/chat/document-panel";
import { takePendingQuestion } from "@/components/chat/pending-question";
import { conversationTitle } from "@/lib/chat/messages";

type PropertyChatProps = {
  propertyId: string;
  propertyName: string;
  /** Existing conversation id, or a fresh UUID for a new chat. */
  conversationId: string;
  initialMessages: UIMessage[];
  readyDocuments: number;
  canManage: boolean;
};

const SUGGESTIONS = [
  "Can residents park trailers or boats in driveways?",
  "What notice is required before a fine?",
  "Do fences or exterior paint need approval?",
  "How many pets are allowed per home?"
];

function Welcome({
  propertyName,
  readyDocuments,
  canManage,
  onPick
}: {
  propertyName: string;
  readyDocuments: number;
  canManage: boolean;
  onPick: (question: string) => void;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 px-2">
      <div>
        <p className="text-2xl font-medium tracking-tight">Ask about {propertyName}</p>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Answers come only from this community&apos;s documents, with a citation you can open at the exact page.
        </p>
      </div>
      {readyDocuments === 0 ? (
        <div className="flex items-start gap-3 rounded-lg border border-dashed p-4 text-sm">
          <FileText className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <div>
            <p className="font-medium">No documents indexed yet</p>
            <p className="mt-0.5 text-muted-foreground">
              {canManage ? (
                <>
                  <Link href="/documents" className="font-medium text-foreground underline underline-offset-4">
                    Upload the CC&amp;Rs, bylaws and rules
                  </Link>{" "}
                  so there is something to answer from.
                </>
              ) : (
                "Ask a workspace admin to upload this community's governing documents."
              )}
            </p>
          </div>
        </div>
      ) : (
        <div className="grid gap-2 sm:grid-cols-2">
          {SUGGESTIONS.map((question) => (
            <button
              key={question}
              type="button"
              onClick={() => onPick(question)}
              className="rounded-lg border px-3.5 py-3 text-left text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {question}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** The only tool is document search; show it in manager terms, not "1 tool call". */
function SearchStep() {
  return (
    <p className="mb-1 flex items-center gap-1.5 text-xs text-muted-foreground">
      <Search className="size-3.5" aria-hidden="true" />
      Searched this community&apos;s documents
    </p>
  );
}

export function PropertyChat({
  propertyId,
  propertyName,
  conversationId,
  initialMessages,
  readyDocuments,
  canManage
}: PropertyChatProps) {
  const { upsert } = useConversations();

  const transport = useMemo(
    () =>
      new AssistantChatTransport<UIMessage>({
        api: "/api/chat",
        // The server owns history: send only the new message plus routing ids.
        prepareSendMessagesRequest: ({ messages }) => {
          const message = messages[messages.length - 1];
          if (messages.length === 1 && message?.role === "user") {
            // First question of a new chat: show it in the sidebar right away.
            const text = message.parts.flatMap((p) => (p.type === "text" ? [p.text] : [])).join(" ");
            upsert({ id: conversationId, title: conversationTitle(text), updatedAt: new Date().toISOString() });
          }
          return { body: { propertyId, conversationId, message } };
        }
      }),
    [propertyId, conversationId, upsert]
  );

  const runtime = useChatRuntime({
    id: conversationId,
    messages: initialMessages,
    transport,
    onFinish: () => {
      const path = `/chat/${conversationId}`;
      if (window.location.pathname !== path) {
        // Give the new chat its own URL without remounting the conversation.
        window.history.replaceState(null, "", path);
      }
    }
  });

  // Pre-fill a question the visitor typed on the landing page (new chats only).
  useEffect(() => {
    if (initialMessages.length) return;
    const pending = takePendingQuestion();
    if (pending) runtime.thread.composer.setText(pending);
  }, [initialMessages.length, runtime]);

  const components = useMemo(
    () => ({
      Welcome: () => (
        <Welcome
          propertyName={propertyName}
          readyDocuments={readyDocuments}
          canManage={canManage}
          onPick={(question) => runtime.thread.append(question)}
        />
      ),
      ToolGroup: SearchStep
    }),
    [propertyName, readyDocuments, canManage, runtime]
  );

  return (
    <AssistantRuntimeProvider runtime={runtime}>
      <DocumentPanelLayout>
        <div className="min-h-0 flex-1">
          <Thread components={components} autoFocus />
        </div>
      </DocumentPanelLayout>
    </AssistantRuntimeProvider>
  );
}
