import { Section } from './Section'
import { SplitHeading, Reveal } from '../components/Reveal'
import { trust, payers, verified } from '../content/site'
import { softwareExperience } from '../content/company'

export function Trust() {
  const practices = trust.practices.filter((p) => verified.security[p.key])
  return (
    <Section id="trust" world={8} labelledBy="trust-title">
      <div className="scrim">
        <Reveal><p data-r className="eyebrow chapter mb-5">{trust.eyebrow}</p></Reveal>
        <SplitHeading id="trust-title" text="Your patients’ information deserves" accent="a responsible process." />
        <Reveal><p data-r className="lede mt-6">{trust.body}</p></Reveal>
      </div>
      {practices.length > 0 && (
        <Reveal as="ul" className="mt-8 space-y-2">
          {practices.map((p) => (
            <li data-r key={p.key} className="glass-panel flex gap-4 p-5">
              <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-teal-light" aria-hidden="true" />
              <span><span className="font-semibold text-white">{p.title}. </span><span className="text-mist/70">{p.body}</span></span>
            </li>
          ))}
        </Reveal>
      )}
      <Reveal className="glass-panel mt-8 p-6">
        <p data-r className="font-mono text-[11px] uppercase tracking-[0.2em] text-teal-light">Payer experience</p>
        <ul data-r className="mt-3 flex flex-wrap gap-2">
          {payers.list.map((p) => (
            <li key={p} className="rounded-full px-3 py-1.5 text-xs text-mist/85" style={{ boxShadow: 'inset 0 0 0 1px rgba(238,244,248,.14)' }}>{p}</li>
          ))}
        </ul>
        <p data-r className="mt-3 text-xs italic text-mist/50">{payers.note}</p>
        {softwareExperience.length > 0 && (
          <>
            <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.2em] text-teal-light">Software our team has worked in</p>
            <p className="mt-2 text-sm text-mist/80">{softwareExperience.join(' · ')}</p>
            <p className="mt-2 text-xs italic text-mist/50">Listed to describe our team’s experience only. No partnership or endorsement is implied; all trademarks belong to their owners.</p>
          </>
        )}
      </Reveal>
    </Section>
  )
}
