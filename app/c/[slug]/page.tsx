import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ResidentPortalClient } from "@/components/portal/resident-portal-client";
import { getWorkspaceAccess } from "@/lib/billing/entitlements";
import { hasSupabaseAdminConfig } from "@/lib/env";
import { isValidPortalSlug as isValidMoatPortalSlug, resolvePortalBrandColor } from "@/lib/moat/portal";
import {
  canHidePortalBranding,
  DEFAULT_PORTAL_WELCOME,
  normalizePortalSlug,
  type PortalPropertyRow
} from "@/lib/portal/helpers";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type PublicPortalData = {
  slug: string;
  communityName: string;
  brandColor: string;
  welcomeText: string | null;
  requiresPasscode: boolean;
  showBranding: boolean;
  publishedDocumentCount: number;
};

const loadPublicPortal = cache(async (rawSlug: string): Promise<PublicPortalData | null> => {
  const slug = normalizePortalSlug(rawSlug);
  if (!isValidMoatPortalSlug(slug) || !hasSupabaseAdminConfig()) {
    return null;
  }

  const admin = createSupabaseAdminClient();
  const selectColumns: string = [
    "id",
    "org_id",
    "name",
    "status",
    "resident_portal_enabled",
    "resident_portal_slug",
    "resident_portal_passcode_hash",
    "resident_portal_brand_color",
    "resident_portal_welcome",
    "resident_portal_show_branding"
  ].join(", ");

  const { data, error } = await admin
    .from("properties")
    .select(selectColumns)
    .eq("resident_portal_slug" as never, slug as never)
    .eq("resident_portal_enabled" as never, true as never)
    .neq("status", "archived")
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  const property = data as unknown as PortalPropertyRow;
  if (!property.resident_portal_enabled || !property.resident_portal_slug) {
    return null;
  }

  const [workspaceAccess, publishedDocsResult] = await Promise.all([
    getWorkspaceAccess(admin, property.org_id),
    admin
      .from("documents")
      .select("id", { count: "exact", head: true })
      .eq("property_id", property.id)
      .eq("status", "ready")
      .eq("published_for_residents" as never, true as never)
  ]);

  const canHideBranding = canHidePortalBranding(workspaceAccess.access);
  const showBranding = canHideBranding ? (property.resident_portal_show_branding ?? true) : true;

  return {
    slug: property.resident_portal_slug,
    communityName: property.name,
    brandColor: resolvePortalBrandColor(property.resident_portal_brand_color),
    welcomeText: property.resident_portal_welcome ?? null,
    requiresPasscode: Boolean(property.resident_portal_passcode_hash),
    showBranding,
    publishedDocumentCount: publishedDocsResult.count ?? 0
  };
});

export async function generateMetadata({
  params
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const portal = await loadPublicPortal(slug);
  if (!portal) {
    return {
      title: "Portal unavailable",
      robots: { index: false, follow: false }
    };
  }

  return {
    title: `${portal.communityName} — Resident Q&A`,
    description: portal.welcomeText ?? DEFAULT_PORTAL_WELCOME,
    robots: { index: false, follow: false }
  };
}

export default async function ResidentPortalPage({
  params,
  searchParams
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const portal = await loadPublicPortal(slug);

  if (!portal) {
    notFound();
  }

  const embedParam = query.embed;
  const embed = embedParam === "1" || (Array.isArray(embedParam) && embedParam[0] === "1");

  return (
    <ResidentPortalClient
      slug={portal.slug}
      communityName={portal.communityName}
      brandColor={portal.brandColor}
      welcomeText={portal.welcomeText}
      requiresPasscode={portal.requiresPasscode}
      showBranding={portal.showBranding}
      publishedDocumentCount={portal.publishedDocumentCount}
      embed={embed}
    />
  );
}
