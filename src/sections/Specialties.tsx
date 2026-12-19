import { Link } from 'react-router-dom'
import { Section } from './Section'
import { SplitHeading, Reveal } from '../components/Reveal'
import { supportedSpecialties, specialtiesCopy } from '../content/specialties'
import { ui, useUI } from '../lib/store'
import { Photo } from '../components/Photo'
import { photos } from '../content/photos'

export function Specialties() {
  const active = useUI((s) => s.activeSpecialty)
  const set = (i: number) => ui.set({ activeSpecialty: i })
  return (
    <Section id="specialties" world={6} labelledBy="spec-title">
      <div className="scrim">
        <Reveal><p data-r className="eyebrow chapter mb-5">{specialtiesCopy.eyebrow}</p></Reveal>
        <SplitHeading id="spec-title" text={specialtiesCopy.title} />
        <Reveal><p data-r className="lede mt-5">{specialtiesCopy.body}</p></Reveal>
      </div>
      <Reveal className="mt-8">
        <div data-r><Photo photo={photos.physicalTherapy} tags={['Physical therapy']} className="aspect-[2/1]" /></div>
      </Reveal>
      <Reveal as="ul" className="mt-8 space-y-2">
        {supportedSpecialties.map((s, i) => (
          <li data-r key={s.slug}>
            <Link
              to={`/specialties/${s.slug}`}
              onMouseEnter={() => set(i)}
              onFocus={() => set(i)}
              className={`group flex min-h-[64px] items-center justify-between gap-4 rounded-xl px-5 py-4 transition ${active === i ? 'bg-teal/15' : 'hover:bg-white/5'}`}
              style={{ boxShadow: active === i ? 'inset 0 0 0 1px rgba(63,214,207,.7)' : 'inset 0 0 0 1px rgba(238,244,248,.1)' }}
            >
              <span>
                <span className="block font-mono text-[10px] uppercase tracking-[0.22em] text-teal-light">{s.tone}</span>
                <span className="font-display text-lg font-normal tracking-[-0.01em] text-white">{s.name}</span>
              </span>
              <span className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-mist/60 transition group-hover:text-white">
                View page
                <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" className="transition group-hover:translate-x-1"><path d="M3 8h10m-4-4 4 4-4 4" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </span>
            </Link>
          </li>
        ))}
        <li data-r>
          <div
            onMouseEnter={() => set(supportedSpecialties.length)}
            className={`rounded-xl px-5 py-4 transition ${active === supportedSpecialties.length ? 'bg-white/5' : ''}`}
            style={{ boxShadow: 'inset 0 0 0 1px rgba(238,244,248,.1)' }}
          >
            <span className="font-display text-lg font-semibold text-white">{specialtiesCopy.more}</span>
            <p className="mt-1 text-sm text-mist/70">{specialtiesCopy.moreBody}</p>
          </div>
        </li>
      </Reveal>
    </Section>
  )
}
