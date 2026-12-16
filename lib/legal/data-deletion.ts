import { z } from "zod";

export const DATA_DELETION_SCOPES = ["account", "facebook_login", "workspace", "other"] as const;
export type DataDeletionScope = (typeof DATA_DELETION_SCOPES)[number];

export const DATA_DELETION_SCOPE_LABELS: Record<DataDeletionScope, string> = {
  account: "Delete my HOA Bud account and personal data",
  facebook_login: "Delete data linked to my Facebook Login",
  workspace: "Delete an entire HOA workspace and its documents",
  other: "Other privacy or data deletion request"
};

export const dataDeletionRequestSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Enter the email address associated with your HOA Bud account.")
    .max(254, "Email address is too long."),
  scope: z.enum(DATA_DELETION_SCOPES, {
    message: "Choose what you would like deleted."
  }),
  workspaceName: z
    .string()
    .trim()
    .max(160, "Workspace or community name must be 160 characters or fewer.")
    .optional()
    .transform((value) => (value ? value : null)),
  details: z
    .string()
    .trim()
    .max(2000, "Additional details must be 2,000 characters or fewer.")
    .optional()
    .transform((value) => (value ? value : null)),
  /** Hidden honeypot field; legitimate submissions always leave it empty. */
  website: z
    .string()
    .optional()
    .default("")
});

export const accountDeleteSchema = z.object({
  confirmPhrase: z
    .string()
    .trim()
    .refine((value) => value === "DELETE", 'Type "DELETE" to confirm account deletion.')
});

export function formatDeletionReference(hexBytes: string) {
  return `DEL-${hexBytes.slice(0, 8).toUpperCase()}`;
}

export type OrgMembershipSummary = {
  orgId: string;
  orgName: string;
  role: "owner" | "admin" | "member";
  totalMembers: number;
  ownerCount: number;
  hasActiveSubscription: boolean;
};

export type AccountDeletionPlan =
  | {
      allowed: false;
      reason: string;
      blockingOrgs: { orgId: string; orgName: string; blocker: "sole_owner_shared_org" | "active_subscription" }[];
    }
  | {
      allowed: true;
      soloOrgIdsToDelete: string[];
      sharedOrgIdsToLeave: string[];
    };

/**
 * Computes which workspaces can be deleted with a user's account versus which
 * block self-service deletion (sole owner of a multi-member workspace, or a
 * solo workspace that still has an active paid subscription).
 */
export function planAccountDeletion(memberships: OrgMembershipSummary[]): AccountDeletionPlan {
  const blockingOrgs: { orgId: string; orgName: string; blocker: "sole_owner_shared_org" | "active_subscription" }[] =
    [];
  const soloOrgIdsToDelete: string[] = [];
  const sharedOrgIdsToLeave: string[] = [];

  for (const membership of memberships) {
    if (membership.totalMembers <= 1) {
      if (membership.hasActiveSubscription) {
        blockingOrgs.push({
          orgId: membership.orgId,
          orgName: membership.orgName,
          blocker: "active_subscription"
        });
      } else {
        soloOrgIdsToDelete.push(membership.orgId);
      }
      continue;
    }

    if (membership.role === "owner" && membership.ownerCount <= 1) {
      blockingOrgs.push({
        orgId: membership.orgId,
        orgName: membership.orgName,
        blocker: "sole_owner_shared_org"
      });
      continue;
    }

    sharedOrgIdsToLeave.push(membership.orgId);
  }

  if (blockingOrgs.length > 0) {
    const first = blockingOrgs[0];
    const reason =
      first.blocker === "active_subscription"
        ? `Cancel the active subscription for "${first.orgName}" in Settings → Billing before deleting your account so you are not billed further.`
        : `You are the only owner of "${first.orgName}", which still has other team members. Promote another owner or remove teammates in Settings → Team before deleting your account, or submit a request on the Data Deletion page.`;
    return { allowed: false, reason, blockingOrgs };
  }

  return { allowed: true, soloOrgIdsToDelete, sharedOrgIdsToLeave };
}
