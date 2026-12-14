import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";
import { FormAlert } from "@/components/auth/form-alert";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Choose a new password · HOA Bud" };

export default async function ResetPasswordPage() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <AuthShell title="Reset link expired" description="Password reset links work once and expire after an hour.">
        <FormAlert variant="info">Request a new link and open it on this device to choose a new password.</FormAlert>
        <Button asChild size="lg" className="w-full">
          <Link href="/forgot-password">Request a new link</Link>
        </Button>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Choose a new password"
      description={
        <>
          For <span className="font-medium text-foreground">{user.email}</span>. You&apos;ll stay signed in after
          saving.
        </>
      }
    >
      <ResetPasswordForm />
    </AuthShell>
  );
}
