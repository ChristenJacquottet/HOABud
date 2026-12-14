import type { OrgRole } from "@/lib/auth/access";

export const SETTINGS_TABS = ["general", "communities", "team", "billing"] as const;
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

type Limits = { maxDocuments: number; monthlyQuestions: number };

export type SettingsBilling = {
  plan: "free" | "paid";
  status: string | null;
  active: boolean;
  hasStripeCustomer: boolean;
  currentPeriodEnd: string | null;
  stripeConfigured: boolean;
  usage: { documents: number; questionsThisMonth: number };
  limits: Limits;
  plans: { free: Limits; starter: Limits };
};
