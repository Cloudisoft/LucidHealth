import seo from '../content/seo.json'
import { Reveal } from './Reveal'

/** Frequently asked questions; the same answers are published as FAQPage structured data. */
export function Faq() {
  return (
    <Reveal className="mt-14">
      <h3 data-r id="faq" className="font-mono text-[11px] uppercase tracking-[0.2em] text-teal-light">Frequently asked questions</h3>
      <div data-r className="mt-4 divide-y divide-white/10 rounded-2xl" style={{ boxShadow: 'inset 0 0 0 1px rgba(238,244,248,.1)', background: 'rgba(7,20,38,.55)' }}>
        {seo.faqs.map((f) => (
          <details key={f.q} className="group px-5 py-4">
            <summary className="flex cursor-pointer list-none items-start justify-between gap-4 text-[15px] text-white/90 [&::-webkit-details-marker]:hidden">
              {f.q}
              <span aria-hidden="true" className="mt-0.5 font-mono text-teal-light transition group-open:rotate-45">+</span>
            </summary>
            <p className="mt-3 text-sm leading-relaxed text-mist/75">{f.a}</p>
          </details>
        ))}
      </div>
    </Reveal>
  )
}
