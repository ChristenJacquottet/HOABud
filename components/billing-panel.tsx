"use client";

import { useState, useTransition } from "react";
import { CreditCard } from "lucide-react";

type BillingPanelProps = {
  orgId: string;
  orgName: string;
  status: string | null;
  currentPeriodEnd: string | null;
  hasStripeCustomer: boolean;
  isConfigured: boolean;
  usage: {
    plan: "free" | "paid";
    documents: number;
    maxDocuments: number;
    questionsThisMonth: number;
    monthlyQuestions: number;
  } | null;
};

async function startBillingFlow(endpoint: string, orgId: string) {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ orgId })
  });

  const payload = (await response.json()) as { url?: string; error?: string };
  if (!response.ok || !payload.url) {
    throw new Error(payload.error ?? "Billing request failed.");
  }

  window.location.assign(payload.url);
}

export function BillingPanel({
  orgId,
  orgName,
  status,
  currentPeriodEnd,
  hasStripeCustomer,
  isConfigured,
  usage
}: BillingPanelProps) {
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const isProvisioned = status === "active" || status === "trialing";
  const actionLabel = hasStripeCustomer ? "Manage billing" : "Start subscription";
  const endpoint = hasStripeCustomer ? "/api/billing/portal" : "/api/billing/checkout";

  return (
    <div className="billing-panel">
      <div>
        <div className="billing-title">
          <CreditCard size={20} aria-hidden="true" />
          <h2>Billing</h2>
        </div>
        <p className="muted">
          {orgName} is on the {isProvisioned ? "paid" : "free"} plan.
        </p>
        {usage ? (
          <p className="muted">
            {usage.documents} of {usage.maxDocuments} documents · {usage.questionsThisMonth} of{" "}
            {usage.monthlyQuestions} questions this month
          </p>
        ) : null}
      </div>

      <div className="billing-summary">
        <span className={`status-pill ${isProvisioned ? "ready" : "processing"}`}>
          {status ?? "not configured"}
        </span>
        {currentPeriodEnd ? (
          <span className="muted">
            Renews {new Date(currentPeriodEnd).toLocaleDateString()}
          </span>
        ) : null}
      </div>

      <button
        className="button"
        disabled={!isConfigured || isPending}
        onClick={() => {
          setMessage(null);
          startTransition(async () => {
            try {
              await startBillingFlow(endpoint, orgId);
            } catch (error) {
              setMessage(error instanceof Error ? error.message : "Billing request failed.");
            }
          });
        }}
        type="button"
      >
        {isPending ? "Opening..." : actionLabel}
      </button>

      {!isConfigured ? (
        <div className="notice warning">Stripe is not configured for this environment.</div>
      ) : null}
      {message ? <div className="notice danger">{message}</div> : null}
    </div>
  );
}
