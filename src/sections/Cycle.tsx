import { useEffect, useRef, type KeyboardEvent } from 'react'
import { Section } from './Section'
import { SplitHeading, Reveal } from '../components/Reveal'
import { cycle } from '../content/site'
import { ui, useUI } from '../lib/store'
import { prefersReducedMotion } from '../lib/quality'
import { track } from '../lib/analytics'

export function Cycle() {
  const active = useUI((s) => s.activeStage)
  const locked = useUI((s) => s.stageLocked)
  const sec = useRef<HTMLDivElement>(null)
  const tabs = useRef<(HTMLButtonElement | null)[]>([])

  // self-guided tour until the visitor takes over
  useEffect(() => {
    if (locked || prefersReducedMotion()) return
    let visible = false
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting), { threshold: 0.35 })
    if (sec.current) io.observe(sec.current)
    const id = setInterval(() => { if (visible && !ui.get().stageLocked) ui.set({ activeStage: (ui.get().activeStage + 1) % cycle.stages.length }) }, 3800)
    return () => { clearInterval(id); io.disconnect() }
  }, [locked])

  const choose = (i: number) => { ui.set({ activeStage: i, stageLocked: true }); track('stage_view', { stage: cycle.stages[i].key }) }
  const onKey = (e: KeyboardEvent) => {
    const n = cycle.stages.length
    let i = active
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') i = (active + 1) % n
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') i = (active - 1 + n) % n
    else if (e.key === 'Home') i = 0
    else if (e.key === 'End') i = n - 1
    else return
    e.preventDefault()
    choose(i)
    tabs.current[i]?.focus()
  }
  const s = cycle.stages[active]

  return (
    <Section id="revenue-cycle" world={4} labelledBy="cycle-title">
      <div ref={sec}>
        <div className="scrim">
          <Reveal><p data-r className="eyebrow chapter mb-5">{cycle.eyebrow}</p></Reveal>
          <SplitHeading id="cycle-title" text={cycle.title} />
          <Reveal><p data-r className="lede mt-5">{cycle.body}</p></Reveal>
        </div>
        <div role="tablist" aria-label="Revenue cycle stages" className="mt-8 grid grid-cols-3 gap-2 sm:grid-cols-6" onKeyDown={onKey}>
          {cycle.stages.map((st, i) => (
            <button
              key={st.key}
              ref={(el) => (tabs.current[i] = el)}
              role="tab"
              id={`stage-tab-${i}`}
              aria-selected={active === i}
              aria-controls="stage-panel"
              tabIndex={active === i ? 0 : -1}
              onClick={() => choose(i)}
              onMouseEnter={() => choose(i)}
              className={`group relative flex min-h-[56px] flex-col items-start justify-center rounded-xl px-3 py-2 text-left transition duration-300 ${active === i ? 'bg-teal/15 text-white' : 'text-mist/60 hover:bg-white/5 hover:text-white'}`}
              style={{ boxShadow: active === i ? 'inset 0 0 0 1px rgba(63,214,207,.7)' : 'inset 0 0 0 1px rgba(238,244,248,.1)' }}
            >
              <span className="font-mono text-[10px] text-teal-light">{String(st.n).padStart(2, '0')}</span>
              <span className="font-display text-[13px] font-semibold leading-tight">{st.title}</span>
              {active === i && !locked && <span className="absolute inset-x-3 bottom-1 h-px origin-left animate-[grow_3.8s_linear] bg-teal-light/70" />}
            </button>
          ))}
        </div>
        <div id="stage-panel" role="tabpanel" aria-labelledby={`stage-tab-${active}`} className="glass-panel mt-3 p-6" aria-live="polite">
          <div key={s.key} className="animate-[fadein_.5s_ease]">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-teal-light">Stage {s.n} of {cycle.stages.length}</p>
            <h3 className="mt-2 font-display text-2xl font-semibold text-white">{s.title}</h3>
            <p className="mt-1 text-mist/70">{s.summary}</p>
            <ul className="mt-5 space-y-3">
              {s.items.map((it) => (
                <li key={it.name} className="flex gap-3">
                  <svg className="mt-1 shrink-0 text-teal-light" width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 7.5 5.5 11 12 3.5" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  <span><span className="font-semibold text-white">{it.name}.</span> <span className="text-mist/75">{it.body}</span></span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <p className="mt-4 flex items-start gap-3 text-sm text-mist/65">
          <svg className="mt-0.5 shrink-0 text-cyan" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M13 8a5 5 0 1 1-1.5-3.6M13 2.5v2.5h-2.5" stroke="currentColor" strokeWidth="1.4" fill="none" strokeLinecap="round" /></svg>
          {cycle.loop}
        </p>
      </div>
    </Section>
  )
}
