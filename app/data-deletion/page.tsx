import type { Metadata } from "next";
import Link from "next/link";
import { DataDeletionForm } from "@/components/legal/data-deletion-form";
import { LegalPage, LegalSection } from "@/components/legal/legal-page";

export const metadata: Metadata = {
  title: "Data Deletion Instructions | HOA Bud",
  description:
    "How to delete your HOA Bud account, Facebook Login data, uploaded documents, or submit a data deletion request.",
  alternates: { canonical: "/data-deletion" }
};

export default function DataDeletionPage() {
  return (
    <LegalPage
      title="Data Deletion"
      summary="You can delete your own documents, chats, and HOA Bud account directly while signed in, or submit a deletion request below if you can no longer sign in (including after removing Facebook Login)."
    >
      <LegalSection id="what-data" title="1. What data HOA Bud stores">
        <p>When you sign in to HOA Bud (including with Facebook, Apple, Microsoft, Google, or email), we may store:</p>
        <ul>
          <li>
            <strong>Account and sign-in details:</strong> your name, email address, profile photo URL (if provided by
            your sign-in provider), and linked sign-in identities in our authentication database.
          </li>
          <li>
            <strong>Personal chat history and board items:</strong> questions you ask, cited answers, and board notes or
            tasks you save.
          </li>
          <li>
            <strong>Workspace and community data:</strong> workspace names, community details, uploaded PDFs,
            extracted text, search embeddings, cached page layouts, and team memberships or invitations.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="self-service" title="2. Delete your data yourself (immediate while signed in)" isKey>
        <p>If you can sign in to HOA Bud, you can remove data immediately without waiting for manual processing:</p>
        <ul>
          <li>
            <strong>Delete your entire account:</strong> open <Link href="/settings">Settings &rarr; General</Link> and
            choose <strong>Delete account</strong>. Confirming permanently deletes your HOA Bud authentication record,
            linked OAuth logins (including Facebook Login), profile, personal conversations, saved board items, and any
            workspace where you are the only member (including its uploaded PDFs and search index).
          </li>
          <li>
            <strong>Shared workspace safeguard:</strong> if you are the sole owner of a workspace that still has other
            team members, transfer ownership to another member or remove other members in{" "}
            <Link href="/settings?tab=team">Settings &rarr; Team</Link> first, or use the request form below so shared
            community records are not unexpectedly disrupted.
          </li>
          <li>
            <strong>Delete specific items:</strong> owners and admins can delete uploaded PDFs (along with extracted
            text, embeddings, and cached page layouts) from <Link href="/documents">Documents</Link>, and any member can
            delete individual conversations from the sidebar or saved board items from <Link href="/dashboard">Home</Link>
            .
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="facebook-login" title="3. Removing Facebook Login access">
        <p>If you signed in with Facebook and want to disconnect HOA Bud from your Facebook account:</p>
        <ol>
          <li>
            Open Facebook and go to <strong>Settings &amp; Privacy &rarr; Settings &rarr; Apps and Websites</strong>.
          </li>
          <li>
            Find <strong>HOA Bud</strong> and select <strong>Remove</strong>.
          </li>
        </ol>
        <p>
          <strong>Important:</strong> removing HOA Bud in Facebook revokes future Facebook sign-in permissions, but it
          does <strong>not</strong> automatically delete your existing HOA Bud account or workspace records. To delete
          your HOA Bud data as well, delete your account in <Link href="/settings">Settings &rarr; General</Link> before
          revoking access, or submit a request using the form below.
        </p>
      </LegalSection>

      <LegalSection id="request-form" title="4. Submit a data deletion request (no sign-in required)">
        <p>
          If you cannot sign in, already revoked Facebook Login access, or need help removing data from a shared
          workspace, submit a request below. Submitting records your request in HOA Bud&rsquo;s deletion queue and gives
          you a tracking reference code.
        </p>
        <p>
          Unauthenticated requests are reviewed manually after verifying account ownership; submitting this form does
          not trigger automatic deletion, and we do not promise an automated completion timeline for unverified
          submissions.
        </p>
        <DataDeletionForm />
      </LegalSection>

      <LegalSection id="retention-notes" title="5. Shared workspaces, backups, and legal records">
        <ul>
          <li>
            Documents and settings inside a shared workspace with other active members belong to that workspace unless a
            workspace owner deletes them or requests workspace deletion.
          </li>
          <li>
            After deletion, database and storage backups roll off automatically on our infrastructure provider&rsquo;s
            standard retention cycle.
          </li>
          <li>
            Where paid billing has occurred, certain billing or tax records may be retained if required by law or our
            payment processor.
          </li>
        </ul>
        <p>
          For full details on how we handle data, see our <Link href="/privacy">Privacy Policy</Link> and{" "}
          <Link href="/terms">Terms of Service</Link>.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
