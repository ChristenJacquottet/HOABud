import "server-only";
import OpenAI from "openai";
import { env, requireOpenAiKey } from "@/lib/env";

/** pgvector column size in the schema; changing models requires a migration. */
export const EMBEDDING_DIMENSIONS = 1536;
const BATCH_SIZE = 96;

let client: OpenAI | null = null;

function openai() {
  client ??= new OpenAI({ apiKey: requireOpenAiKey() });
  return client;
}

export async function embedTexts(inputs: string[]): Promise<number[][]> {
  const embeddings: number[][] = [];

  for (let start = 0; start < inputs.length; start += BATCH_SIZE) {
    const batch = inputs.slice(start, start + BATCH_SIZE);
    const response = await openai().embeddings.create({
      model: env.OPENAI_EMBEDDING_MODEL,
      input: batch,
      dimensions: EMBEDDING_DIMENSIONS
    });

    const ordered = [...response.data].sort((a, b) => a.index - b.index);
    embeddings.push(...ordered.map((item) => item.embedding));
  }

  return embeddings;
}

export async function embedText(input: string) {
  const [embedding] = await embedTexts([input]);
  return embedding;
}
