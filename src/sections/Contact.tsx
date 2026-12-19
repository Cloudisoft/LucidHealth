import { Link } from 'react-router-dom'
import { SplitHeading, Reveal } from '../components/Reveal'
import { ContactForm } from '../components/ContactForm'
import { audit, company, footer } from '../content/site'
import { LogoMark } from '../components/Logo'

export function Contact() {
  const channels = [
    company.email && { label: 'Email', value: company.email, href: `mailto:${company.email}` },
    company.phone && { label: 'Phone', value: company.phone, href: `tel:${company.phone.replace(/[^+\d]/g, '')}` },
    company.website && { label: 'Website', value: company.website.replace(/^https?:\/\//, ''), href: company.website },
  ].filter(Boolean) as { label: string; value: string; href: string }[]

  return (
    <section id="contact" data-world={10} aria-labelledby="contact-title" className="relative px-5 pb-10 pt-[38svh] sm:px-10 md:pt-[30svh] lg:px-[7vw] lg:pt-32">
      <div className="relative z-10 grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-16">
        <div className="lg:order-2">
          <div className="scrim">
            <Reveal><p data-r className="eyebrow chapter mb-5">{audit.eyebrow}</p></Reveal>
            <SplitHeading id="contact-title" text="See where your revenue" accent="is getting stuck." />
            <Reveal><p data-r className="lede mt-6">{audit.body}</p></Reveal>
          </div>
          <Reveal className="mt-8">
            <p data-r className="font-mono text-[11px] uppercase tracking-[0.2em] text-teal-light">What the audit looks at</p>
            <ul data-r className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-2">
              {audit.looksAt.map((a) => (
                <li key={a} className="flex gap-3 text-sm text-mist/85">
                  <svg className="mt-0.5 shrink-0 text-teal-light" width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 7.5 5.5 11 12 3.5" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>{a}
                </li>
              ))}
            </ul>
            <ol data-r className="mt-8 grid gap-2 sm:grid-cols-3">
              {audit.steps.map((s, i) => (
                <li key={s} className="rounded-xl px-4 py-3 text-sm text-white/90" style={{ boxShadow: 'inset 0 0 0 1px rgba(238,244,248,.12)' }}>
                  <span className="mr-2 font-mono text-xs text-teal-light">{i + 1}</span>{s}
                </li>
              ))}
            </ol>
            {channels.length > 0 && (
              <dl data-r className="mt-8 grid gap-4 sm:grid-cols-3">
                {channels.map((c) => (
                  <div key={c.label}>
                    <dt className="font-mono text-[10px] uppercase tracking-[0.2em] text-mist/55">{c.label}</dt>
                    <dd><a className="text-white underline-offset-4 hover:underline" href={c.href}>{c.value}</a></dd>
                  </div>
                ))}
              </dl>
            )}
            {company.address && <p className="mt-4 text-sm text-mist/70">{company.address}</p>}
          </Reveal>
        </div>
        <div className="lg:order-1">
          <ContactForm />
        </div>
      </div>

      <footer className="relative z-10 mt-24 flex flex-col gap-6 border-t border-white/10 pt-8 text-sm text-mist/55 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <LogoMark className="h-7 w-7" />
          <span>{footer.line}</span>
        </div>
        <p className="max-w-md">{footer.scope}</p>
        <div className="flex gap-5">
          <Link to="/privacy" className="hover:text-white">Privacy</Link>
          <span>© {new Date().getFullYear()} Lucid Health</span>
        </div>
      </footer>
    </section>
  )
}
