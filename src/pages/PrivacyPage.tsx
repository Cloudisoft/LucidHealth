import { LegalPage, Reach } from './LegalPage'
import { company } from '../content/site'

/**
 * Adapted from the LucidAccuracy privacy policy for the Lucid Health website.
 * Have it reviewed by legal / compliance before relying on it.
 */
export function PrivacyPage() {
  return (
    <LegalPage
      eyebrow="Privacy policy"
      title="How Lucid Health handles your information"
      description="How the Lucid Health website collects, uses and protects the information you send through it."
      path="/privacy"
      intro={<>This policy explains how Lucid Health, part of {company.parent.name} (“we”, “us”), handles personal information collected through this website and in the course of providing our services.</>}
    >
      <section>
        <h2>Information we collect</h2>
        <ul>
          <li>Details you send through our form: your name, email address, and optionally your phone number, practice name, specialty, state, the services you’re interested in and your message.</li>
          <li>The page you sent the form from and the time it was sent.</li>
          <li>Basic technical information that web servers record, such as IP address and browser type.</li>
        </ul>
      </section>
      <section>
        <h2>Please don’t send patient information</h2>
        <p className="mt-2">Our website and form are for business enquiries only. Do not include protected health information (PHI) or any patient details. Patient data is exchanged only under a written agreement with your practice, never through this website.</p>
      </section>
      <section>
        <h2>How we use information</h2>
        <ul>
          <li>To reply to your enquiry and discuss the services you ask about.</li>
          <li>To operate, secure and improve this website.</li>
          <li>To meet legal and regulatory obligations.</li>
        </ul>
      </section>
      <section>
        <h2>Sharing</h2>
        <p className="mt-2">We do not sell personal information. We share it only within {company.parent.name} to answer your request, with service providers who process it on our behalf (such as website hosting and email delivery), and where the law requires.</p>
      </section>
      <section>
        <h2>Cookies and tracking</h2>
        <p className="mt-2">This website does not set advertising cookies and does not load third-party trackers by default.</p>
      </section>
      <section>
        <h2>Retention and security</h2>
        <p className="mt-2">Form submissions are stored on our website server and forwarded by email to our team. We keep personal information for as long as it is needed for the purposes above and apply reasonable technical and organizational measures to protect it. The website is served over HTTPS.</p>
      </section>
      <section>
        <h2>Your rights</h2>
        <p className="mt-2">Depending on where you live, you may have rights to access, correct, delete or restrict the use of your personal information. To make a request, email <Reach />.</p>
      </section>
      <section>
        <h2>Contact</h2>
        <p className="mt-2">Questions about this policy can be sent to <Reach phone />.</p>
      </section>
    </LegalPage>
  )
}
