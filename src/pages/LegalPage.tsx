import { useLayoutEffect, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ui } from '../lib/store'
import { useSeo } from '../lib/seo'
import { META } from './meta'
import { legalUpdated } from '../content/legal'
import { company } from '../content/site'

/** Shared layout for the privacy, terms and compliance pages. */
export function LegalPage({ eyebrow, title, description, path, intro, children }: { eyebrow: string; title: string; description: string; path: string; intro: ReactNode; children: ReactNode }) {
  useSeo({ title: META[path.slice(1)]?.title ?? `${eyebrow} | Lucid Health`, description, path })
  useLayoutEffect(() => { ui.set({ mode: { kind: 'page' } }); window.scrollTo(0, 0) }, [path])
  return (
    <main id="main" className="relative z-10 mx-auto max-w-3xl px-5 pb-24 pt-32 sm:px-10">
      <nav aria-label="Legal" className="mb-8 flex flex-wrap gap-2 font-mono text-[10.5px] uppercase tracking-[0.18em]">
        {[['/privacy', 'Privacy'], ['/terms', 'Terms'], ['/compliance', 'Compliance']].map(([to, label]) => (
          <Link key={to} to={to} aria-current={to === path ? 'page' : undefined} className={`rounded-full px-3.5 py-2 transition ${to === path ? 'bg-teal/20 text-teal-light' : 'text-mist/60 hover:text-white'}`} style={{ boxShadow: 'inset 0 0 0 1px rgba(138,243,255,.18)' }}>{label}</Link>
        ))}
      </nav>
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="h-section mt-4">{title}</h1>
      <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.18em] text-mist/45">Last updated {legalUpdated}</p>
      <div className="lede mt-6">{intro}</div>
      <div className="mt-10 space-y-8 leading-relaxed text-mist/80 [&_a]:text-teal-light [&_a]:underline-offset-4 hover:[&_a]:underline [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-white [&_li]:mt-1.5 [&_ul]:mt-2 [&_ul]:list-disc [&_ul]:pl-5">
        {children}
      </div>
      <Link to="/" className="btn-ghost mt-12">Back to home</Link>
    </main>
  )
}

/** The support email (and phone, when `phone` is set) as published by LucidAccuracy. */
export function Reach({ phone = false }: { phone?: boolean }) {
  return (
    <>
      {company.email && <a href={`mailto:${company.email}`}>{company.email}</a>}
      {phone && company.phone && <> or by phone on <a href={`tel:${company.phone.replace(/[^+\d]/g, '')}`}>{company.phone}</a></>}
    </>
  )
}
