import {
  Bot,
  Building2,
  CheckCircle2,
  FileSearch,
  LockKeyhole,
  MessageSquareText,
  ShieldCheck
} from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/logo";

const features = [
  {
    icon: FileSearch,
    title: "Grounded bylaw search",
    body: "Upload governing documents once, then search across page-aware chunks with cited answers instead of scattered PDFs."
  },
  {
    icon: Building2,
    title: "Multi-property management",
    body: "Organize HOAs, properties, documents, residents, and assistant conversations under one secure workspace."
  },
  {
    icon: ShieldCheck,
    title: "Built for sensitive operations",
    body: "Supabase auth, row-level security, durable storage, and audit-ready records are part of the core design."
  }
];

export default function HomePage() {
  return (
    <main className="page-shell">
      <div className="container">
        <nav className="top-nav" aria-label="Main navigation">
          <Logo />
          <div className="nav-links">
            <a href="#platform">Platform</a>
            <a href="#security">Security</a>
            <Link className="button secondary" href="/login">
              Sign in
            </Link>
          </div>
        </nav>

        <section className="hero">
          <div>
            <div className="eyebrow">HOA document intelligence</div>
            <h1>HOA Bud</h1>
            <p>
              A secure assistant for HOA managers to index bylaws, policies, and
              community documents, then answer resident and board questions with
              grounded citations.
            </p>
            <div className="hero-actions">
              <Link className="button" href="/login">
                Open dashboard
              </Link>
              <a className="button secondary" href="#platform">
                See workflow
              </a>
            </div>
          </div>

          <div className="product-preview" aria-label="HOA Bud product preview">
            <div className="preview-topbar">
              <span>Magnolia Creek HOA</span>
              <span className="status-pill ready">Indexed</span>
            </div>
            <div className="preview-grid">
              <div className="preview-sidebar">
                <div className="sidebar-item active">Bylaws</div>
                <div className="sidebar-item">Architectural rules</div>
                <div className="sidebar-item">Board minutes</div>
                <div className="sidebar-item">Resident FAQs</div>
              </div>
              <div className="preview-main">
                <div className="metric-grid">
                  <div className="metric">
                    <span className="muted">Documents</span>
                    <strong>14</strong>
                  </div>
                  <div className="metric">
                    <span className="muted">Citations</span>
                    <strong>98%</strong>
                  </div>
                  <div className="metric">
                    <span className="muted">Avg. reply</span>
                    <strong>2.1s</strong>
                  </div>
                </div>
                <div className="doc-row">
                  <span>Declaration and bylaws.pdf</span>
                  <span className="status-pill ready">Ready</span>
                </div>
                <div className="doc-row">
                  <span>Parking policy.pdf</span>
                  <span className="status-pill ready">Ready</span>
                </div>
                <div className="message">
                  “The bylaws allow no more than two board absences per year
                  before review. See Bylaws, Article IV, page 12.”
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      <section id="platform" className="section-band">
        <div className="container">
          <div className="section-heading">
            <div className="eyebrow">Core workflow</div>
            <h2>From uploaded PDFs to cited answers.</h2>
            <p>
              The MVP focuses on the wedge that matters first: make every HOA
              governing document searchable, trustworthy, and fast for managers.
            </p>
          </div>
          <div className="feature-grid">
            {features.map((feature) => (
              <article className="feature" key={feature.title}>
                <feature.icon size={24} aria-hidden="true" />
                <h3>{feature.title}</h3>
                <p>{feature.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="security" className="section-band">
        <div className="container">
          <div className="feature-grid">
            <article className="feature">
              <LockKeyhole size={24} aria-hidden="true" />
              <h3>Private by design</h3>
              <p>
                Each organization is isolated through Supabase Auth, membership
                records, storage policies, and Postgres row-level security.
              </p>
            </article>
            <article className="feature">
              <Bot size={24} aria-hidden="true" />
              <h3>Server-side AI only</h3>
              <p>
                OpenAI calls stay on the server. Users never provide API keys in
                the browser, and chat answers are constrained by retrieved text.
              </p>
            </article>
            <article className="feature">
              <MessageSquareText size={24} aria-hidden="true" />
              <h3>Conversation memory</h3>
              <p>
                Questions, assistant responses, and source citations are stored
                per property so teams can review what was answered and why.
              </p>
            </article>
          </div>
        </div>
      </section>

      <footer className="footer">
        <div className="container">
          <CheckCircle2 size={18} aria-hidden="true" /> Built for HOA managers,
          board members, and community support teams.
        </div>
      </footer>
    </main>
  );
}
