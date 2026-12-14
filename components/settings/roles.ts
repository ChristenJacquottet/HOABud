import type { OrgRole } from "@/lib/auth/access";

export const ROLE_LABELS: Record<OrgRole, string> = {
  owner: "Owner",
  admin: "Admin",
  member: "Member"
};

export const ROLE_DESCRIPTIONS: Record<OrgRole, string> = {
  owner: "Full control: communities, documents, team roles, invitations and billing.",
  admin: "Manage communities, documents, invitations and billing. Can remove members.",
  member: "Read documents and ask questions."
};
