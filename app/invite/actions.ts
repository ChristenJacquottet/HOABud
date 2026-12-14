"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getAuthedContext } from "@/lib/auth/access";
import { checkAllowance } from "@/lib/billing/entitlements";
import { COMMUNITY_COOKIE, WORKSPACE_COOKIE } from "@/lib/app/context";
import { ensureUserProfile } from "@/lib/profiles";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";

export type ActionResult = { ok: true; message?: string } | { ok: false; error: string };

const COOKIE_OPTIONS = { httpOnly: true, sameSite: "lax" as const, path: "/", maxAge: 60 * 60 * 24 * 365 };
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Joins the workspace of a pending invitation addressed to the signed-in
 * user's confirmed email, makes it the active workspace and opens the chat.
 */
export async function acceptInvitation(invitationId: string): Promise<ActionResult> {
  if (typeof invitationId !== "string" || !UUID_PATTERN.test(invitationId)) {
    return { ok: false, error: "Invitation not found." };
  }

  const context = await getAuthedContext();
  if (!context) redirect(`/login?next=${encodeURIComponent(`/invite/${invitationId}`)}`);
  const { user } = context;
  await ensureUserProfile(user);

  // Invitations are matched by email, so the address must be verified.
  if (!user.email_confirmed_at) {
    return { ok: false, error: "Confirm your email address before accepting invitations." };
  }
  const email = (user.email ?? "").toLowerCase();

  const admin = createSupabaseAdminClient();
  const { data: invitation } = await admin
    .from("membership_invitations")
    .select("id, org_id, email, role, accepted_at, revoked_at, expires_at")
    .eq("id", invitationId)
    .maybeSingle();

  if (!invitation || invitation.email !== email) return { ok: false, error: "Invitation not found." };
  if (invitation.accepted_at || invitation.revoked_at) {
    return { ok: false, error: "This invitation is no longer active." };
  }
  if (new Date(invitation.expires_at).getTime() < Date.now()) {
    return { ok: false, error: "This invitation has expired. Ask for a new one." };
  }

  // The pending invitation already holds a seat, so joining adds none; this only
  // fails if the plan shrank below the team size. A workspace whose trial ended
  // stays read-only, but invited teammates can still join to view it.
  const allowance = await checkAllowance(admin, invitation.org_id, "seats", { adding: 0 });
  if (!allowance.ok && !allowance.trialEnded) {
    return { ok: false, error: "This workspace has no free seats. Ask an admin to upgrade the plan." };
  }

  const { error: memberError } = await admin
    .from("memberships")
    .upsert(
      { org_id: invitation.org_id, user_id: user.id, role: invitation.role },
      { onConflict: "org_id,user_id", ignoreDuplicates: true }
    );
  if (memberError) return { ok: false, error: "Could not join the workspace. Try again." };

  await admin
    .from("membership_invitations")
    .update({ accepted_by: user.id, accepted_at: new Date().toISOString() })
    .eq("id", invitation.id);

  const store = await cookies();
  store.set(WORKSPACE_COOKIE, invitation.org_id, COOKIE_OPTIONS);
  store.delete(COMMUNITY_COOKIE);

  revalidatePath("/", "layout");
  redirect("/chat");
}

/** Signs out and returns to sign-in, coming back to the invitation afterwards. */
export async function signOutToInvitation(invitationId: string) {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  const next = UUID_PATTERN.test(invitationId) ? `/invite/${invitationId}` : "/chat";
  redirect(`/login?next=${encodeURIComponent(next)}`);
}
