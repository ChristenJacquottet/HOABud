import { NextResponse } from "next/server";
import { buildSamplePdf, DEMO_SAMPLE_DOCUMENTS } from "@/lib/onboarding/sample-community";

export const runtime = "nodejs";

type DemoPdfSlug = keyof typeof DEMO_SAMPLE_DOCUMENTS;

type CachedDemoPdf = {
  fileName: string;
  bytes: Uint8Array;
};

const demoPdfCache = new Map<DemoPdfSlug, Promise<CachedDemoPdf>>();

function isDemoPdfSlug(value: string): value is DemoPdfSlug {
  return Object.prototype.hasOwnProperty.call(DEMO_SAMPLE_DOCUMENTS, value);
}

function getDemoPdf(slug: DemoPdfSlug): Promise<CachedDemoPdf> {
  const existing = demoPdfCache.get(slug);
  if (existing) return existing;

  const promise = buildSamplePdf(DEMO_SAMPLE_DOCUMENTS[slug])
    .then((built) => ({
      fileName: built.spec.fileName,
      bytes: built.bytes
    }))
    .catch((err) => {
      if (demoPdfCache.get(slug) === promise) {
        demoPdfCache.delete(slug);
      }
      throw err;
    });

  demoPdfCache.set(slug, promise);
  return promise;
}

function parseByteRange(rangeHeader: string, totalBytes: number): { start: number; end: number } | null {
  const match = rangeHeader.trim().match(/^bytes=(\d*)-(\d*)$/i);
  if (!match) return null;

  const [, rawStart, rawEnd] = match;
  if (!rawStart && !rawEnd) return null;

  if (!rawStart) {
    const suffixLength = Number(rawEnd);
    if (!Number.isInteger(suffixLength) || suffixLength <= 0) return null;
    const start = Math.max(0, totalBytes - suffixLength);
    return { start, end: totalBytes - 1 };
  }

  const start = Number(rawStart);
  const end = rawEnd ? Math.min(totalBytes - 1, Number(rawEnd)) : totalBytes - 1;
  if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || start > end || start >= totalBytes) {
    return null;
  }

  return { start, end };
}

/**
 * Public, zero-auth endpoint returning generated Magnolia Creek sample PDFs
 * for the interactive /demo sandbox.
 */
export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!isDemoPdfSlug(slug)) {
    return NextResponse.json({ error: "Sample document not found." }, { status: 404 });
  }

  const { fileName, bytes } = await getDemoPdf(slug);
  const totalBytes = bytes.byteLength;
  const safeName = fileName.replace(/["\r\n]/g, "");

  const baseHeaders: Record<string, string> = {
    "Content-Type": "application/pdf",
    "Content-Disposition": `inline; filename="${safeName}"`,
    "Accept-Ranges": "bytes",
    "Cache-Control": "public, max-age=3600"
  };

  const rangeHeader = request.headers.get("range");
  if (rangeHeader) {
    const range = parseByteRange(rangeHeader, totalBytes);
    if (!range) {
      return new NextResponse(null, {
        status: 416,
        headers: {
          ...baseHeaders,
          "Content-Range": `bytes */${totalBytes}`
        }
      });
    }

    const slice = Buffer.from(bytes.subarray(range.start, range.end + 1));
    return new NextResponse(slice, {
      status: 206,
      headers: {
        ...baseHeaders,
        "Content-Range": `bytes ${range.start}-${range.end}/${totalBytes}`,
        "Content-Length": String(slice.byteLength)
      }
    });
  }

  return new NextResponse(Buffer.from(bytes), {
    status: 200,
    headers: {
      ...baseHeaders,
      "Content-Length": String(totalBytes)
    }
  });
}
