import { anchors, ui, useUI } from '../lib/store'
import { cycle, services } from '../content/site'
import { supportedSpecialties, specialtiesCopy } from '../content/specialties'
import { ISSUE_LABELS, INJURY_LABELS } from '../content/labels'

const reg = (id: string) => (el: HTMLElement | null) => { if (el) anchors.set(id, el); else anchors.delete(id) }

/**
 * Labels pinned to objects in the 3D world. These duplicate content that is
 * fully available in the page itself (tabs, lists), so they're hidden from
 * assistive tech and skipped by keyboard focus; they exist for pointer/touch.
 */
export function Hud() {
  const stage = useUI((s) => s.activeStage)
  const service = useUI((s) => s.activeService)
  const spec = useUI((s) => s.activeSpecialty)
  return (
    <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden" aria-hidden="true">
      {ISSUE_LABELS.map((l, i) => (
        <div key={l} ref={reg(`issue-${i}`)} className="anchor">
          <div className="flex items-center gap-2 whitespace-nowrap">
            <span className="h-1.5 w-1.5 rounded-full bg-coral" />
            <span className="rounded-full bg-midnight/70 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-coral/90 backdrop-blur" style={{ boxShadow: 'inset 0 0 0 1px rgba(242,106,75,.35)' }}>{l}</span>
          </div>
        </div>
      ))}

      {cycle.stages.map((s, i) => (
        <div key={s.key} ref={reg(`stage-${i}`)} className="anchor">
          <button
            tabIndex={-1}
            onPointerEnter={() => ui.set({ activeStage: i, stageLocked: true })}
            onClick={() => ui.set({ activeStage: i, stageLocked: true })}
            className={`pointer-events-auto flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-full px-3.5 py-2 font-mono text-[11px] uppercase tracking-[0.16em] backdrop-blur transition ${stage === i ? 'bg-teal text-midnight' : 'bg-midnight/60 text-mist/85 hover:text-white'}`}
            style={stage === i ? undefined : { boxShadow: 'inset 0 0 0 1px rgba(138,243,255,.25)' }}
          >
            <span className="opacity-70">{String(s.n).padStart(2, '0')}</span>{s.title}
          </button>
        </div>
      ))}

      {services.groups.map((g, i) => (
        <div key={g.key} ref={reg(`service-${i}`)} className="anchor">
          <button
            tabIndex={-1}
            onClick={() => ui.set({ activeService: i })}
            className={`pointer-events-auto min-h-[40px] whitespace-nowrap rounded-full bg-midnight/60 px-3.5 py-2 font-mono text-[10px] uppercase tracking-[0.16em] text-mist/80 backdrop-blur transition hover:text-white ${service === i ? 'hidden' : ''}`}
            style={{ boxShadow: 'inset 0 0 0 1px rgba(138,243,255,.2)' }}
          >
            {g.n} · {g.title}
          </button>
        </div>
      ))}

      {[...supportedSpecialties.map((s) => s.name), specialtiesCopy.more].map((name, i) => (
        <div key={name} ref={reg(`spec-${i}`)} className="anchor">
          <button
            tabIndex={-1}
            onPointerEnter={() => ui.set({ activeSpecialty: i })}
            onClick={() => ui.set({ activeSpecialty: i })}
            className={`pointer-events-auto min-h-[40px] whitespace-nowrap rounded-full px-3.5 py-2 font-mono text-[11px] uppercase tracking-[0.16em] backdrop-blur transition ${spec === i ? 'bg-white/90 text-midnight' : 'bg-midnight/60 text-mist/80'}`}
            style={spec === i ? undefined : { boxShadow: 'inset 0 0 0 1px rgba(138,243,255,.2)' }}
          >
            {name}
          </button>
        </div>
      ))}

      {INJURY_LABELS.map((l, i) => (
        <div key={l} ref={reg(`injury-${i}`)} className="anchor">
          <span className="block whitespace-nowrap rounded-md bg-midnight/70 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-cyan/90 backdrop-blur" style={{ boxShadow: 'inset 0 0 0 1px rgba(138,243,255,.25)' }}>{l}</span>
        </div>
      ))}
    </div>
  )
}
