import "server-only";
import {
  asInboxClient,
  rowToResidentInquiry,
  type InboxFilter,
  type InboxStatusCounts,
  type InquiryStatus,
  type ResidentInquiry
} from "@/lib/inbox/types";
import type { createSupabaseServerClient } from "@/lib/supabase/server";

type ServerClient = Awaited<ReturnType<typeof createSupabaseServerClient>>;

export const INBOX_LIST_LIMIT = 50;

export function parseInboxFilter(raw: string | null | undefined): InboxFilter {
  if (!raw) return "all";
  const normalized = raw.trim().toLowerCase();
  if (normalized === "needs_review") return "needs_review";
  if (normalized === "draft_ready") return "draft_ready";
  if (normalized === "sent") return "sent";
  if (normalized === "dismissed") return "dismissed";
  return "all";
}

export function isExactInquiryStatus(raw: string | null | undefined): raw is InquiryStatus {
  return (
    raw === "new" ||
    raw === "draft_ready" ||
    raw === "approved" ||
    raw === "sent" ||
    raw === "dismissed"
  );
}

/**
 * Loads up to 50 newest inquiries for a property plus exact status counts.
 * Runs through the caller's user-scoped client so RLS applies.
 */
export async function loadPropertyInbox({
  supabase,
  propertyId,
  statusFilter
}: {
  supabase: ServerClient;
  propertyId: string;
  statusFilter?: string | null;
}): Promise<{ inquiries: ResidentInquiry[]; counts: InboxStatusCounts }> {
  const inboxDb = asInboxClient(supabase);

  let listQuery = inboxDb
    .from("resident_inquiries")
    .select("*")
    .eq("property_id", propertyId)
    .order("created_at", { ascending: false })
    .limit(INBOX_LIST_LIMIT);

  if (statusFilter === "needs_review") {
    listQuery = listQuery.in("status", ["new", "draft_ready"]);
  } else if (isExactInquiryStatus(statusFilter)) {
    listQuery = listQuery.eq("status", statusFilter);
  }

  const [listResult, newCount, draftCount, approvedCount, sentCount, dismissedCount] =
    await Promise.all([
      listQuery,
      inboxDb
        .from("resident_inquiries")
        .select("id", { count: "exact", head: true })
        .eq("property_id", propertyId)
        .eq("status", "new"),
      inboxDb
        .from("resident_inquiries")
        .select("id", { count: "exact", head: true })
        .eq("property_id", propertyId)
        .eq("status", "draft_ready"),
      inboxDb
        .from("resident_inquiries")
        .select("id", { count: "exact", head: true })
        .eq("property_id", propertyId)
        .eq("status", "approved"),
      inboxDb
        .from("resident_inquiries")
        .select("id", { count: "exact", head: true })
        .eq("property_id", propertyId)
        .eq("status", "sent"),
      inboxDb
        .from("resident_inquiries")
        .select("id", { count: "exact", head: true })
        .eq("property_id", propertyId)
        .eq("status", "dismissed")
    ]);

  if (listResult.error) {
    throw new Error(`Could not load inbox inquiries: ${listResult.error.message}`);
  }

  const cNew = newCount.count ?? 0;
  const cDraft = draftCount.count ?? 0;
  const cApproved = approvedCount.count ?? 0;
  const cSent = sentCount.count ?? 0;
  const cDismissed = dismissedCount.count ?? 0;

  return {
    inquiries: (listResult.data ?? []).map(rowToResidentInquiry),
    counts: {
      all: cNew + cDraft + cApproved + cSent + cDismissed,
      needsReview: cNew + cDraft,
      new: cNew,
      draftReady: cDraft,
      approved: cApproved,
      sent: cSent,
      dismissed: cDismissed
    }
  };
}
