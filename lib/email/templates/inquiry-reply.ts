import { formatCitationChipLabel, type InboxCitation } from "@/lib/inbox/types";

export type InquiryReplyEmail = {
  to: string;
  communityName: string;
  subject: string;
  body: string;
  citations?: InboxCitation[];
  replyTo?: string | null;
};

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Prevents CRLF header injection in email subjects. */
export function sanitizeEmailSubject(subject: string): string {
  return subject.replace(/[\r\n]+/g, " ").trim().slice(0, 240);
}

export function inquiryReplyText(email: InquiryReplyEmail): string {
  const citationLines = email.citations?.length
    ? `\n\nReferenced documents:\n${email.citations
        .map((citation) => `- ${formatCitationChipLabel(citation)}`)
        .join("\n")}`
    : "";

  return `${email.body.trim()}${citationLines}\n\n—\nSent by ${email.communityName} (reviewed and approved before sending).`;
}

/**
 * Clean inline-styled HTML reply using Bold Buddy colors (cream/ink/blue, no red).
 */
export function inquiryReplyHtml(email: InquiryReplyEmail): string {
  const safeCommunity = escapeHtml(email.communityName);
  const safeSubject = escapeHtml(sanitizeEmailSubject(email.subject));
  const safeParagraphs = email.body
    .trim()
    .split(/\n{2,}/)
    .map((paragraph) => {
      const lines = escapeHtml(paragraph).replace(/\n/g, "<br>");
      return `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#152232;">${lines}</p>`;
    })
    .join("");

  const citationsHtml = email.citations?.length
    ? `<div style="margin-top:20px;padding:14px 16px;background-color:#f2efe8;border:2px solid #152232;border-radius:8px;">
        <p style="margin:0 0 8px;font-size:12px;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;color:#152232;">Referenced documents</p>
        <ul style="margin:0;padding-left:18px;font-size:13px;line-height:1.5;color:#152232;">
          ${email.citations
            .map((citation) => `<li>${escapeHtml(formatCitationChipLabel(citation))}</li>`)
            .join("")}
        </ul>
      </div>`
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light only">
<title>${safeSubject}</title>
</head>
<body style="margin:0;padding:0;background-color:#faf8f4;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#152232;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#faf8f4;">
  <tr>
    <td align="center" style="padding:32px 16px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:580px;">
        <tr>
          <td style="background-color:#fffdf9;border:3px solid #152232;border-radius:8px;padding:28px;">
            <p style="margin:0 0 18px;font-size:13px;font-weight:800;color:#1b6b93;">${safeCommunity}</p>
            ${safeParagraphs}
            ${citationsHtml}
            <hr style="border:0;border-top:2px solid #f2efe8;margin:24px 0 14px;">
            <p style="margin:0;font-size:12px;line-height:1.5;color:#475569;">This message was reviewed and approved by ${safeCommunity}'s management team before sending.</p>
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</body>
</html>`;
}
