import { LegalPage, Reach } from './LegalPage'
import { company } from '../content/site'

/** Adapted from the LucidAccuracy terms of use. Have it reviewed by legal before relying on it. */
export function TermsPage() {
  return (
    <LegalPage
      eyebrow="Terms of use"
      title="Terms for using this website"
      description="The terms that apply to your use of the Lucid Health website."
      path="/terms"
      intro={<>These terms apply to your use of the Lucid Health website, operated by {company.parent.name}. By using the website you agree to them.</>}
    >
      <section>
        <h2>Website content</h2>
        <p className="mt-2">The content on this website is provided for general information about Lucid Health and its medical billing and revenue cycle services. It is not an offer, a contract, or legal, coding or financial advice. Services are provided under separate written agreements.</p>
      </section>
      <section>
        <h2>No guaranteed outcomes</h2>
        <p className="mt-2">Reimbursement depends on payers, documentation and many factors outside our control. Nothing on this website promises a particular collection amount, rate or timeline.</p>
      </section>
      <section>
        <h2>Payer and specialty names</h2>
        <p className="mt-2">Payer, carrier and program names on this website describe the kinds of billing we work with. They do not indicate a partnership with, or endorsement by, those organizations.</p>
      </section>
      <section>
        <h2>Images</h2>
        <p className="mt-2">Photographs and 3D visuals are illustrative. They do not show real patients or real patient information.</p>
      </section>
      <section>
        <h2>Intellectual property</h2>
        <p className="mt-2">The Lucid Health and {company.parent.name} names, logos, text, graphics and software on this website belong to {company.parent.name} or its licensors and may not be copied or reused without permission.</p>
      </section>
      <section>
        <h2>Acceptable use</h2>
        <p className="mt-2">You agree not to misuse the website, attempt to gain unauthorized access to it, use it to send unlawful or harmful material, or submit patient information through it.</p>
      </section>
      <section>
        <h2>Liability</h2>
        <p className="mt-2">We work to keep the website accurate and available but provide it “as is”, without warranties. To the extent the law allows, {company.parent.name} is not liable for loss arising from use of the website.</p>
      </section>
      <section>
        <h2>Links to other websites</h2>
        <p className="mt-2">This website may link to third-party websites. We are not responsible for their content or practices.</p>
      </section>
      <section>
        <h2>Contact</h2>
        <p className="mt-2">Questions about these terms can be sent to <Reach />.</p>
      </section>
    </LegalPage>
  )
}
