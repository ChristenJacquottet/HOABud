import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { jobSecrets } from "@/lib/env";
import { processIngestionQueue, sweepIngestionQueue } from "@/lib/ingestion/jobs";

export const runtime = "nodejs";
export const maxDuration = 300;

function safeEqual(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

function isAuthorized(request: Request) {
  const header = request.headers.get("authorization") ?? "";
  return jobSecrets().some((secret) => safeEqual(header, `Bearer ${secret}`));
}

/**
 * Queue sweeper. Uploads start indexing immediately via `after()`; this route
 * picks up retries (with backoff) and jobs whose worker died mid-run.
 * Vercel Cron calls it with `Authorization: Bearer $CRON_SECRET`.
 */
async function handle(request: Request) {
  if (!jobSecrets().length) {
    return NextResponse.json(
      { error: "Set HOABUD_JOB_SECRET or CRON_SECRET to enable the ingestion sweeper." },
      { status: 503 }
    );
  }

  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const requested = Number(new URL(request.url).searchParams.get("limit") ?? 3);
  const limit = Number.isFinite(requested) ? Math.min(Math.max(Math.trunc(requested), 1), 5) : 3;
  const housekeeping = await sweepIngestionQueue();
  const results = await processIngestionQueue(limit);

  return NextResponse.json({ processed: results.length, results, ...housekeeping });
}

export const GET = handle;
export const POST = handle;
