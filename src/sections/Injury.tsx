import { Section } from './Section'
import { SplitHeading, Reveal } from '../components/Reveal'
import { injury, cta, verified } from '../content/site'
import { supportedInjuryStates } from '../content/company'
import { useGo } from '../components/Nav'
import { track } from '../lib/analytics'

export function Injury() {
  const go = useGo()
  return (
    <Section id="accident-injury-billing" world={7} labelledBy="injury-title" tall>
      <div className="scrim">
        <Reveal><p data-r className="eyebrow chapter mb-5">{injury.eyebrow} · Our signature</p></Reveal>
        <SplitHeading id="injury-title" text="Accident & injury billing," accent="without the guesswork." />
        <Reveal><p data-r className="lede mt-6">{injury.body}</p></Reveal>
      </div>
      <h3 className="mt-10 font-mono text-[11px] uppercase tracking-[0.2em] text-mist/70">Why these cases are different</h3>
      <Reveal as="ul" className="mt-4 grid gap-2 sm:grid-cols-2">
        {injury.why.map((w, i) => (
          <li data-r key={w.title} className="glass-panel p-5">
            <span className="font-mono text-[10px] text-teal-light">{String(i + 1).padStart(2, '0')}</span>
            <p className="mt-1 font-display font-semibold text-white">{w.title}</p>
            <p className="mt-1 text-sm leading-relaxed text-mist/70">{w.body}</p>
          </li>
        ))}
      </Reveal>
      <Reveal className="glass-panel mt-3 p-6">
        <p data-r className="font-mono text-[11px] uppercase tracking-[0.2em] text-teal-light">How we handle it</p>
        <p data-r className="mt-2 text-white">{injury.workflow}</p>
        {verified.injuryWorkflowSteps && (
          <ol className="mt-5 space-y-4 border-l border-teal-light/30 pl-5">
            {injury.steps.map((s, i) => (
              <li data-r key={s.title} className="relative">
                <span className="absolute -left-[27px] top-1 flex h-3 w-3 items-center justify-center rounded-full bg-teal" aria-hidden="true" />
                <p className="font-semibold text-white"><span className="mr-2 font-mono text-xs text-teal-light">{i + 1}</span>{s.title}</p>
                <p className="text-sm text-mist/70">{s.body}</p>
              </li>
            ))}
          </ol>
        )}
      </Reveal>
      <Reveal className="mt-6">
        <p data-r className="text-sm leading-relaxed text-mist/75"><span className="font-semibold text-white">Who this helps: </span>{injury.whoHelps}</p>
        {supportedInjuryStates.length > 0 && (
          <p data-r className="mt-2 text-sm text-mist/75"><span className="font-semibold text-white">States we support: </span>{supportedInjuryStates.join(', ')}</p>
        )}
        <a data-r href="/contact" onClick={(e) => { e.preventDefault(); track('cta_click', { cta: 'injury_audit' }); go('/contact', 'contact') }} className="btn-primary mt-6">{cta.primary}</a>
      </Reveal>
    </Section>
  )
}
