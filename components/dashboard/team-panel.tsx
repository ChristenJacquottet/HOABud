import { UserPlus, Users } from "lucide-react";
import { inviteMember, removeMember, revokeInvitation, updateMemberRole } from "@/app/dashboard/actions";
import type { OrgRole } from "@/lib/auth/access";
import type { PendingInvitation, TeamMember } from "@/lib/dashboard/data";

function canRemove(actorRole: OrgRole | null, target: TeamMember) {
  if (target.role === "owner") return false;
  if (actorRole === "owner") return true;
  return actorRole === "admin" && target.role === "member";
}

export function TeamPanel({
  orgId,
  orgName,
  currentUserId,
  activeRole,
  members,
  pendingInvitations
}: {
  orgId: string;
  orgName: string;
  currentUserId: string;
  activeRole: OrgRole | null;
  members: TeamMember[];
  pendingInvitations: PendingInvitation[];
}) {
  const canManage = activeRole === "owner" || activeRole === "admin";

  return (
    <div className="panel">
      <div className="panel-header">
        <div>
          <h2>Team access</h2>
          <p className="muted">
            Members of {orgName}. Owners change roles; owners and admins invite and remove people.
          </p>
        </div>
        <Users size={22} aria-hidden="true" />
      </div>

      <table className="table">
        <thead>
          <tr>
            <th>Member</th>
            <th>Role</th>
            <th>Joined</th>
            {canManage ? <th>Manage</th> : null}
          </tr>
        </thead>
        <tbody>
          {members.map((member) => (
            <tr key={member.userId}>
              <td>
                {member.displayName ? (
                  <>
                    <strong>{member.displayName}</strong>
                    <div className="muted">{member.email}</div>
                  </>
                ) : (
                  member.email
                )}
              </td>
              <td>
                <span className={`role-badge ${member.role}`}>{member.role}</span>
              </td>
              <td>{new Date(member.createdAt).toLocaleDateString()}</td>
              {canManage ? (
                <td>
                  <div className="inline-form">
                    {activeRole === "owner" && member.role !== "owner" ? (
                      <form className="inline-form" action={updateMemberRole}>
                        <input name="orgId" type="hidden" value={orgId} />
                        <input name="userId" type="hidden" value={member.userId} />
                        <select name="role" defaultValue={member.role} aria-label={`Role for ${member.email}`}>
                          <option value="admin">admin</option>
                          <option value="member">member</option>
                        </select>
                        <button className="button secondary" type="submit">
                          Save
                        </button>
                      </form>
                    ) : null}
                    {member.userId !== currentUserId && canRemove(activeRole, member) ? (
                      <form action={removeMember}>
                        <input name="orgId" type="hidden" value={orgId} />
                        <input name="userId" type="hidden" value={member.userId} />
                        <button className="button ghost" type="submit">
                          Remove
                        </button>
                      </form>
                    ) : null}
                  </div>
                </td>
              ) : null}
            </tr>
          ))}
        </tbody>
      </table>

      {canManage ? (
        <div className="team-invite">
          <form className="inline-form invite-form" action={inviteMember}>
            <input name="orgId" type="hidden" value={orgId} />
            <div className="field">
              <label htmlFor="invite-email">Invite email</label>
              <input id="invite-email" name="email" placeholder="manager@example.com" type="email" required />
            </div>
            <div className="field">
              <label htmlFor="invite-role">Role</label>
              <select id="invite-role" name="role" defaultValue="member">
                <option value="member">member</option>
                <option value="admin">admin</option>
              </select>
            </div>
            <button className="button" type="submit">
              <UserPlus size={18} aria-hidden="true" />
              Invite
            </button>
          </form>

          {pendingInvitations.length ? (
            <div className="pending-invites">
              <strong>Pending invitations</strong>
              {pendingInvitations.map((invitation) => (
                <div className="pending-invite" key={invitation.id}>
                  <span>{invitation.email}</span>
                  <span className="role-badge">{invitation.role}</span>
                  <span className="muted">Expires {new Date(invitation.expiresAt).toLocaleDateString()}</span>
                  <form action={revokeInvitation}>
                    <input name="orgId" type="hidden" value={orgId} />
                    <input name="invitationId" type="hidden" value={invitation.id} />
                    <button className="button ghost" type="submit">
                      Revoke
                    </button>
                  </form>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
