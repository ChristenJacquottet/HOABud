import type { OrgRole } from "@/lib/auth/access";
import type { BillingInterval, PaidPlanId, PlanId, PlanLimits, Usage } from "@/lib/billing/plans";

export const SETTINGS_TABS = ["general", "communities", "team", "billing", "portal"] as const;
export type SettingsTab = (typeof SETTINGS_TABS)[number];

export function isSettingsTab(value: unknown): value is SettingsTab {
  return typeof value === "string" && (SETTINGS_TABS as readonly string[]).includes(value);
}

export type SettingsWorkspace = { id: string; name: string; role: OrgRole };

export type SettingsCommunity = {
  id: string;
  name: string;
  location: string | null;
  contactEmail: string | null;
  archived: boolean;
  documentCount: number;
  createdAt: string;
};

export type SettingsMember = {
  userId: string;
  email: string;
  displayName: string | null;
  role: OrgRole;
  joinedAt: string;
};

export type SettingsInvitation = {
  id: string;
  email: string;
  role: "admin" | "member";
  expiresAt: string;
  expired: boolean;
  inviteUrl: string;
};

export type SettingsBilling = {
  /** "trial": in the free trial; "subscribed": paid plan; "expired": trial over, read-only. */
  state: "trial" | "subscribed" | "expired";
  planId: PlanId | null;
  planName: string;
  interval: BillingInterval | null;
  status: string | null;
  trialDaysLeft: number | null;
  trialEndsAt: string | null;
  hasStripeCustomer: boolean;
  currentPeriodEnd: string | null;
  stripeConfigured: boolean;
  /** Which self-serve plan/interval combinations have a Stripe price configured. */
  checkoutAvailable: Record<PaidPlanId, Record<BillingInterval, boolean>>;
  usage: Usage;
  limits: PlanLimits;
};
