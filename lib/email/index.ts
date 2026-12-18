import "server-only";
import { Resend } from "resend";
import { invitationHtml, invitationSubject, invitationText } from "@/lib/email/templates/invitation";
import {
  inquiryReplyHtml,
  inquiryReplyText,
  sanitizeEmailSubject,
  type InquiryReplyEmail
} from "@/lib/email/templates/inquiry-reply";

/**
 * Transactional email via Resend (https://resend.com).
 * Needs RESEND_API_KEY and EMAIL_FROM (an address on a domain verified in
 * Resend, e.g. `HOA Bud <notifications@yourdomain.com>`). When either is
 * missing every send is a no-op that reports why, so local dev keeps working.
 * Auth emails (confirm sign-up, reset password, …) are sent by Supabase Auth
 * through Resend SMTP instead; see docs/EMAIL.md.
 */

export type SendResult = { sent: true } | { sent: false; reason: string };

export type InvitationEmail = {
  to: string;
  workspaceName: string;
  inviterEmail: string | null;
  role: "admin" | "member";
  /** Absolute URL of the accept page, e.g. https://app.example.com/invite/<id> */
  acceptUrl: string;
};

type EmailConfig = { apiKey: string; from: string };

function emailConfig(): EmailConfig | { reason: string } {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim();
  if (!apiKey) return { reason: "Email is not configured (RESEND_API_KEY)." };
  if (!from) return { reason: "Email is not configured (EMAIL_FROM)." };
  return { apiKey, from };
}

let client: { apiKey: string; resend: Resend } | null = null;

function resendClient(apiKey: string) {
  if (!client || client.apiKey !== apiKey) client = { apiKey, resend: new Resend(apiKey) };
  return client.resend;
}

export async function sendInvitationEmail(email: InvitationEmail): Promise<SendResult> {
  const config = emailConfig();
  if ("reason" in config) return { sent: false, reason: config.reason };

  try {
    const { error } = await resendClient(config.apiKey).emails.send({
      from: config.from,
      to: email.to,
      subject: invitationSubject(email),
      html: invitationHtml(email),
      text: invitationText(email),
      ...(email.inviterEmail ? { replyTo: email.inviterEmail } : {}),
      tags: [{ name: "category", value: "invitation" }]
    });

    if (error) {
      console.error("[email] Resend rejected the invitation email:", error.name, error.message);
      return { sent: false, reason: error.message || "The email provider rejected the message." };
    }
    return { sent: true };
  } catch (error) {
    console.error("[email] Could not reach Resend:", error);
    return { sent: false, reason: "Could not reach the email provider." };
  }
}

export function isTransactionalEmailConfigured(): boolean {
  return !("reason" in emailConfig());
}

export type { InquiryReplyEmail };

export async function sendInquiryReplyEmail(email: InquiryReplyEmail): Promise<SendResult> {
  const config = emailConfig();
  if ("reason" in config) return { sent: false, reason: config.reason };

  try {
    const { error } = await resendClient(config.apiKey).emails.send({
      from: config.from,
      to: email.to,
      subject: sanitizeEmailSubject(email.subject),
      html: inquiryReplyHtml(email),
      text: inquiryReplyText(email),
      ...(email.replyTo ? { replyTo: email.replyTo } : {}),
      tags: [{ name: "category", value: "inquiry_reply" }]
    });

    if (error) {
      console.error("[email] Resend rejected the inquiry reply email:", error.name, error.message);
      return { sent: false, reason: error.message || "The email provider rejected the message." };
    }
    return { sent: true };
  } catch (error) {
    console.error("[email] Could not reach Resend:", error);
    return { sent: false, reason: "Could not reach the email provider." };
  }
}
