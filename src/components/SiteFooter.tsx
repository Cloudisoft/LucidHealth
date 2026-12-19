import { Link } from 'react-router-dom'
import { LogoMark } from './Logo'
import { company, footer, cta } from '../content/site'
import { badges } from '../content/legal'

const cols: { title: string; links: { label: string; to: string }[] }[] = [
  {
    title: 'Services',
    links: [
      { label: 'Services', to: '/services' },
      { label: 'Revenue cycle', to: '/revenue-cycle' },
      { label: 'Specialties', to: '/specialties' },
      { label: 'Accident & injury billing', to: '/accident-injury-billing' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About', to: '/about' },
      { label: 'Contact', to: '/contact' },
      { label: cta.primary, to: '/contact' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { label: 'Privacy policy', to: '/privacy' },
      { label: 'Terms of use', to: '/terms' },
      { label: 'Compliance', to: '/compliance' },
    ],
  },
]

export function Badge({ title }: { title: string }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-mist/80" style={{ boxShadow: 'inset 0 0 0 1px rgba(138,243,255,.22)', background: 'rgba(6,22,40,.55)' }}>
      <svg width="12" height="14" viewBox="0 0 12 14" aria-hidden="true" className="text-teal-light"><path d="M6 1 1.5 2.8v3.6C1.5 9.4 3.4 11.9 6 13c2.6-1.1 4.5-3.6 4.5-6.6V2.8L6 1Z" fill="none" stroke="currentColor" strokeWidth="1.2" /><path d="m3.8 7 1.6 1.6L8.4 5.4" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      {title}
    </span>
  )
}

/** Site-wide footer, rendered on every page. */
export function SiteFooter() {
  const { parent } = company
  return (
    <footer className="relative z-10 border-t border-white/10 bg-midnight/80 px-5 pb-10 pt-14 text-sm text-mist/65 backdrop-blur-md sm:px-10 lg:px-[7vw]">
      <div className="grid gap-12 lg:grid-cols-[minmax(0,1.3fr)_repeat(3,minmax(0,0.7fr))_minmax(0,1fr)]">
        <div className="max-w-sm">
          <Link to="/" className="flex items-center gap-3 text-white"><LogoMark className="h-8 w-8" /><span className="font-display text-lg font-semibold">Lucid Health</span></Link>
          <p className="mt-4">{footer.scope}</p>
          <p className="mt-4">
            Lucid Health is part of{' '}
            <a href={parent.url} target="_blank" rel="noopener" className="text-teal-light underline-offset-4 hover:underline">{parent.name}</a>, {parent.description}.
          </p>
        </div>
        {cols.map((c) => (
          <nav key={c.title} aria-label={c.title}>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-mist/45">{c.title}</p>
            <ul className="mt-4 space-y-2.5">
              {c.links.map((l) => <li key={l.label}><Link to={l.to} className="transition hover:text-white">{l.label}</Link></li>)}
            </ul>
          </nav>
        ))}
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-mist/45">Support</p>
          <ul className="mt-4 space-y-2.5">
            {company.email && <li><a className="hover:text-white" href={`mailto:${company.email}`}>{company.email}</a></li>}
            {company.phone && <li><a className="hover:text-white" href={`tel:${company.phone.replace(/[^+\d]/g, '')}`}>{company.phone}</a></li>}
            {company.responseTime && <li className="text-mist/50">We reply {company.responseTime}.</li>}
          </ul>
        </div>
      </div>

      <div className="mt-12 grid gap-6 border-t border-white/10 pt-8 sm:grid-cols-3">
        {company.offices.map((o) => (
          <address key={o.region} className="not-italic">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-mist/45">{parent.name} · {o.region}</p>
            {o.lines.map((l) => <p key={l} className="mt-1">{l}</p>)}
          </address>
        ))}
      </div>

      <div className="mt-10 flex flex-wrap gap-2" aria-label="Website safeguards">
        {badges.map((b) => <Link key={b.id} to="/compliance" aria-label={`${b.title}: see compliance`}><Badge title={b.title} /></Link>)}
      </div>

      <div className="mt-8 flex flex-col gap-3 text-xs text-mist/45 sm:flex-row sm:justify-between">
        <span>© {new Date().getFullYear()} Lucid Health, a {parent.name} company. All rights reserved.</span>
        <span>{footer.line}</span>
      </div>
    </footer>
  )
}
