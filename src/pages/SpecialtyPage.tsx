import { useLayoutEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getSpecialty, supportedSpecialties, specialtiesCopy } from '../content/specialties'
import { cta, injury } from '../content/site'
import { ui } from '../lib/store'
import { useSeo } from '../lib/seo'
import { useGo } from '../components/Nav'
import { NotFound } from './NotFound'
import { track } from '../lib/analytics'

export function SpecialtyPage() {
  const { slug = '' } = useParams()
  const s = getSpecialty(slug)
  const index = supportedSpecialties.findIndex((x) => x.slug === slug)
  const go = useGo()

  useSeo({
    title: s ? `${s.name} Billing Services | Lucid Health` : 'Not found | Lucid Health',
    description: s ? s.lede : 'Page not found.',
    path: `/specialties/${slug}`,
  })

  useLayoutEffect(() => {
    if (!s) return
    ui.set({ mode: { kind: 'specialty', slug }, activeSpecialty: index })
    window.scrollTo(0, 0)
    return () => ui.set({ mode: { kind: 'home' } })
  }, [s, slug, index])

  if (!s) return <NotFound />

  return (
    <main id="main" className="relative z-10">
      <section aria-labelledby="spec-page-title" className="flex min-h-[100svh] items-end px-5 pb-16 pt-[46svh] sm:px-10 lg:items-center lg:px-[7vw] lg:pt-28">
        <div className="scrim max-w-[38rem]">
          <nav aria-label="Breadcrumb" className="intro mb-6 font-mono text-[11px] uppercase tracking-[0.2em] text-mist/60" style={{ animationDelay: '.1s' }}>
            <Link to="/specialties" className="hover:text-white">Specialties</Link> <span aria-hidden="true">/</span> <span className="text-teal-light">{s.name}</span>
          </nav>
          <h1 id="spec-page-title" className="h-display intro text-[clamp(2.4rem,6vw,5rem)] uppercase leading-[0.96]" style={{ animationDelay: '.2s' }}>
            {s.name} <span className="accent block">billing.</span>
          </h1>
          <p className="lede intro mt-6" style={{ animationDelay: '.4s' }}>{s.lede}</p>
          <div className="intro mt-8 flex flex-col gap-3 sm:flex-row" style={{ animationDelay: '.6s' }}>
            <a href="/contact" onClick={(e) => { e.preventDefault(); track('cta_click', { cta: `specialty_${slug}` }); go('/contact') }} className="btn-primary">{cta.primary}</a>
            <Link to="/services" className="btn-ghost">All services</Link>
          </div>
        </div>
      </section>

      <section className="px-5 pb-24 sm:px-10 lg:px-[7vw]" aria-labelledby="spec-context">
        <div className="grid max-w-5xl gap-4 lg:grid-cols-2">
          <div className="glass-panel p-7">
            <h2 id="spec-context" className="font-display text-2xl font-semibold text-white">What makes {s.name.toLowerCase()} billing different</h2>
            <div className="mt-4 space-y-3 text-mist/80">{s.context.map((c) => <p key={c}>{c}</p>)}</div>
            <p className="mt-4 text-xs italic text-mist/50">{specialtiesCopy.generalNote}</p>
          </div>
          <div className="glass-panel p-7">
            <h2 className="font-display text-2xl font-semibold text-white">Where we support {s.name.toLowerCase()} practices</h2>
            <ul className="mt-4 grid gap-2">
              {s.focus.map((f) => (
                <li key={f} className="flex gap-3 text-mist/85">
                  <svg className="mt-1 shrink-0 text-teal-light" width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 7.5 5.5 11 12 3.5" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>{f}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-mist/65">Choose the full revenue cycle or only the pieces you need.</p>
          </div>
          {s.injury && (
            <div className="glass-panel p-7 lg:col-span-2">
              <p className="eyebrow">Accident &amp; injury cases</p>
              <p className="mt-3 text-lg text-white">{injury.workflow}</p>
              <p className="mt-2 text-mist/70">{injury.body}</p>
              <Link to="/accident-injury-billing" className="mt-5 inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-teal-light hover:text-white">How accident &amp; injury billing works →</Link>
            </div>
          )}
        </div>
        <nav aria-label="Other specialties" className="mt-16 flex flex-wrap gap-3">
          {supportedSpecialties.filter((x) => x.slug !== slug).map((x) => (
            <Link key={x.slug} to={`/specialties/${x.slug}`} className="btn-ghost">{x.name}</Link>
          ))}
        </nav>
      </section>
    </main>
  )
}
