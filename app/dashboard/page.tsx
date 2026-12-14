import { redirect } from "next/navigation";

/** The old single-page dashboard was replaced by the chat-first app shell. */
export default async function DashboardRedirect({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  redirect(q ? `/chat?q=${encodeURIComponent(q)}` : "/chat");
}
