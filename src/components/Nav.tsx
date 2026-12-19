import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Logo } from './Logo'
import { cta, company, navLinks, sections } from '../content/site'
import { frame } from '../lib/store'
import { track } from '../lib/analytics'
import { scrollToSection } from '../lib/nav'

export function useGo() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  return (to: string, section?: string) => {
    // the section is on this page (the home story, or its own page): glide to it
    if (section && document.getElementById(section) && (pathname === '/' || pathname === to)) scrollToSection(section)
    else navigate(to)
  }
}

const pillLinks = navLinks.filter((l) => l.section !== 'home')

export function Nav() {
  const [open, setOpen] = useState(false)
  const [shown, setShown] = useState(false)
  const go = useGo()
  const navigate = useNavigate()
  const panel = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const rail = useRef<HTMLOListElement>(null)
  const pill = useRef<HTMLDivElement>(null)
  const { pathname } = useLocation()
  const onHome = pathname === '/'
  const showPill = !pathname.startsWith('/specialties/') && !['/privacy', '/terms', '/compliance'].includes(pathname)

  // the navigation surfaces as the opening sequence settles
  useEffect(() => { const t = setTimeout(() => setShown(true), 700); return () => clearTimeout(t) }, [])

  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    document.body.style.overflow = 'hidden'
    const first = panel.current?.querySelector<HTMLElement>('a,button')
    first?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
      if (e.key === 'Tab' && panel.current) {
        const f = Array.from(panel.current.querySelectorAll<HTMLElement>('a,button'))
        const i = f.indexOf(document.activeElement as HTMLElement)
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus() }
        else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus() }
      }
    }
    addEventListener('keydown', onKey)
    return () => { removeEventListener('keydown', onKey); document.body.style.overflow = ''; (prev ?? trigger.current)?.focus() }
  }, [open])

  // progress rail follows the camera's journey
  useEffect(() => {
    let raf = 0
    const loop = () => {
      const items = rail.current?.children
      const w = Math.round(frame.world)
      if (items) {
        for (let i = 0; i < items.length; i++) items[i].setAttribute('data-active', String(sections[i].world === w))
      }
      // pill nav: the last primary section at or before the camera's position
      const links = pill.current?.querySelectorAll('a')
      if (links) {
        // the section whose top most recently passed the upper part of the viewport
        // (page order differs from menu order, so compare positions, not list index)
        let current = -1, best = -Infinity
        pillLinks.forEach((l, i) => {
          const el = document.getElementById(l.section)
          const top = el ? el.getBoundingClientRect().top : Infinity
          if (top < innerHeight * 0.45 && top > best) { best = top; current = i }
        })
        links.forEach((a, i) => a.setAttribute('data-active', String(i === current)))
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [])

  const click = (to: string, section: string) => { setOpen(false); go(to, section); track('nav_click', { to }) }

  return (
    <>
      <header className={`pointer-events-none fixed inset-x-0 top-0 z-40 flex items-center justify-between px-5 py-4 transition-all duration-1000 sm:px-8 sm:py-6 ${shown ? 'translate-y-0 opacity-100' : '-translate-y-3 opacity-0'}`}>
        <Link to="/" onClick={(e) => { if (pathname === '/') { e.preventDefault(); scrollToSection('home') } }} className="pointer-events-auto rounded-xl" aria-label="Lucid Health, home">
          <Logo />
        </Link>
        {showPill && (
          <nav ref={pill} aria-label="Primary" className="navpill pointer-events-auto absolute left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 items-center gap-0.5 rounded-full p-1.5 min-[1440px]:flex">
            {pillLinks.map((l) => (
              <a key={l.to} href={l.to} onClick={(e) => { e.preventDefault(); click(l.to, l.section) }}
                className="whitespace-nowrap rounded-full px-3.5 py-2 font-mono text-[10.5px] uppercase tracking-[0.16em] text-mist/65 transition hover:text-white">
                {l.label === 'Accident & Injury Billing' ? 'Accident & Injury' : l.label}
              </a>
            ))}
          </nav>
        )}
        <div className="pointer-events-auto flex items-center gap-3">
          <button onClick={() => click('/contact', 'contact')} className="btn-primary hidden !min-h-[44px] !px-5 !text-[11px] sm:inline-flex">
            {cta.primary}
          </button>
          <button
            ref={trigger}
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="site-menu"
            className="group relative flex h-12 w-12 items-center justify-center rounded-full bg-midnight/40 backdrop-blur-md transition hover:bg-deep/70"
            style={{ boxShadow: 'inset 0 0 0 1px rgba(138,243,255,.25)' }}
          >
            <span className="sr-only">{open ? 'Close menu' : 'Open menu'}</span>
            <span className={`absolute h-px w-5 bg-white transition duration-500 ${open ? 'rotate-45' : '-translate-y-[4px]'}`} />
            <span className={`absolute h-px w-5 bg-white transition duration-500 ${open ? '-rotate-45' : 'translate-y-[4px] scale-x-75 group-hover:scale-x-100'}`} />
          </button>
        </div>
      </header>

      {onHome && (
        <nav aria-label="Journey progress" className={`fixed right-6 top-1/2 z-30 hidden -translate-y-1/2 transition-opacity duration-1000 lg:block ${shown ? 'opacity-100' : 'opacity-0'}`}>
          <ol ref={rail} className="flex flex-col items-end gap-3">
            {sections.map((s) => (
              <li key={s.id} className="group flex items-center gap-3 data-[active=true]:[&_span:first-child]:opacity-100 data-[active=true]:[&_i]:w-7 data-[active=true]:[&_i]:bg-teal-light">
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-mist/70 opacity-0 transition group-hover:opacity-100">{s.label}</span>
                <button onClick={() => click(s.path, s.id)} className="flex h-6 items-center" aria-label={`Go to ${s.label}`}>
                  <i className="block h-px w-3 bg-mist/40 transition-all duration-500" />
                </button>
              </li>
            ))}
          </ol>
        </nav>
      )}

      <div
        id="site-menu"
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label="Site menu"
        className={`fixed inset-0 z-50 overflow-y-auto transition-[opacity,visibility] duration-700 ${open ? 'visible opacity-100' : 'invisible opacity-0'}`}
      >
        <div className="absolute inset-0 bg-midnight/90 backdrop-blur-2xl" onClick={() => setOpen(false)} />
        <div className="pointer-events-none absolute inset-0 opacity-60" style={{ background: 'radial-gradient(60% 60% at 80% 20%, rgba(18,163,160,.25), transparent 70%)' }} />
        <div className="relative mx-auto flex min-h-full max-w-6xl flex-col justify-between px-6 pb-10 pt-24 sm:px-10 sm:pt-28">
          <button onClick={() => setOpen(false)} className="absolute right-5 top-4 flex h-12 w-12 items-center justify-center rounded-full sm:right-8 sm:top-6" style={{ boxShadow: 'inset 0 0 0 1px rgba(138,243,255,.25)' }}>
            <span className="sr-only">Close menu</span>
            <span className="absolute h-px w-5 rotate-45 bg-white" />
            <span className="absolute h-px w-5 -rotate-45 bg-white" />
          </button>
          <ul className="grid gap-1 sm:gap-2">
            {navLinks.map((l, i) => (
              <li key={l.to} className={`transition-all duration-700 ${open ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'}`} style={{ transitionDelay: open ? `${120 + i * 55}ms` : '0ms' }}>
                <a
                  href={l.to}
                  onClick={(e) => { e.preventDefault(); setOpen(false); navigate(l.to); track('nav_click', { to: l.to }) }}
                  className="group flex items-baseline gap-5 py-1.5 sm:gap-8"
                >
                  <span className="w-8 font-mono text-[11px] text-teal-light/80">{String(i + 1).padStart(2, '0')}</span>
                  <span className="font-display text-[clamp(1.9rem,5.4vw,4.2rem)] font-light leading-[1.05] tracking-[-0.035em] text-white/85 transition duration-500 group-hover:translate-x-2 group-hover:text-teal-light">{l.label}</span>
                </a>
              </li>
            ))}
          </ul>
          <div className={`mt-12 flex flex-col gap-6 border-t border-white/10 pt-8 transition-all delay-500 duration-700 sm:flex-row sm:items-end sm:justify-between ${open ? 'opacity-100' : 'opacity-0'}`}>
            <div className="space-y-1 text-sm text-mist/70">
              <p className="eyebrow mb-3">Medical billing &amp; revenue cycle management</p>
              {company.email && <p><a className="hover:text-white" href={`mailto:${company.email}`}>{company.email}</a></p>}
              {company.phone && <p><a className="hover:text-white" href={`tel:${company.phone.replace(/[^+\d]/g, '')}`}>{company.phone}</a></p>}
              {company.responseTime && <p>We reply {company.responseTime}.</p>}
              <p>Serving healthcare providers across the United States.</p>
              <p className="flex gap-4 pt-2 text-xs"><Link to="/privacy" onClick={() => setOpen(false)} className="hover:text-white">Privacy</Link><Link to="/terms" onClick={() => setOpen(false)} className="hover:text-white">Terms</Link><Link to="/compliance" onClick={() => setOpen(false)} className="hover:text-white">Compliance</Link></p>
            </div>
            <button onClick={() => click('/contact', 'contact')} className="btn-primary self-start">{cta.primary}</button>
          </div>
        </div>
      </div>
    </>
  )
}
