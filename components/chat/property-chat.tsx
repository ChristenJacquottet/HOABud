"use client";

import { createContext, useContext, useEffect, useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import type { UIMessage } from "ai";
import { AssistantRuntimeProvider, WebSpeechDictationAdapter } from "@assistant-ui/react";
import { AssistantChatTransport, useChatRuntime } from "@assistant-ui/ai-sdk";
import { PageHeader } from "@/components/app/page-header";
import { useTextSize } from "@/components/app/text-size-provider";
import { Thread } from "@/components/assistant-ui/elements/thread.aui";
import { useConversations } from "@/components/app/conversations-store";
import { Bud } from "@/components/bud";
import { DocumentPanelLayout } from "@/components/chat/document-panel";
import { takePendingQuestion } from "@/components/chat/pending-question";
import { conversationTitle } from "@/lib/chat/messages";
import { cn } from "@/lib/utils";

export type PropertyChatContextValue = {
  propertyId: string;
  propertyName: string;
  conversationId: string;
};

const PropertyChatContext = createContext<PropertyChatContextValue | null>(null);

/** Exposes active community + conversation metadata to chat message actions. */
export function usePropertyChatContext() {
  return useContext(PropertyChatContext);
}

type PropertyChatProps = {
  propertyId: string;
  propertyName: string;
  headerTitle: string;
  headerSubtitle?: string;
  /** Existing conversation id, or a fresh UUID for a new chat. */
  conversationId: string;
  initialMessages: UIMessage[];
  readyDocuments: number;
  canManage: boolean;
};

const subscribeNoop = () => () => {};
const getDictationSupported = () =>
  typeof window !== "undefined" && WebSpeechDictationAdapter.isSupported();
const getServerDictationSupported = () => false;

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
    <div className="mb-6 flex flex-col items-center gap-3 px-2 py-6 text-center sm:py-10">
      <div className="mb-2 w-24 sm:w-32">
        <Bud mood="wave" sticker className="w-full" />
      </div>
      <h2 className="text-balance text-[clamp(1.75rem,3.4vw,2.6rem)] leading-none font-black tracking-[-0.035em]">
        Ask about {propertyName}
      </h2>
      <p className="max-w-[46ch] text-[15px] text-foreground/85 sm:text-base">
        Answers come only from this community&apos;s documents, with a citation you can open at the exact page.
      </p>
      {readyDocuments === 0 ? (
        <div className="mt-3 flex max-w-md flex-col gap-1 rounded-lg border-[3px] border-dashed border-border bg-card px-5 py-4 text-sm">
          <b className="font-extrabold">No documents indexed yet</b>
          <span>
            {canManage ? (
              <>
                <Link href="/documents" className="font-extrabold underline decoration-2 underline-offset-3">
                  Upload the CC&amp;Rs, bylaws and rules
                </Link>{" "}
                so there is something to answer from.
              </>
            ) : (
              "Ask a workspace admin to upload this community's governing documents."
            )}
          </span>
        </div>
      ) : (
        <div className="mt-3 grid w-full max-w-[620px] grid-cols-1 gap-3 sm:grid-cols-2">
          {SUGGESTIONS.map((question) => (
            <button
              key={question}
              type="button"
              onClick={() => onPick(question)}
              className="min-h-16 cursor-pointer rounded-lg border-[3px] border-border bg-card px-4 py-2.5 text-left text-[15px] font-extrabold text-card-foreground bb-shadow bb-press hover:bg-[var(--bb-yellow)] hover:text-[#152232]"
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
function SearchStep({ propertyName }: { propertyName: string }) {
  return (
    <p className="mb-2 flex items-center gap-2 text-sm font-bold text-foreground">
      <Search className="size-4 shrink-0" aria-hidden="true" />
      Searched {propertyName}&apos;s documents
    </p>
  );
}

export function PropertyChat({
  propertyId,
  propertyName,
  headerTitle,
  headerSubtitle,
  conversationId,
  initialMessages,
  readyDocuments,
  canManage
}: PropertyChatProps) {
  const { upsert } = useConversations();
  const { largerText, toggleLargerText } = useTextSize();

  // Detect browser Web Speech API after hydration so SSR never throws or mismatches.
  const canDictate = useSyncExternalStore(
    subscribeNoop,
    getDictationSupported,
    getServerDictationSupported
  );

  const adapters = useMemo(
    () =>
      canDictate
        ? {
            dictation: new WebSpeechDictationAdapter({
              language: "en-US",
              continuous: true,
              interimResults: true
            })
          }
        : undefined,
    [canDictate]
  );

  const transport = useMemo(
    () =>
      new AssistantChatTransport<UIMessage>({
        api: "/api/chat",
        // The server owns history: send only the new message plus routing ids.
        prepareSendMessagesRequest: ({ messages }) => {
          const message = messages[messages.length - 1];
          if (messages.length === 1 && message?.role === "user") {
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
    adapters,
    onFinish: () => {
      const path = `/chat/${conversationId}`;
      if (window.location.pathname !== path) {
        window.history.replaceState(null, "", path);
      }
    }
  });

  // Pre-fill a question the visitor typed on Home or Landing (new chats only).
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
      ToolGroup: () => <SearchStep propertyName={propertyName} />
    }),
    [propertyName, readyDocuments, canManage, runtime]
  );

  const chatContext = useMemo(
    () => ({ propertyId, propertyName, conversationId }),
    [propertyId, propertyName, conversationId]
  );

  return (
    <AssistantRuntimeProvider runtime={runtime}>
      <PropertyChatContext.Provider value={chatContext}>
        <DocumentPanelLayout>
          <PageHeader title={headerTitle} subtitle={headerSubtitle}>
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
                  : "bg-card text-card-foreground hover:bg-muted"
              )}
            >
              Aa<span className="hidden sm:inline"> Larger text</span>
            </button>
          </PageHeader>
          <div className="min-h-0 flex-1">
            <Thread components={components} autoFocus />
          </div>
        </DocumentPanelLayout>
      </PropertyChatContext.Provider>
    </AssistantRuntimeProvider>
  );
}
