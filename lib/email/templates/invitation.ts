import type { InvitationEmail } from "@/lib/email";

const ROLE_DESCRIPTIONS: Record<InvitationEmail["role"], string> = {
  admin: "As an admin you can manage communities, documents, invitations and billing.",
  member: "As a member you can read the governing documents and ask HOA Bud questions about them."
};

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function article(role: InvitationEmail["role"]) {
  return role === "admin" ? "an admin" : "a member";
}

export function invitationSubject(email: InvitationEmail) {
  return `You're invited to join ${email.workspaceName} on HOA Bud`;
}

/** Plain-text alternative (also what most spam filters read first). */
export function invitationText(email: InvitationEmail) {
  const inviter = email.inviterEmail ? `${email.inviterEmail} invited you` : "You've been invited";
  return [
    `${inviter} to join ${email.workspaceName} on HOA Bud as ${article(email.role)}.`,
    "",
    ROLE_DESCRIPTIONS[email.role],
    "",
    "Accept the invitation:",
    email.acceptUrl,
    "",
    "Sign in or create an account with this email address to accept. The invitation expires in 14 days.",
    "If you weren't expecting this, you can ignore this email.",
    "",
    "HOA Bud: answers from your community's governing documents, cited to the page."
  ].join("\n");
}

/**
 * Table-based, inline-styled HTML so it renders consistently in Gmail, Outlook
 * and Apple Mail. Colors are fixed (email clients ignore CSS variables).
 */
export function invitationHtml(email: InvitationEmail) {
  const workspace = escapeHtml(email.workspaceName);
  const acceptUrl = escapeHtml(email.acceptUrl);
  const origin = (() => {
    try {
      return new URL(email.acceptUrl).origin;
    } catch {
      return "";
    }
  })();
  const logoUrl = escapeHtml(`${origin}/assets/hoa-bud-logo.png`);
  const inviter = email.inviterEmail
    ? `<strong style="color:#14213d;">${escapeHtml(email.inviterEmail)}</strong> invited you`
    : "You've been invited";
  const preheader = escapeHtml(`Join ${email.workspaceName} on HOA Bud as ${article(email.role)}.`);

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light only">
<title>${escapeHtml(invitationSubject(email))}</title>
</head>
<body style="margin:0;padding:0;background-color:#f6f8fb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#14213d;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${preheader}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f6f8fb;">
  <tr>
    <td align="center" style="padding:40px 16px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px;">
        <tr>
          <td style="padding:0 4px 20px;">
            <table role="presentation" cellpadding="0" cellspacing="0" border="0">
              <tr>
                <td style="vertical-align:middle;padding-right:10px;"><img src="${logoUrl}" width="32" height="32" alt="" style="display:block;border:0;border-radius:8px;"></td>
                <td style="vertical-align:middle;font-size:16px;font-weight:600;color:#14213d;">HOA Bud</td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td style="background-color:#ffffff;border:1px solid #dbe5ee;border-radius:12px;padding:32px;">
            <p style="margin:0 0 8px;font-size:13px;color:#64748b;">Workspace invitation</p>
            <h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;font-weight:600;color:#14213d;">Join ${workspace} on HOA Bud</h1>
            <p style="margin:0 0 12px;font-size:15px;line-height:1.6;color:#334155;">${inviter} to join <strong style="color:#14213d;">${workspace}</strong> as ${article(email.role)}.</p>
            <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#334155;">${escapeHtml(ROLE_DESCRIPTIONS[email.role])}</p>
            <table role="presentation" cellpadding="0" cellspacing="0" border="0">
              <tr>
                <td style="border-radius:8px;background-color:#1d79a7;">
                  <a href="${acceptUrl}" target="_blank" style="display:inline-block;padding:12px 22px;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:8px;">Accept invitation</a>
                </td>
              </tr>
            </table>
            <p style="margin:24px 0 6px;font-size:13px;line-height:1.6;color:#64748b;">Or paste this link into your browser:</p>
            <p style="margin:0;font-size:13px;line-height:1.5;word-break:break-all;"><a href="${acceptUrl}" target="_blank" style="color:#1d79a7;text-decoration:underline;">${acceptUrl}</a></p>
            <hr style="border:0;border-top:1px solid #e2e8f0;margin:24px 0;">
            <p style="margin:0;font-size:13px;line-height:1.6;color:#64748b;">Sign in or create an account with this email address to accept. The invitation expires in 14 days. If you weren't expecting it, you can ignore this email.</p>
          </td>
        </tr>
        <tr>
          <td style="padding:20px 4px 0;font-size:12px;line-height:1.6;color:#94a3b8;">HOA Bud: answers from your community's governing documents, cited to the page.</td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</body>
</html>`;
}
