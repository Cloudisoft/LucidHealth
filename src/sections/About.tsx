import { Section } from './Section'
import { SplitHeading, Reveal } from '../components/Reveal'
import { about, verified } from '../content/site'
import { pricingModels, onboardingTimeline } from '../content/company'
import { Photo } from '../components/Photo'
import { photos } from '../content/photos'
import { Faq } from '../components/Faq'

export function About() {
  const models = verified.pricingModels ? pricingModels.filter((m) => m.offered) : []
  return (
    <Section id="about" world={9} labelledBy="about-title">
      <div className="scrim">
        <Reveal><p data-r className="eyebrow chapter mb-5">{about.eyebrow}</p></Reveal>
        <SplitHeading id="about-title" text={about.title} />
        <Reveal className="mt-6 space-y-4">
          {about.body.map((p) => <p data-r key={p} className="lede">{p}</p>)}
        </Reveal>
      </div>
      <Reveal className="mt-8 grid grid-cols-2 gap-3">
        <div data-r><Photo photo={photos.frontDesk} tags={['Front office']} className="aspect-[4/3]" sizes="(min-width: 1024px) 17rem, 46vw" /></div>
        <div data-r className="translate-y-6"><Photo photo={photos.billingSpecialist} tags={['Billing & follow-up']} className="aspect-[4/3]" sizes="(min-width: 1024px) 17rem, 46vw" /></div>
      </Reveal>
      <Reveal className="mt-12">
        <p data-r className="font-mono text-[11px] uppercase tracking-[0.2em] text-teal-light">Who we work with</p>
        <ul data-r className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {about.serve.map((s) => (
            <li key={s} className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-white/90" style={{ boxShadow: 'inset 0 0 0 1px rgba(238,244,248,.1)' }}>
              <span className="h-1 w-1 rounded-full bg-teal-light" aria-hidden="true" />{s}
            </li>
          ))}
        </ul>
      </Reveal>
      {verified.onboardingPlan && onboardingTimeline && (
        <p className="mt-6 text-sm text-mist/75">From kickoff to go-live: <span className="text-white">{onboardingTimeline}</span>.</p>
      )}
      {models.length > 0 && (
        <div className="glass-panel mt-6 p-6">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-teal-light">Pay the way that fits your practice</p>
          <ul className="mt-3 space-y-2">
            {models.map((m) => <li key={m.id} className="text-sm"><span className="font-semibold text-white">{m.title}. </span><span className="text-mist/70">{m.body}</span></li>)}
          </ul>
        </div>
      )}
      <Faq />
    </Section>
  )
}
