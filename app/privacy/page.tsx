// Template: have a licensed attorney review this policy and fill the [bracketed] placeholders before launch.
import type { Metadata } from "next";
import Link from "next/link";
import { CookiePreferencesButton } from "@/components/analytics/cookie-banner";
import { ContactLink, LegalPage, LegalSection } from "@/components/legal/legal-page";

export const metadata: Metadata = {
  title: "Privacy Policy | HOA Bud",
  description:
    "How HOA Bud collects, uses and protects your information and the HOA documents you upload, and which service providers help run it.",
  alternates: { canonical: "/privacy" }
};

const subprocessors = [
  { name: "Supabase", purpose: "Database, authentication and private file storage for uploaded documents" },
  { name: "Vercel", purpose: "Application hosting" },
  {
    name: "OpenAI",
    purpose:
      "Text embeddings for search and AI answer generation; also used to read scanned pages when our primary OCR provider is unavailable"
  },
  { name: "Mistral AI", purpose: "Optical character recognition (OCR) for scanned pages" },
  { name: "Stripe", purpose: "Subscription billing and payment processing" },
  { name: "Resend", purpose: "Transactional email such as invitations and password resets" },
  {
    name: "Sentry",
    purpose:
      "Error monitoring; configured to exclude request bodies, AI inputs and outputs, cookies, headers and user identity"
  },
  {
    name: "PostHog",
    purpose:
      "Optional, consent-based product analytics; disabled unless you opt in (and when Do Not Track is enabled) and configured to exclude document contents, questions, answers, citations, query tokens and personal identities"
  }
];

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      summary="HOA Bud processes the documents you upload so it can answer questions about them. We don't sell your information, we don't use your documents to train AI models, and you can delete your data."
    >
      <LegalSection id="who-we-are" title="1. Who we are">
        <p>
          This policy explains how HOA Bud (&ldquo;HOA Bud,&rdquo; &ldquo;we,&rdquo; &ldquo;us&rdquo;) handles
          information when you use HOA Bud at <a href="https://hoabud.com">hoabud.com</a> (the &ldquo;Service&rdquo;).
          It should be read together with our <Link href="/terms">Terms of Service</Link> and{" "}
          <Link href="/data-deletion">Data Deletion Instructions</Link>.
        </p>
        <p>
          For the documents and content a workspace uploads, the workspace (for example, a management company or
          association) decides what to upload and why, and HOA Bud processes that content on its behalf to provide
          the Service.
        </p>
      </LegalSection>

      <LegalSection id="what-we-collect" title="2. Information we collect">
        <ul>
          <li>
            <strong>Account information:</strong> your name, email address, profile photo URL (if provided by a social
            sign-in provider such as Facebook, Apple, Microsoft, or Google), password (stored hashed by our
            authentication provider when you use email/password), and role in a workspace.
          </li>
          <li>
            <strong>Workspace and community information:</strong> workspace and community names and details, team
            members and invitations.
          </li>
          <li>
            <strong>Documents you upload:</strong> the PDF files, the text we extract from them (including by OCR),
            and the numerical representations (&ldquo;embeddings&rdquo;) used to search them.
          </li>
          <li>
            <strong>Questions and answers:</strong> the questions you ask, the answers and citations generated, and
            your conversation history.
          </li>
          <li>
            <strong>Billing information:</strong> plan, billing status and the billing contact. Payments are handled
            by Stripe; <strong>we never see or store your full card number</strong>.
          </li>
          <li>
            <strong>Usage and technical data:</strong> log data such as IP address, browser type, pages visited,
            timestamps and usage counts (for example, questions asked per month, used to apply plan limits).
          </li>
          <li>
            <strong>Error reports:</strong> technical details about errors, collected through Sentry with request
            bodies, AI content and user identity excluded.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="personal-info-in-documents" title="3. Personal information inside HOA documents" isKey>
        <p>
          Governing documents, minutes and similar records can include owners&rsquo; names, lot numbers, addresses or
          other personal information. You control what you upload. Please upload only what you need to answer
          governance questions, and avoid unnecessary personal or sensitive information. We process this content only
          to provide the Service to your workspace.
        </p>
      </LegalSection>

      <LegalSection id="how-we-use" title="4. How we use information">
        <ul>
          <li>to provide the Service: extract and index your documents, answer questions and show citations;</li>
          <li>to manage accounts, workspaces, team access, plan limits and billing;</li>
          <li>to send service emails such as invitations, password resets and important account notices;</li>
          <li>to keep the Service secure, prevent abuse, and diagnose and fix errors;</li>
          <li>to understand aggregate, de-identified usage so we can improve the Service;</li>
          <li>to comply with legal obligations.</li>
        </ul>
        <p>
          <strong>We do not sell personal information</strong>, we do not use your documents or conversations for
          advertising, and <strong>we do not use your content to train AI models</strong>.
        </p>
      </LegalSection>

      <LegalSection id="subprocessors" title="5. Service providers (subprocessors)">
        <p>We use these providers to run the Service. They process information only to provide their services to us.</p>
        <table>
          <thead>
            <tr>
              <th scope="col">Provider</th>
              <th scope="col">Purpose</th>
            </tr>
          </thead>
          <tbody>
            {subprocessors.map((provider) => (
              <tr key={provider.name}>
                <td className="whitespace-nowrap font-medium">{provider.name}</td>
                <td>{provider.purpose}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          Document text and questions are sent to OpenAI and Mistral AI through their APIs to generate embeddings,
          OCR results and answers. Under their API terms, as of this policy&rsquo;s date, these providers do not use
          data submitted through their APIs to train their models. We will update this list when we add or change
          providers.
        </p>
      </LegalSection>

      <LegalSection id="security" title="6. Security">
        <ul>
          <li>Data is encrypted in transit (HTTPS) and at rest by our infrastructure providers.</li>
          <li>
            Each workspace&rsquo;s data is isolated with database row-level security, so members can access only the
            workspaces they belong to.
          </li>
          <li>
            Uploaded documents are kept in private storage and opened through short-lived, signed links after an
            access check.
          </li>
          <li>Access by our team is limited to what is needed to operate and support the Service.</li>
        </ul>
        <p>
          No system is perfectly secure. If you believe your account has been compromised, contact <ContactLink />{" "}
          right away.
        </p>
      </LegalSection>

      <LegalSection id="retention" title="7. Retention and deletion">
        <ul>
          <li>
            You can delete uploaded documents at any time; their stored PDF file, extracted text, embeddings, and
            cached page layouts are deleted with them. You can also delete individual conversations and saved board
            items inside the app.
          </li>
          <li>
            While signed in, you can permanently delete your HOA Bud account (including linked Facebook, Apple,
            Microsoft, or Google sign-ins, your profile, personal conversations, and any workspace where you are the
            only member) in <Link href="/settings">Settings &rarr; General &rarr; Delete account</Link>.
          </li>
          <li>
            If you cannot sign in or need assistance deleting data (including after removing Facebook Login), submit a
            deletion request through our <Link href="/data-deletion">Data Deletion page</Link> to receive a tracking
            reference for manual verification and review.
          </li>
          <li>
            Backups roll off on our infrastructure provider&rsquo;s standard schedule after deletion, and billing or
            tax records may be kept where required by law.
          </li>
          <li>We keep logs and error reports only as long as needed for security and troubleshooting.</li>
        </ul>
      </LegalSection>

      <LegalSection id="cookies" title="8. Cookies">
        <p>
          HOA Bud separates strictly essential storage from optional, consent-based analytics:
        </p>
        <ul>
          <li>
            <strong>Essential cookies and browser storage:</strong> keep you signed in, remember your selected
            workspace and community, and save your cookie preference (<code>hoabud:analytics-consent</code>). These
            are always active so the Service can function.
          </li>
          <li>
            <strong>Optional analytics cookies (PostHog):</strong> used only when analytics are enabled for this
            deployment, your browser does not send a Do Not Track signal, and you choose{" "}
            <strong>Accept analytics</strong>. Until you opt in—or if you choose <strong>Essential only</strong>—zero
            PostHog analytics cookies are set.
          </li>
          <li>
            <strong>Strict privacy exclusions:</strong> when enabled, PostHog runs without autocapture, session
            recordings, or user profiles; page views record pathnames only (never URL query tokens); and HOA document
            contents, questions, answers, cited quotes, and email addresses are stripped before any event is sent.
          </li>
        </ul>
        <p>We do not use advertising, retargeting, or cross-site tracking cookies.</p>
        <CookiePreferencesButton className="mt-4 min-[761px]:ml-12" />
      </LegalSection>

      <LegalSection id="your-rights" title="9. Your rights and choices">
        <p>
          Depending on where you live, you may have the right to access, correct, delete or receive a copy (export) of
          your personal information, and to object to or restrict certain processing. California residents have rights
          under the CCPA, including to know what we collect and to request deletion; we do not sell or share personal
          information for cross-context behavioral advertising.
        </p>
        <p>
          To delete your account immediately while signed in, use{" "}
          <Link href="/settings">Settings &rarr; General &rarr; Delete account</Link>. To submit a deletion or privacy
          request without signing in, use our <Link href="/data-deletion">Data Deletion request form</Link>. If your
          information was uploaded by a workspace (for example, your HOA&rsquo;s management company), we may refer your
          request to that workspace, which controls that content.
        </p>
      </LegalSection>

      <LegalSection id="children" title="10. Children">
        <p>
          The Service is for businesses and community associations and is not directed to children under 16. We do not
          knowingly collect personal information from children.
        </p>
      </LegalSection>

      <LegalSection id="international" title="11. Where data is processed">
        <p>
          HOA Bud is operated from the United States, and our providers process data in the United States. If you use
          the Service from elsewhere, your information will be transferred to and processed in the United States.
        </p>
      </LegalSection>

      <LegalSection id="changes" title="12. Changes to this policy">
        <p>
          We may update this policy from time to time. If a change is material, we will notify workspace owners by email
          or in the app before it takes effect. The &ldquo;Last updated&rdquo; date above shows when it last changed.
        </p>
      </LegalSection>

      <LegalSection id="contact" title="13. Contact">
        <p>
          For account or data deletion requests, submit a tracked request on our{" "}
          <Link href="/data-deletion">Data Deletion page</Link>. For general privacy questions, you can also reach HOA
          Bud at <ContactLink />.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
