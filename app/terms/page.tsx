// Template: have a licensed attorney review these terms and fill the [bracketed] placeholders before launch.
import type { Metadata } from "next";
import Link from "next/link";
import { ContactLink, LegalPage, LegalSection } from "@/components/legal/legal-page";

export const metadata: Metadata = {
  title: "Terms of Service | HOA Bud",
  description:
    "The terms for using HOA Bud, including that answers are informational only and not legal advice.",
  alternates: { canonical: "/terms" }
};

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      summary="These terms govern your use of HOA Bud. The short version: HOA Bud helps you find answers in your own governing documents, but it is not a lawyer, its answers can be wrong, and you should always check the cited page."
    >
      <LegalSection id="agreement" title="1. Agreement">
        <p>
          These Terms of Service (the &ldquo;Terms&rdquo;) are an agreement between you and [Company legal name]
          (&ldquo;HOA Bud,&rdquo; &ldquo;we,&rdquo; &ldquo;us&rdquo;), which operates the HOA Bud service at{" "}
          <a href="https://hoabud.com">hoabud.com</a> (the &ldquo;Service&rdquo;). By creating an account or using the
          Service, you agree to these Terms. If you use the Service on behalf of a company, management firm or
          association, you confirm you are authorized to accept these Terms for it, and &ldquo;you&rdquo; includes
          that organization.
        </p>
      </LegalSection>

      <LegalSection id="service" title="2. The Service">
        <p>
          HOA Bud lets you upload a community&rsquo;s governing documents, such as declarations, CC&amp;Rs, bylaws,
          rules, amendments and minutes, and ask questions about them in plain language. The Service extracts the
          text (including by optical character recognition for scanned pages), searches it, and uses artificial
          intelligence to write an answer with citations to the document and page it relied on.
        </p>
        <p>
          Your account belongs to a workspace (for example, a management company), which can contain one or more
          communities. Owners and admins manage the workspace, its communities, its team members and its billing.
        </p>
      </LegalSection>

      <LegalSection id="not-legal-advice" title="3. Informational only, not legal advice" isKey>
        <div className="legal-callout">
          <p className="!mt-0">
            <strong>HOA Bud is not a law firm and does not provide legal advice.</strong> Answers are generated
            automatically from the documents you upload and are provided for general informational purposes only.
          </p>
        </div>
        <ul>
          <li>Using the Service does not create an attorney-client relationship with HOA Bud or anyone else.</li>
          <li>
            HOA Bud does not interpret the law, apply it to your specific facts, or tell you what you should do.
            Nothing in the Service is intended to be, or should be used as, the practice of law.
          </li>
          <li>
            AI-generated answers can be incomplete or wrong. They may miss a relevant provision, misread a scanned
            page, or fail to account for a later amendment, a superseding document, or state or local law.
          </li>
          <li>
            <strong>Always verify an answer against the cited page</strong> before relying on it or sharing it,
            especially for enforcement, fines, notices, architectural decisions or anything with legal or financial
            consequences.
          </li>
          <li>For legal questions, consult a licensed attorney in your jurisdiction.</li>
        </ul>
      </LegalSection>

      <LegalSection id="your-responsibilities" title="4. Your responsibilities">
        <ul>
          <li>
            <strong>Rights to your content.</strong> You may upload only documents you have the right to upload and
            process, and you are responsible for the content you upload and for how you use answers.
          </li>
          <li>
            <strong>Personal information.</strong> Governing documents and minutes can contain owners&rsquo; names,
            addresses or other personal information. Upload only what you need, and handle it in line with the
            law and your association&rsquo;s policies.
          </li>
          <li>
            <strong>Account security.</strong> Keep your login credentials confidential, and tell us promptly at{" "}
            <ContactLink /> if you suspect unauthorized access. You are responsible for activity under your account.
          </li>
          <li>
            <strong>Seats.</strong> Each seat is for one named person. Don&rsquo;t share logins; invite teammates
            instead, within your plan&rsquo;s seat limit.
          </li>
          <li>
            <strong>Accurate information.</strong> Keep your account and billing details accurate and current.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="your-data" title="5. Your data">
        <p>
          <strong>You own your content.</strong> As between you and HOA Bud, your workspace owns the documents you
          upload, the questions you ask, and the answers and conversations generated for you (&ldquo;Customer
          Data&rdquo;).
        </p>
        <p>
          You grant HOA Bud a limited, non-exclusive license to host, copy, process and transmit Customer Data only
          as needed to provide, secure and support the Service for you, including sending it to the service
          providers listed in our <Link href="/privacy">Privacy Policy</Link> that help us run it.
        </p>
        <p>
          <strong>We do not use Customer Data to train AI models</strong>, and we do not sell it. We may use
          aggregated, de-identified usage statistics (for example, how many questions are asked) to operate and
          improve the Service.
        </p>
      </LegalSection>

      <LegalSection id="plans-billing" title="6. Plans, trial and billing">
        <ul>
          <li>
            <strong>Free trial.</strong> New workspaces get a 14-day free trial with no credit card required, subject
            to trial limits. When the trial ends without a paid plan, the workspace becomes read-only: you can still
            view existing documents and conversations, but you can&rsquo;t ask new questions, upload documents, add
            communities or invite teammates until you choose a plan.
          </li>
          <li>
            <strong>Subscriptions.</strong> Paid plans are billed in advance, monthly or annually, through our payment
            processor, Stripe. Plan limits (such as communities, seats, documents and questions) are shown on our{" "}
            <Link href="/#pricing">pricing page</Link> and in your billing settings.
          </li>
          <li>
            <strong>Renewal and cancellation.</strong> Subscriptions renew automatically until cancelled. You can
            cancel or change plans at any time from the billing portal in Settings; cancellation takes effect at the
            end of the current billing period.
          </li>
          <li>
            <strong>Refunds.</strong> Fees are non-refundable, including for partial periods, except where required
            by law.
          </li>
          <li>
            <strong>Taxes and price changes.</strong> Prices exclude applicable taxes unless stated. We may change
            prices with at least 30 days&rsquo; notice; changes apply from your next renewal.
          </li>
          <li>
            <strong>Late payment.</strong> If a payment fails, we may limit the workspace to read-only access until it
            is resolved.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="acceptable-use" title="7. Acceptable use">
        <p>You agree not to:</p>
        <ul>
          <li>upload unlawful content, or content you don&rsquo;t have the right to share;</li>
          <li>use the Service to harass, discriminate against or unlawfully surveil anyone;</li>
          <li>
            represent the Service&rsquo;s answers as legal advice, or as an attorney&rsquo;s opinion, to residents or
            anyone else;
          </li>
          <li>
            probe, scan or test the Service&rsquo;s security, or access another workspace&rsquo;s data, without our
            written permission;
          </li>
          <li>
            reverse engineer the Service, scrape it, overload it, or use automated means to access it except through
            features we provide;
          </li>
          <li>resell or provide the Service to third parties except as your plan allows.</li>
        </ul>
      </LegalSection>

      <LegalSection id="termination" title="8. Suspension, termination and your data">
        <p>
          You may stop using the Service and cancel at any time. We may suspend or terminate access if you breach
          these Terms, fail to pay, or use the Service in a way that creates risk or legal exposure for us or others.
          Where practical, we will give notice first.
        </p>
        <p>
          You can delete documents at any time. On request to <ContactLink />, we will provide an export of your
          workspace&rsquo;s documents and conversations, and delete your workspace and its Customer Data within 30
          days, except where we must keep information to meet legal obligations. Backups are deleted on their normal
          rotation.
        </p>
      </LegalSection>

      <LegalSection id="disclaimers" title="9. Disclaimers">
        <p>
          The Service is provided &ldquo;as is&rdquo; and &ldquo;as available.&rdquo; To the fullest extent permitted
          by law, HOA Bud disclaims all warranties, express or implied, including warranties of merchantability,
          fitness for a particular purpose, accuracy and non-infringement. We do not warrant that answers will be
          accurate, complete or current, or that the Service will be uninterrupted or error-free.
        </p>
      </LegalSection>

      <LegalSection id="liability" title="10. Limitation of liability">
        <p>
          To the fullest extent permitted by law, HOA Bud will not be liable for any indirect, incidental, special,
          consequential or punitive damages, or for lost profits, revenue, data or goodwill, arising from or related
          to the Service or these Terms, including decisions made in reliance on an answer.
        </p>
        <p>
          HOA Bud&rsquo;s total liability for all claims arising from or related to the Service or these Terms is
          limited to the fees you paid to HOA Bud for the Service in the 12 months before the event giving rise to
          the claim. Some jurisdictions do not allow certain limitations, so some of these may not apply to you.
        </p>
      </LegalSection>

      <LegalSection id="indemnity" title="11. Indemnity">
        <p>
          You will defend and indemnify HOA Bud against third-party claims arising from content you upload, your use
          of answers, or your breach of these Terms.
        </p>
      </LegalSection>

      <LegalSection id="general" title="12. Changes and general terms">
        <p>
          We may update these Terms from time to time. If a change is material, we will notify workspace owners by
          email or in the app before it takes effect. Continuing to use the Service after the effective date means
          you accept the updated Terms.
        </p>
        <p>
          These Terms are governed by the laws of [State], without regard to its conflict-of-laws rules, and disputes
          will be resolved in the state or federal courts located in [County, State]. If any provision is found
          unenforceable, the rest remains in effect. These Terms, together with our{" "}
          <Link href="/privacy">Privacy Policy</Link>, are the entire agreement between you and HOA Bud about the
          Service.
        </p>
      </LegalSection>

      <LegalSection id="contact" title="13. Contact">
        <p>
          Questions about these Terms? Email <ContactLink />.
          <br />
          [Company legal name], [Mailing address]
        </p>
      </LegalSection>
    </LegalPage>
  );
}
