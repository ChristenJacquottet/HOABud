import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  accountDeleteSchema,
  dataDeletionRequestSchema,
  formatDeletionReference,
  planAccountDeletion
} from "../lib/legal/data-deletion.ts";

describe("dataDeletionRequestSchema", () => {
  it("normalizes email and accepts valid Facebook Login deletion requests", () => {
    const result = dataDeletionRequestSchema.safeParse({
      email: "  BoardMember@Example.COM ",
      scope: "facebook_login",
      workspaceName: " Arbor Creek HOA ",
      details: "Removed app in Facebook settings, please delete my account.",
      website: ""
    });
    assert.equal(result.success, true);
    if (result.success) {
      assert.equal(result.data.email, "boardmember@example.com");
      assert.equal(result.data.scope, "facebook_login");
      assert.equal(result.data.workspaceName, "Arbor Creek HOA");
    }
  });

  it("rejects invalid emails and unknown scopes", () => {
    assert.equal(
      dataDeletionRequestSchema.safeParse({ email: "not-an-email", scope: "account" }).success,
      false
    );
    assert.equal(
      dataDeletionRequestSchema.safeParse({ email: "user@example.com", scope: "everything" }).success,
      false
    );
  });
});

describe("accountDeleteSchema and formatDeletionReference", () => {
  it("requires exact DELETE confirmation phrase", () => {
    assert.equal(accountDeleteSchema.safeParse({ confirmPhrase: "DELETE" }).success, true);
    assert.equal(accountDeleteSchema.safeParse({ confirmPhrase: "delete" }).success, false);
    assert.equal(accountDeleteSchema.safeParse({ confirmPhrase: "" }).success, false);
  });

  it("formats uppercase DEL-XXXXXXXX tracking references", () => {
    assert.equal(formatDeletionReference("a1b2c3d4ff"), "DEL-A1B2C3D4");
  });
});

describe("planAccountDeletion", () => {
  it("allows deleting solo workspaces and leaving shared workspaces when not sole owner", () => {
    const plan = planAccountDeletion([
      {
        orgId: "org-solo",
        orgName: "My Trial Workspace",
        role: "owner",
        totalMembers: 1,
        ownerCount: 1,
        hasActiveSubscription: false
      },
      {
        orgId: "org-shared",
        orgName: "Oakridge HOA",
        role: "member",
        totalMembers: 4,
        ownerCount: 1,
        hasActiveSubscription: true
      }
    ]);

    assert.equal(plan.allowed, true);
    if (plan.allowed) {
      assert.deepEqual(plan.soloOrgIdsToDelete, ["org-solo"]);
      assert.deepEqual(plan.sharedOrgIdsToLeave, ["org-shared"]);
    }
  });

  it("blocks self-deletion when the user is the sole owner of a shared workspace", () => {
    const plan = planAccountDeletion([
      {
        orgId: "org-shared-owner",
        orgName: "Arbor Creek Management",
        role: "owner",
        totalMembers: 3,
        ownerCount: 1,
        hasActiveSubscription: false
      }
    ]);

    assert.equal(plan.allowed, false);
    if (!plan.allowed) {
      assert.equal(plan.blockingOrgs[0]?.blocker, "sole_owner_shared_org");
      assert.match(plan.reason, /Arbor Creek Management/);
    }
  });

  it("blocks self-deletion when a solo workspace still has an active paid subscription", () => {
    const plan = planAccountDeletion([
      {
        orgId: "org-paid",
        orgName: "Paid Solo HOA",
        role: "owner",
        totalMembers: 1,
        ownerCount: 1,
        hasActiveSubscription: true
      }
    ]);

    assert.equal(plan.allowed, false);
    if (!plan.allowed) {
      assert.equal(plan.blockingOrgs[0]?.blocker, "active_subscription");
      assert.match(plan.reason, /Settings → Billing/);
    }
  });
});
