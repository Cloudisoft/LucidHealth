import { useLayoutEffect } from 'react'
import { Link } from 'react-router-dom'
import { company } from '../content/site'
import { ui } from '../lib/store'
import { useSeo } from '../lib/seo'

/**
 * Plain description of what this website actually does with form data.
 * Have it reviewed by legal / compliance before launch.
 */
export function PrivacyPage() {
  useSeo({ title: 'Privacy Notice | Lucid Health', description: 'How the Lucid Health website handles the information you send through it.', path: '/privacy' })
  useLayoutEffect(() => { ui.set({ mode: { kind: 'page' } }); window.scrollTo(0, 0) }, [])
  return (
    <main id="main" className="relative z-10 mx-auto max-w-3xl px-5 pb-24 pt-32 sm:px-10">
      <p className="eyebrow">Privacy notice</p>
      <h1 className="h-section mt-4">How this website handles your information</h1>
      <div className="mt-10 space-y-8 leading-relaxed text-mist/80 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-white">
        <section>
          <h2>What we collect</h2>
          <p className="mt-2">When you send a request through our form, we receive what you enter: your name, email address, and optionally your phone number, practice name, specialty, state, the services you’re interested in and your message. We also record the page you sent it from and the time.</p>
        </section>
        <section>
          <h2>Please don’t send patient information</h2>
          <p className="mt-2">This form is for business enquiries only. Do not include protected health information (PHI) or any patient details. Patient data is only ever exchanged under a written agreement with your practice.</p>
        </section>
        <section>
          <h2>How we use it</h2>
          <p className="mt-2">We use your details only to respond to your request and discuss services with you. We do not sell your information.</p>
        </section>
        <section>
          <h2>Where it’s kept</h2>
          <p className="mt-2">Form submissions are stored on our website server and forwarded by email to our team. This website does not set advertising cookies and does not load third-party trackers by default.</p>
        </section>
        <section>
          <h2>Your choices</h2>
          <p className="mt-2">You can ask us to access, correct or delete the information you sent{company.email ? <> by emailing <a className="text-teal-light underline" href={`mailto:${company.email}`}>{company.email}</a></> : ' by replying to any message from us'}.</p>
        </section>
      </div>
      <Link to="/" className="btn-ghost mt-12">Back to home</Link>
    </main>
  )
}
