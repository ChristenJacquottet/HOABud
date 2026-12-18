import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthedContext, getPropertyAccess, isManagerRole } from "@/lib/auth/access";
import { getWorkspaceAccess } from "@/lib/billing/entitlements";
import { parseDocumentType } from "@/lib/documents/doc-types";
import { env } from "@/lib/env";
import { hashPortalPasscode, resolvePortalBrandColor } from "@/lib/moat/portal";
import {
  buildPortalEmbedSnippet,
  buildPortalUrl,
  canHidePortalBranding,
  extractDocumentPageCount,
  portalSettingsPatchSchema,
  type PortalPropertyRow,
  type PortalReadyDocumentRow,
  type PortalSettingsPayload
} from "@/lib/portal/helpers";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const propertyIdSchema = z.string().uuid();

const PROPERTY_PORTAL_SELECT: string = [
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

const READY_DOCUMENTS_SELECT: string =
  "id, name, doc_type, effective_date, metadata, published_for_residents";

async function loadPortalSettingsPayload(
  admin: ReturnType<typeof createSupabaseAdminClient>,
  propertyId: string,
  propertyName: string,
  orgId: string
): Promise<PortalSettingsPayload | null> {
  const [workspaceAccess, propertyResult, docsResult] = await Promise.all([
    getWorkspaceAccess(admin, orgId),
    admin
      .from("properties")
      .select(PROPERTY_PORTAL_SELECT)
      .eq("id", propertyId)
      .eq("org_id", orgId)
      .maybeSingle(),
    admin
      .from("documents")
      .select(READY_DOCUMENTS_SELECT)
      .eq("property_id", propertyId)
      .eq("org_id", orgId)
      .eq("status", "ready")
      .order("name", { ascending: true })
  ]);

  if (propertyResult.error || !propertyResult.data) {
    console.error("[properties/portal] property read failed", propertyResult.error);
    return null;
  }
  if (docsResult.error) {
    console.error("[properties/portal] documents read failed", docsResult.error);
    return null;
  }

  const row = propertyResult.data as unknown as PortalPropertyRow;
  const readyDocs = (docsResult.data ?? []) as unknown as PortalReadyDocumentRow[];
  const canHideBranding = canHidePortalBranding(workspaceAccess.access);
  const slug = row.resident_portal_slug ?? null;
  const showBranding = canHideBranding ? (row.resident_portal_show_branding ?? true) : true;

  return {
    portal: {
      propertyId: row.id,
      propertyName: row.name || propertyName,
      enabled: Boolean(row.resident_portal_enabled),
      slug,
      hasPasscode: Boolean(row.resident_portal_passcode_hash),
      brandColor: resolvePortalBrandColor(row.resident_portal_brand_color),
      welcome: row.resident_portal_welcome ?? null,
      showBranding,
      canHideBranding,
      hostedUrl: slug ? buildPortalUrl(slug, env.NEXT_PUBLIC_APP_URL) : null,
      embedSnippet: slug ? buildPortalEmbedSnippet(slug, row.name || propertyName, env.NEXT_PUBLIC_APP_URL) : null
    },
    documents: readyDocs.map((doc) => ({
      id: doc.id,
      name: doc.name,
      docType: parseDocumentType(doc.doc_type),
      effectiveDate: typeof doc.effective_date === "string" ? doc.effective_date : null,
      pageCount: extractDocumentPageCount(doc.metadata),
      publishedForResidents: Boolean(doc.published_for_residents)
    }))
  };
}

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!propertyIdSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Property not found." }, { status: 404 });
  }

  const context = await getAuthedContext();
  if (!context) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const access = await getPropertyAccess(context, id);
  if (!access) {
    return NextResponse.json({ error: "Property not found." }, { status: 404 });
  }
  if (!isManagerRole(access.role)) {
    return NextResponse.json(
      { error: "Only workspace owners and admins can manage the resident portal." },
      { status: 403 }
    );
  }

  const admin = createSupabaseAdminClient();
  const payload = await loadPortalSettingsPayload(
    admin,
    access.property.id,
    access.property.name,
    access.property.org_id
  );
  if (!payload) {
    return NextResponse.json({ error: "Could not load resident portal settings." }, { status: 500 });
  }

  return NextResponse.json(payload);
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!propertyIdSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Property not found." }, { status: 404 });
  }

  const context = await getAuthedContext();
  if (!context) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const parsed = portalSettingsPatchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid portal settings." },
      { status: 400 }
    );
  }

  const access = await getPropertyAccess(context, id);
  if (!access) {
    return NextResponse.json({ error: "Property not found." }, { status: 404 });
  }
  if (!isManagerRole(access.role)) {
    return NextResponse.json(
      { error: "Only workspace owners and admins can manage the resident portal." },
      { status: 403 }
    );
  }

  const admin = createSupabaseAdminClient();
  const [workspaceAccess, existingResult] = await Promise.all([
    getWorkspaceAccess(admin, access.property.org_id),
    admin
      .from("properties")
      .select(PROPERTY_PORTAL_SELECT)
      .eq("id", access.property.id)
      .eq("org_id", access.property.org_id)
      .maybeSingle()
  ]);

  if (existingResult.error || !existingResult.data) {
    return NextResponse.json({ error: "Property not found." }, { status: 404 });
  }

  const existing = existingResult.data as unknown as PortalPropertyRow;
  const canHideBranding = canHidePortalBranding(workspaceAccess.access);

  const nextSlug =
    parsed.data.slug !== undefined ? parsed.data.slug : (existing.resident_portal_slug ?? null);
  const nextEnabled =
    parsed.data.enabled !== undefined ? parsed.data.enabled : Boolean(existing.resident_portal_enabled);

  if (nextEnabled && !nextSlug) {
    return NextResponse.json(
      { error: "Choose a portal link slug before enabling the resident portal." },
      { status: 400 }
    );
  }

  const updatePatch: Record<string, unknown> = {};
  if (parsed.data.enabled !== undefined) {
    updatePatch.resident_portal_enabled = parsed.data.enabled;
  }
  if (parsed.data.slug !== undefined) {
    updatePatch.resident_portal_slug = parsed.data.slug;
  }
  if (parsed.data.clearPasscode) {
    updatePatch.resident_portal_passcode_hash = null;
  } else if (parsed.data.passcode !== undefined) {
    updatePatch.resident_portal_passcode_hash = hashPortalPasscode(parsed.data.passcode);
  }
  if (parsed.data.brandColor !== undefined) {
    updatePatch.resident_portal_brand_color = parsed.data.brandColor;
  }
  if (parsed.data.welcome !== undefined) {
    updatePatch.resident_portal_welcome = parsed.data.welcome;
  }
  if (parsed.data.showBranding !== undefined) {
    // Only Firm and Scale plans may hide HOA Bud branding; force true on all other plans.
    updatePatch.resident_portal_show_branding = canHideBranding ? parsed.data.showBranding : true;
  } else if (!canHideBranding && existing.resident_portal_show_branding === false) {
    updatePatch.resident_portal_show_branding = true;
  }

  if (Object.keys(updatePatch).length > 0) {
    const { error: updateError } = await admin
      .from("properties")
      .update(updatePatch as never)
      .eq("id", access.property.id)
      .eq("org_id", access.property.org_id);

    if (updateError) {
      if (updateError.code === "23505") {
        return NextResponse.json(
          { error: "That portal link slug is already taken. Try another one." },
          { status: 409 }
        );
      }
      console.error("[properties/portal] update failed", updateError);
      return NextResponse.json({ error: "Could not save resident portal settings." }, { status: 500 });
    }
  }

  if (existing.resident_portal_slug) {
    revalidatePath(`/c/${existing.resident_portal_slug}`);
  }
  if (nextSlug && nextSlug !== existing.resident_portal_slug) {
    revalidatePath(`/c/${nextSlug}`);
  }

  const payload = await loadPortalSettingsPayload(
    admin,
    access.property.id,
    access.property.name,
    access.property.org_id
  );
  if (!payload) {
    return NextResponse.json({ error: "Saved, but could not reload portal settings." }, { status: 500 });
  }

  return NextResponse.json(payload);
}
