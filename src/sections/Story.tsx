import { Section } from './Section'
import { SplitHeading, Reveal } from '../components/Reveal'
import { visit, challenge, clarity } from '../content/site'
import { Photo } from '../components/Photo'
import { photos } from '../content/photos'

export function Visit() {
  return (
    <Section id="visit" world={1} labelledBy="visit-title">
      <div className="scrim">
        <Reveal><p data-r className="eyebrow chapter mb-5">{visit.eyebrow}</p></Reveal>
        <SplitHeading id="visit-title" text={visit.title} />
        <Reveal><p data-r className="lede mt-6">{visit.body}</p></Reveal>
      </div>
      <Reveal className="mt-9">
        <div data-r><Photo photo={photos.physicianReview} tags={['The visit', 'Documentation']} /></div>
      </Reveal>
    </Section>
  )
}

export function Challenge() {
  return (
    <Section id="challenge" world={2} labelledBy="challenge-title" tall>
      <div className="scrim">
        <Reveal><p data-r className="eyebrow chapter mb-5 !text-coral">{challenge.eyebrow}</p></Reveal>
        <SplitHeading id="challenge-title" text={challenge.title} />
        <Reveal><p data-r className="lede mt-6">{challenge.body}</p></Reveal>
      </div>
      <Reveal as="dl" className="mt-10 space-y-3">
        {challenge.rows.map((r) => (
          <div data-r key={r.title} className="glass-panel grid gap-3 p-5 sm:grid-cols-[1fr_1fr] sm:gap-6">
            <div>
              <dt className="flex items-center gap-2.5 font-display text-[15px] font-semibold text-white">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-coral" aria-hidden="true" />{r.title}
              </dt>
              <dd className="mt-1.5 text-sm leading-relaxed text-mist/65">{r.problem}</dd>
            </div>
            <dd className="border-t border-white/10 pt-3 text-sm leading-relaxed text-mist/85 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
              <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.18em] text-teal-light">How Lucid Health helps</span>
              {r.help}
            </dd>
          </div>
        ))}
      </Reveal>
      <p className="mt-5 text-xs italic text-mist/50">{challenge.disclaimer}</p>
    </Section>
  )
}

export function Clarity() {
  return (
    <Section id="clarity" world={3} labelledBy="clarity-title">
      <div className="scrim">
        <Reveal><p data-r className="eyebrow chapter mb-5">{clarity.eyebrow}</p></Reveal>
        <SplitHeading id="clarity-title" text="Bring clarity to" accent="your revenue cycle." />
        <Reveal><p data-r className="lede mt-6">{clarity.body}</p></Reveal>
        <Reveal className="mt-8 flex flex-wrap gap-x-8 gap-y-3">
          {clarity.points.map((p, i) => (
            <span data-r key={p} className="flex items-center gap-3 font-mono text-xs uppercase tracking-[0.22em] text-white/90">
              <span className="text-teal-light">{String(i + 1).padStart(2, '0')}</span>{p}
            </span>
          ))}
        </Reveal>
      </div>
    </Section>
  )
}
