import { useRef, type KeyboardEvent } from 'react'
import { Section } from './Section'
import { SplitHeading, Reveal } from '../components/Reveal'
import { services, cta } from '../content/site'
import { ui, useUI } from '../lib/store'
import { useGo } from '../components/Nav'
import { track } from '../lib/analytics'
import { Photo } from '../components/Photo'
import { photos } from '../content/photos'

const GROUP_PHOTO = { access: photos.frontDesk, coding: photos.physicianReview, payments: photos.billingSpecialist, insight: photos.physicalTherapy } as const

export function Services() {
  const active = useUI((s) => s.activeService)
  const tabs = useRef<(HTMLButtonElement | null)[]>([])
  const go = useGo()
  const choose = (i: number) => { ui.set({ activeService: i }); track('service_view', { group: services.groups[i].key }) }
  const onKey = (e: KeyboardEvent) => {
    const n = services.groups.length
    let i = active
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') i = (active + 1) % n
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') i = (active - 1 + n) % n
    else return
    e.preventDefault(); choose(i); tabs.current[i]?.focus()
  }
  const g = services.groups[active]
  return (
    <Section id="services" world={5} labelledBy="services-title">
      <div className="scrim">
        <Reveal><p data-r className="eyebrow chapter mb-5">{services.eyebrow}</p></Reveal>
        <SplitHeading id="services-title" text={services.title} />
        <Reveal><p data-r className="lede mt-5">{services.body}</p></Reveal>
      </div>
      <div role="tablist" aria-label="Service groups" className="mt-8 grid grid-cols-2 gap-2" onKeyDown={onKey}>
        {services.groups.map((gr, i) => (
          <button
            key={gr.key}
            ref={(el) => (tabs.current[i] = el)}
            role="tab" id={`svc-tab-${i}`} aria-selected={active === i} aria-controls="svc-panel" tabIndex={active === i ? 0 : -1}
            onClick={() => choose(i)}
            className={`flex min-h-[64px] items-center gap-3 rounded-xl px-4 py-3 text-left transition ${active === i ? 'bg-teal/15 text-white' : 'text-mist/65 hover:bg-white/5 hover:text-white'}`}
            style={{ boxShadow: active === i ? 'inset 0 0 0 1px rgba(63,214,207,.7)' : 'inset 0 0 0 1px rgba(238,244,248,.1)' }}
          >
            <span className="font-mono text-[11px] text-teal-light">{gr.n}</span>
            <span className="font-display text-[14px] font-semibold leading-tight">{gr.title}</span>
          </button>
        ))}
      </div>
      <div id="svc-panel" role="tabpanel" aria-labelledby={`svc-tab-${active}`} className="glass-panel mt-3 overflow-hidden">
        <div key={g.key} className="animate-[fadein_.5s_ease]">
          <Photo photo={GROUP_PHOTO[g.key as keyof typeof GROUP_PHOTO] ?? photos.billingSpecialist} className="aspect-[21/9] !rounded-none !shadow-none" />
          <div className="p-6 pt-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-teal-light">{g.n} · Service group</p>
          <h3 className="mt-1 font-display text-2xl font-light tracking-[-0.02em] text-white">{g.title}</h3>
          <ul className="mt-4 divide-y divide-white/[0.07]">
            {g.lines.map((l) => (
              <li key={l.name} className="py-3">
                <p className="font-semibold text-white">{l.name}</p>
                <p className="mt-0.5 text-sm text-mist/70">{l.body}</p>
              </li>
            ))}
          </ul>
          </div>
        </div>
      </div>
      <Reveal className="mt-4 rounded-2xl border border-dashed border-teal-light/40 p-5">
        <p data-r className="font-mono text-[11px] uppercase tracking-[0.2em] text-teal-light">{services.alaCarte.label}</p>
        <p data-r className="mt-2 text-white">{services.alaCarte.body}</p>
        <p data-r className="mt-1 text-sm text-mist/70">{services.alaCarte.audit}</p>
        <a data-r href="/contact" onClick={(e) => { e.preventDefault(); track('cta_click', { cta: 'services_audit' }); go('/contact', 'contact') }} className="btn-primary mt-5">{cta.primary}</a>
      </Reveal>
    </Section>
  )
}
