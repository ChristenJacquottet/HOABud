import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { safeRedirectPath } from "@/app/auth/safe-redirect";
import { AuthShell } from "@/components/auth/auth-shell";
import { SignupForm } from "@/components/auth/signup-form";
import { getCurrentUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Create account · HOA Bud" };

type SignupPageProps = {
  searchParams: Promise<{ next?: string }>;
};

export default async function SignupPage({ searchParams }: SignupPageProps) {
  const params = await searchParams;
  const next = safeRedirectPath(params.next);

  // Signed-in users have nothing to do here.
  if (await getCurrentUser()) redirect(next);

  const loginHref = next === "/chat" ? "/login" : `/login?next=${encodeURIComponent(next)}`;

  return (
    <AuthShell
      title="Create your account"
      description="Start your 14-day free trial. Upload your governing documents and get cited answers in minutes."
      quote={["14 days free.", "5 communities, 50 PDFs, 150 questions. No card."]}
      footer={
        <>
          Already have an account?{" "}
          <Link href={loginHref} className="font-extrabold text-foreground underline decoration-2 underline-offset-3">
            Sign in
          </Link>
        </>
      }
    >
      <SignupForm next={next} loginHref={loginHref} />
    </AuthShell>
  );
}
