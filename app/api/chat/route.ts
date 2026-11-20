import OpenAI from "openai";
import { NextResponse } from "next/server";
import { z } from "zod";
import { env } from "@/lib/env";
import { chunksToCitations, retrievePropertyChunks } from "@/lib/rag/retrieval";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 60;

const requestSchema = z.object({
  propertyId: z.string().uuid(),
  message: z.string().trim().min(1).max(4000),
  conversationId: z.string().uuid().optional()
});

function sse(event: string, data: unknown) {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

export async function POST(request: Request) {
  const payload = requestSchema.safeParse(await request.json());
  if (!payload.success) {
    return NextResponse.json({ error: "Invalid chat request." }, { status: 400 });
  }

  if (!env.OPENAI_API_KEY) {
    return NextResponse.json({ error: "OPENAI_API_KEY is not configured." }, { status: 503 });
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { data: property, error: propertyError } = await supabase
    .from("properties")
    .select("id, org_id, name")
    .eq("id", payload.data.propertyId)
    .single();

  if (propertyError || !property) {
    return NextResponse.json({ error: "Property not found." }, { status: 404 });
  }

  const admin = createSupabaseAdminClient();
  const chunks = await retrievePropertyChunks({
    supabaseClient: supabase,
    propertyId: property.id,
    orgId: property.org_id,
    query: payload.data.message
  });
  const citations = chunksToCitations(chunks);

  const { data: conversation, error: conversationError } = payload.data.conversationId
    ? await admin
        .from("conversations")
        .select("id")
        .eq("id", payload.data.conversationId)
        .eq("property_id", property.id)
        .single()
    : await admin
        .from("conversations")
        .insert({
          org_id: property.org_id,
          property_id: property.id,
          user_id: user.id,
          title: payload.data.message.slice(0, 80)
        })
        .select("id")
        .single();

  if (conversationError || !conversation) {
    return NextResponse.json(
      { error: conversationError?.message ?? "Could not create conversation." },
      { status: 500 }
    );
  }

  await admin.from("messages").insert({
    org_id: property.org_id,
    property_id: property.id,
    conversation_id: conversation.id,
    role: "user",
    content: payload.data.message
  });

  const encoder = new TextEncoder();
  const openai = new OpenAI({ apiKey: env.OPENAI_API_KEY });

  const stream = new ReadableStream({
    async start(controller) {
      let answer = "";
      try {
        if (!chunks.length) {
          answer =
            "I do not have enough indexed document context for that property yet. Upload bylaws or policies first, then ask again.";
          controller.enqueue(encoder.encode(sse("delta", answer)));
        } else {
          const context = chunks
            .map(
              (chunk, index) =>
                `[Source ${index + 1}: ${chunk.document_name}, chunk ${chunk.chunk_index}] ${chunk.content}`
            )
            .join("\n\n");

          const completion = await openai.chat.completions.create({
            model: env.OPENAI_CHAT_MODEL,
            stream: true,
            messages: [
              {
                role: "system",
                content:
                  "You are HOA Bud, a careful HOA document assistant. Answer only from the supplied context. If the context does not answer the question, say so plainly. Cite the relevant source names in the answer."
              },
              {
                role: "user",
                content: `Property: ${property.name}\n\nContext:\n${context}\n\nQuestion: ${payload.data.message}`
              }
            ]
          });

          for await (const chunk of completion) {
            const delta = chunk.choices[0]?.delta?.content ?? "";
            if (delta) {
              answer += delta;
              controller.enqueue(encoder.encode(sse("delta", delta)));
            }
          }
        }

        controller.enqueue(encoder.encode(sse("citations", citations)));
        controller.enqueue(encoder.encode(sse("done", { conversationId: conversation.id })));

        await admin.from("messages").insert({
          org_id: property.org_id,
          property_id: property.id,
          conversation_id: conversation.id,
          role: "assistant",
          content: answer,
          citations
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Assistant failed.";
        controller.enqueue(encoder.encode(sse("error", message)));
      } finally {
        controller.close();
      }
    }
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive"
    }
  });
}
