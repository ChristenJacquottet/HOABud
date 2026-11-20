import { NextResponse } from "next/server";
import { env } from "@/lib/env";
import { processNextIngestionJob } from "@/lib/ingestion/jobs";

export const runtime = "nodejs";
export const maxDuration = 300;

function isAuthorized(request: Request) {
  const secret = env.HOABUD_JOB_SECRET ?? env.CRON_SECRET;
  if (!secret) {
    return false;
  }

  return request.headers.get("authorization") === `Bearer ${secret}`;
}

async function runIngestionJobs(request: Request) {
  if (!env.HOABUD_JOB_SECRET && !env.CRON_SECRET) {
    return NextResponse.json(
      { error: "HOABUD_JOB_SECRET or CRON_SECRET is required for background ingestion." },
      { status: 503 }
    );
  }

  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const url = new URL(request.url);
  const requestedLimit = Number(url.searchParams.get("limit") ?? 1);
  const limit = Number.isFinite(requestedLimit)
    ? Math.min(Math.max(requestedLimit, 1), 3)
    : 1;
  const results = [];

  for (let index = 0; index < limit; index += 1) {
    const result = await processNextIngestionJob();
    results.push(result);
    if (!result.processed) break;
  }

  return NextResponse.json({
    processed: results.filter((result) => result.processed).length,
    results
  });
}

export async function GET(request: Request) {
  return runIngestionJobs(request);
}

export async function POST(request: Request) {
  return runIngestionJobs(request);
}
