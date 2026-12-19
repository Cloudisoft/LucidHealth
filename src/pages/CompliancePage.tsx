import { Link } from 'react-router-dom'
import { LegalPage, Reach } from './LegalPage'
import { Badge } from '../components/SiteFooter'
import { badges, confirmedPractices } from '../content/legal'

export function CompliancePage() {
  return (
    <LegalPage
      eyebrow="Compliance"
      title="How we handle data and compliance"
      description="The safeguards this website uses, and how protected health information is handled in billing work with Lucid Health."
      path="/compliance"
      intro={<>Billing work touches protected health information. Here is what this website does today, and how data handling for billing work is agreed with each practice.</>}
    >
      <section>
        <h2>Website safeguards</h2>
        <ul className="!list-none !pl-0 grid gap-4 sm:grid-cols-2">
          {badges.map((b) => (
            <li key={b.id} className="glass-panel !mt-0 p-5">
              <Badge title={b.title} />
              <p className="mt-3 text-sm">{b.body}</p>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2>Billing work and PHI</h2>
        <p className="mt-2">How protected health information is accessed, shared and safeguarded is agreed in writing with each practice before any work starts, and we expect every practice to ask about it.</p>
        {confirmedPractices.length > 0 && (
          <ul>{confirmedPractices.map((p) => <li key={p.key}><strong className="text-white">{p.title}.</strong> {p.body}</li>)}</ul>
        )}
      </section>
      <section>
        <h2>What we don’t claim</h2>
        <p className="mt-2">There is no official government “HIPAA certification”, and we don’t display one. We don’t show third-party seals, audit reports or certifications on this website unless they have been issued and can be provided on request.</p>
      </section>
      <section>
        <h2>Questions</h2>
        <p className="mt-2">To ask about data handling, agreements or our process, email <Reach phone />, or <Link to="/contact">request a billing audit</Link>.</p>
      </section>
    </LegalPage>
  )
}
