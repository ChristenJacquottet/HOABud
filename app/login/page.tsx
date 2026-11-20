import Link from "next/link";
import { Logo } from "@/components/logo";
import { hasSupabaseConfig } from "@/lib/env";
import { signIn, signUp } from "./actions";

type LoginPageProps = {
  searchParams: Promise<{
    message?: string;
    next?: string;
  }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const next =
    params.next?.startsWith("/") && !params.next.startsWith("//") ? params.next : "/dashboard";

  return (
    <main className="auth-shell">
      <div className="container">
        <nav className="top-nav" aria-label="Authentication navigation">
          <Logo />
          <Link className="button secondary" href="/">
            Back to site
          </Link>
        </nav>
      </div>

      <section className="auth-panel">
        <div className="section-heading">
          <div className="eyebrow">Manager access</div>
          <h1>Sign in to HOA Bud</h1>
          <p>
            Access your property dashboard, document index, and assistant
            conversations.
          </p>
        </div>

        {!hasSupabaseConfig() ? (
          <div className="notice warning">
            Supabase environment variables are not configured. Add values from
            `.env.example` to enable authentication locally.
          </div>
        ) : null}

        {params.message ? <div className="notice">{params.message}</div> : null}

        <form className="form-stack" action={signIn}>
          <input type="hidden" name="next" value={next} />
          <div className="field">
            <label htmlFor="email">Email</label>
            <input id="email" name="email" type="email" autoComplete="email" required />
          </div>
          <div className="field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
          </div>
          <button className="button" type="submit">
            Sign in
          </button>
          <button className="button secondary" formAction={signUp} type="submit">
            Create account
          </button>
        </form>
      </section>
    </main>
  );
}
