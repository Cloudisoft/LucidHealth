import { useLayoutEffect } from 'react'
import { Link } from 'react-router-dom'
import { Cycle } from '../sections/Cycle'
import { Services } from '../sections/Services'
import { Specialties } from '../sections/Specialties'
import { Injury } from '../sections/Injury'
import { Trust } from '../sections/Trust'
import { About } from '../sections/About'
import { Contact } from '../sections/Contact'
import { ui } from '../lib/store'
import { useSeo } from '../lib/seo'
import { META } from './meta'

const PAGES: Record<string, { label: string; render: () => JSX.Element; next?: { to: string; label: string } }> = {
  services: { label: 'Services', render: () => <Services />, next: { to: '/revenue-cycle', label: 'The revenue cycle' } },
  'revenue-cycle': { label: 'Revenue cycle', render: () => <Cycle />, next: { to: '/services', label: 'Our services' } },
  specialties: { label: 'Specialties', render: () => <Specialties />, next: { to: '/accident-injury-billing', label: 'Accident & injury billing' } },
  'accident-injury-billing': { label: 'Accident & injury billing', render: () => <Injury />, next: { to: '/specialties', label: 'Specialties we support' } },
  about: { label: 'About', render: () => <><About /><Trust /></>, next: { to: '/compliance', label: 'Compliance' } },
  contact: { label: 'Contact', render: () => <Contact /> },
}

/** A standalone page for one part of the story, with its own 3D world. */
export function SectionPage({ section }: { section: keyof typeof PAGES & string }) {
  const page = PAGES[section]
  useSeo({ ...META[section], path: `/${section}` })
  useLayoutEffect(() => { ui.set({ mode: { kind: 'home' } }); window.scrollTo(0, 0) }, [section])
  return (
    <main id="main" className="relative pt-16">
      <nav aria-label="Breadcrumb" className="relative z-10 px-5 pt-8 font-mono text-[11px] uppercase tracking-[0.2em] text-mist/60 sm:px-10 lg:px-[7vw]">
        <Link to="/" className="hover:text-white">Home</Link> <span aria-hidden="true">/</span> <span className="text-teal-light">{page.label}</span>
      </nav>
      {page.render()}
      {page.next && (
        <div className="relative z-10 px-5 pb-24 pt-10 sm:px-10 lg:px-[7vw]">
          <Link to={page.next.to} className="btn-ghost">Next: {page.next.label} →</Link>
        </div>
      )}
    </main>
  )
}
