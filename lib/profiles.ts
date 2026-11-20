import type { User } from "@supabase/supabase-js";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

function displayNameFromUser(user: User) {
  const metadata = user.user_metadata ?? {};
  const fullName = metadata.full_name ?? metadata.name;
  return typeof fullName === "string" && fullName.trim() ? fullName.trim() : null;
}

export async function ensureUserProfile(user: User) {
  if (!user.email) {
    return;
  }

  const admin = createSupabaseAdminClient();
  await admin.from("profiles").upsert(
    {
      id: user.id,
      email: user.email.toLowerCase(),
      display_name: displayNameFromUser(user)
    },
    { onConflict: "id" }
  );
}
