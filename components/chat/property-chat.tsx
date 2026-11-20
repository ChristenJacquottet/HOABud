"use client";

import { useEffect, useMemo } from "react";
import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import type { UIMessage } from "ai";
import { AssistantRuntimeProvider } from "@assistant-ui/react";
import { AssistantChatTransport, useChatRuntime } from "@assistant-ui/ai-sdk";
import { Thread } from "@/components/assistant-ui/elements/thread.aui";
import { takePendingQuestion } from "@/components/chat/pending-question";

type PropertyChatProps = {
  propertyId: string;
  propertyName: string;
  /** Existing conversation id, or a fresh UUID for a new chat. */
  conversationId: string;
  initialMessages: UIMessage[];
};

function Welcome({ propertyName }: { propertyName: string }) {
  return (
    <div className="mb-6 flex flex-col gap-2 px-2">
      <p className="text-2xl font-medium tracking-tight">Ask about {propertyName}</p>
      <p className="text-muted-foreground text-sm">
        Answers come only from this property&apos;s indexed documents, with links to the cited pages. For
        example: &ldquo;Can residents park trailers in driveways?&rdquo; or &ldquo;What notice is required
        before a fine?&rdquo;
      </p>
    </div>
  );
}

export function PropertyChat({ propertyId, propertyName, conversationId, initialMessages }: PropertyChatProps) {
  const router = useRouter();

  const transport = useMemo(
    () =>
      new AssistantChatTransport<UIMessage>({
        api: "/api/chat",
        // The server owns history: send only the new message plus routing ids.
        prepareSendMessagesRequest: ({ messages }) => ({
          body: {
            propertyId,
            conversationId,
            message: messages[messages.length - 1]
          }
        })
      }),
    [propertyId, conversationId]
  );

  const runtime = useChatRuntime({
    id: conversationId,
    messages: initialMessages,
    transport,
    onFinish: () => {
      const url = new URL(window.location.href);
      if (url.searchParams.get("conversation") !== conversationId) {
        url.searchParams.set("property", propertyId);
        url.searchParams.set("conversation", conversationId);
        window.history.replaceState(null, "", url);
      }
      // Refresh the server-rendered conversation list and usage counters.
      router.refresh();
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
      Welcome: () => <Welcome propertyName={propertyName} />,
      // The only tool is document search; show it in manager terms, not "1 tool call".
      ToolGroup: () => (
        <p className="text-muted-foreground mb-1 flex items-center gap-1.5 text-xs">
          <Search className="size-3.5" aria-hidden="true" />
          Searched this community&apos;s documents
        </p>
      )
    }),
    [propertyName]
  );

  return (
    <AssistantRuntimeProvider runtime={runtime}>
      <div className="h-[640px] overflow-hidden rounded-lg border">
        <Thread components={components} autoFocus={false} />
      </div>
    </AssistantRuntimeProvider>
  );
}
