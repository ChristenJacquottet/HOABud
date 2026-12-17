import { openai } from "@ai-sdk/openai";
import {
  consumeStream,
  convertToModelMessages,
  createUIMessageStream,
  createUIMessageStreamResponse,
  stepCountIs,
  streamText,
  tool,
  type UIMessage
} from "ai";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthedContext, getPropertyAccess } from "@/lib/auth/access";
import { checkCanAsk } from "@/lib/billing/entitlements";
import { conversationTitle, messageText, rowsToUIMessages } from "@/lib/chat/messages";
import { DOCUMENT_TYPE_META } from "@/lib/documents/doc-types";
import { env } from "@/lib/env";
import { buildSystemPrompt, SEARCH_TOOL_DESCRIPTION } from "@/lib/rag/prompt";
import {
  citationHref,
  citationTitle,
  searchPropertyChunks,
  toCitations,
  type Citation
} from "@/lib/rag/retrieval";
import { checkRateLimit, rateLimitHeaders } from "@/lib/security/rate-limit";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Prior messages sent to the model for follow-up context. */
const HISTORY_LIMIT = 12;
const CHAT_RATE_LIMIT = { limit: 20, windowMs: 60_000 };

const requestSchema = z.object({
  propertyId: z.string().uuid(),
  conversationId: z.string().uuid(),
  message: z.object({
    id: z.string().min(1).max(128),
    role: z.literal("user"),
    parts: z.array(z.object({ type: z.string() }).passthrough()).min(1)
  })
});

/** Plain text: the chat transport shows the response body as the error message. */
function errorResponse(message: string, status: number, headers?: Record<string, string>) {
  return new NextResponse(message, {
    status,
    headers: { "Content-Type": "text/plain; charset=utf-8", ...headers }
  });
}

export async function POST(request: Request) {
  if (!env.OPENAI_API_KEY) {
    return errorResponse("OPENAI_API_KEY is not configured.", 503);
  }

  const parsed = requestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return errorResponse("Invalid chat request.", 400);
  }

  const context = await getAuthedContext();
  if (!context) {
    return errorResponse("Authentication required.", 401);
  }

  const { propertyId, conversationId } = parsed.data;
  const question = messageText(parsed.data.message as unknown as UIMessage);
  // Persist and replay only the text: never store client-supplied files or other parts.
  const userMessage: UIMessage = {
    id: parsed.data.message.id,
    role: "user",
    parts: [{ type: "text", text: question }]
  };
  if (!question || question.length > 4000) {
    return errorResponse("Questions must be between 1 and 4000 characters.", 400);
  }

  const access = await getPropertyAccess(context, propertyId);
  if (!access) {
    return errorResponse("Property not found.", 404);
  }
  const { property } = access;

  const rateLimit = checkRateLimit({
    scope: "chat",
    key: `${property.org_id}:${context.user.id}`,
    ...CHAT_RATE_LIMIT
  });
  if (!rateLimit.allowed) {
    return errorResponse(
      `Too many questions right now. Please wait ${rateLimit.retryAfterSeconds}s and try again.`,
      429,
      rateLimitHeaders(rateLimit)
    );
  }

  const admin = createSupabaseAdminClient();
  const allowance = await checkCanAsk(admin, property.org_id);
  if (!allowance.ok) {
    return errorResponse(allowance.reason, 402);
  }

  // The client generates the conversation id for new chats; reuse it only if
  // it belongs to this user and property.
  const { data: existing } = await admin
    .from("conversations")
    .select("id, user_id, property_id")
    .eq("id", conversationId)
    .maybeSingle();

  if (existing && (existing.user_id !== context.user.id || existing.property_id !== property.id)) {
    return errorResponse("Conversation not found.", 404);
  }

  if (!existing) {
    const { error } = await admin.from("conversations").insert({
      id: conversationId,
      org_id: property.org_id,
      property_id: property.id,
      user_id: context.user.id,
      title: conversationTitle(question)
    });
    if (error) {
      return errorResponse("Could not start the conversation.", 500);
    }
  }

  const { data: historyRows } = await admin
    .from("messages")
    .select("id, role, content, parts")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: false })
    .limit(HISTORY_LIMIT);
  const history = rowsToUIMessages((historyRows ?? []).reverse());

  const { error: insertError } = await admin.from("messages").insert({
    org_id: property.org_id,
    property_id: property.id,
    conversation_id: conversationId,
    role: "user",
    content: question,
    parts: userMessage.parts as never
  });
  if (insertError) {
    return errorResponse("Could not save your message.", 500);
  }

  const citations: Citation[] = [];

  const stream = createUIMessageStream({
    originalMessages: [...history, userMessage],
    execute: async ({ writer }) => {
      const searchDocuments = tool({
        description: SEARCH_TOOL_DESCRIPTION,
        inputSchema: z.object({
          query: z
            .string()
            .min(2)
            .max(300)
            .describe("A standalone search query, rewritten to include context from earlier turns.")
        }),
        execute: async ({ query }) => {
          const chunks = await searchPropertyChunks({
            supabase: context.supabase,
            orgId: property.org_id,
            propertyId: property.id,
            query,
            matchCount: 6
          });
          const found = toCitations(chunks, citations.length + 1);
          citations.push(...found);

          for (const citation of found) {
            writer.write({
              type: "source-url",
              sourceId: citation.label,
              url: citationHref(citation),
              title: citationTitle(citation)
            });
          }

          return {
            results: chunks.map((chunk, index) => ({
              label: found[index].label,
              document: chunk.document_name,
              docType: chunk.doc_type ? DOCUMENT_TYPE_META[chunk.doc_type].label : null,
              effectiveDate: chunk.effective_date,
              pdfPage: found[index].pageStart,
              pages: found[index].pageStart
                ? [found[index].pageStart, found[index].pageEnd ?? found[index].pageStart]
                : null,
              text: chunk.content
            }))
          };
        }
      });

      const result = streamText({
        model: openai(env.OPENAI_CHAT_MODEL),
        instructions: buildSystemPrompt(property.name),
        messages: await convertToModelMessages([...history, userMessage]),
        tools: { searchDocuments },
        // Always ground the first step in a document search.
        prepareStep: ({ stepNumber }) =>
          stepNumber === 0 ? { toolChoice: { type: "tool", toolName: "searchDocuments" } } : undefined,
        stopWhen: stepCountIs(4)
      });

      writer.merge(result.toUIMessageStream());
    },
    onError: (error) => {
      console.error("[chat] stream failed", error);
      return "The assistant could not finish that answer. Please try again.";
    },
    onEnd: async ({ responseMessage, isAborted }) => {
      const content = messageText(responseMessage);
      if (!content && isAborted) return;

      const { error } = await admin.from("messages").insert({
        org_id: property.org_id,
        property_id: property.id,
        conversation_id: conversationId,
        role: "assistant",
        content,
        citations: citations as never,
        parts: responseMessage.parts as never
      });
      if (error) {
        console.error("[chat] failed to persist assistant message", error);
      }
    }
  });

  return createUIMessageStreamResponse({
    stream,
    // Read a copy of the stream server-side so the answer finishes and is saved
    // even if the browser disconnects mid-response.
    consumeSseStream: consumeStream
  });
}
