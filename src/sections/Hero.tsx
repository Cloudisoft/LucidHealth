import { hero, cta } from '../content/site'
import { useGo } from '../components/Nav'
import { track } from '../lib/analytics'

export function Hero() {
  const go = useGo()
  return (
    <section id="home" data-world={0} aria-labelledby="hero-title" className="relative flex min-h-[100svh] items-end px-5 pb-[max(2.5rem,env(safe-area-inset-bottom))] pt-[40svh] sm:px-10 lg:items-center lg:px-[7vw] lg:pb-0 lg:pt-28">
      <div className="scrim relative z-10 max-w-[46rem]">
        <p className="eyebrow intro mb-6 max-w-[22rem] leading-relaxed sm:max-w-none" style={{ animationDelay: '0.5s' }}>
          <span className="mr-3 inline-block h-px w-8 translate-y-[-3px] bg-teal-light align-middle" />
          {hero.eyebrow}
        </p>
        <h1 id="hero-title" className="h-display text-[clamp(2.5rem,5.6vw,5.6rem)] uppercase leading-[0.95]">
          <span className="intro block" style={{ animationDelay: '0.75s' }}>{hero.lines[0]}</span>
          <span className="intro accent block" style={{ animationDelay: '0.95s' }}>{hero.lines[1]}</span>
          <span className="intro accent block" style={{ animationDelay: '1.1s' }}>{hero.lines[2]}</span>
        </h1>
        <p className="lede intro mt-7 max-w-[34rem]" style={{ animationDelay: '1.25s' }}>{hero.body}</p>
        <div className="intro mt-9 flex flex-col gap-3 sm:flex-row" style={{ animationDelay: '1.5s' }}>
          <a href="/contact" onClick={(e) => { e.preventDefault(); track('cta_click', { cta: 'hero_audit' }); go('/contact', 'contact') }} className="btn-primary">
            {cta.primary}
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10m-4-4 4 4-4 4" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </a>
          <a href="/services" onClick={(e) => { e.preventDefault(); track('cta_click', { cta: 'hero_services' }); go('/services', 'services') }} className="btn-ghost">
            {cta.secondary}
          </a>
        </div>
      </div>
      <div className="intro pointer-events-none absolute bottom-8 right-8 hidden items-center gap-4 lg:flex" style={{ animationDelay: '2.2s' }} aria-hidden="true">
        <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-mist/60">Scroll to enter</span>
        <span className="cue-line relative block h-12 w-px overflow-hidden bg-white/15" />
      </div>
    </section>
  )
}
