import type { Metadata } from "next";
import Link from "next/link";
import { AUTH_ERROR_MESSAGES, safeRedirectPath } from "@/app/auth/safe-redirect";
import { AuthShell } from "@/components/auth/auth-shell";
import { FormAlert } from "@/components/auth/form-alert";
import { LoginForm } from "@/components/auth/login-form";
import { hasSupabaseConfig } from "@/lib/env";

export const metadata: Metadata = { title: "Sign in · HOA Bud" };

type LoginPageProps = {
  searchParams: Promise<{ next?: string; error?: string }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const next = safeRedirectPath(params.next);
  const notice = params.error ? (AUTH_ERROR_MESSAGES[params.error] ?? null) : null;
  const signupHref = next === "/chat" ? "/signup" : `/signup?next=${encodeURIComponent(next)}`;

  return (
    <AuthShell
      title="Sign in to HOA Bud"
      description="Welcome back. Pick up where you left off with your communities."
      quote={["“Where does it say that?”", "I'll show you the page."]}
      footer={
        <>
          Don&apos;t have an account?{" "}
          <Link href={signupHref} className="font-extrabold text-foreground underline decoration-2 underline-offset-3">
            Create one
          </Link>
        </>
      }
    >
      {!hasSupabaseConfig() ? (
        <FormAlert variant="info">
          Supabase is not configured. Copy the values from <code>.env.example</code> into{" "}
          <code>.env.local</code> to enable sign-in.
        </FormAlert>
      ) : null}
      <LoginForm next={next} notice={notice} />
    </AuthShell>
  );
}
