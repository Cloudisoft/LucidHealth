import { useEffect, useRef, useState } from 'react'
import { Reveal, SplitHeading } from '../components/Reveal'
import { prefersReducedMotion } from '../lib/quality'
import { track } from '../lib/analytics'
import { film } from '../content/site'

/**
 * Thirty-second motion film of what Lucid Health does (rendered from film/ by
 * scripts/render-film.mjs). Plays muted and inline while on screen; paused otherwise.
 * With reduced motion it waits for the visitor to press play. The on-screen text is
 * also listed below the film so it is available without watching.
 */
export function Film() {
  const video = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(false)
  const [userPaused, setUserPaused] = useState(false)

  useEffect(() => {
    const v = video.current
    if (!v || prefersReducedMotion()) return
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !userPaused) v.play().catch(() => {})
      else v.pause()
    }, { threshold: 0.45 })
    io.observe(v)
    return () => io.disconnect()
  }, [userPaused])

  const toggle = () => {
    const v = video.current
    if (!v) return
    if (v.paused) { setUserPaused(false); v.play().catch(() => {}); track('film_play') }
    else { setUserPaused(true); v.pause() }
  }

  return (
    <section id="film" aria-labelledby="film-title" className="relative px-5 py-24 sm:px-10 lg:px-[7vw] lg:py-32">
      <div className="mx-auto max-w-[78rem]">
        <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <Reveal><p data-r className="eyebrow chapter mb-5">{film.eyebrow}</p></Reveal>
            <SplitHeading id="film-title" text={film.title} />
          </div>
          <Reveal><p data-r className="lede max-w-[26rem] lg:text-right">{film.body}</p></Reveal>
        </div>

        <Reveal className="mt-10">
          <div data-r className="photo-card relative aspect-video !rounded-[1.75rem]">
            <video
              ref={video}
              className="h-full w-full object-cover"
              muted
              loop
              playsInline
              preload="metadata"
              poster="/media/lucid-health-film-poster.jpg"
              aria-describedby="film-transcript"
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
            >
              <source src="/media/lucid-health-film-960.mp4" type="video/mp4" media="(max-width: 767px)" />
              <source src="/media/lucid-health-film-960.webm" type="video/webm" media="(max-width: 767px)" />
              <source src="/media/lucid-health-film.mp4" type="video/mp4" />
              <source src="/media/lucid-health-film.webm" type="video/webm" />
            </video>
            <button
              onClick={toggle}
              className="absolute bottom-3 right-3 z-[3] flex h-10 items-center gap-2.5 rounded-full px-3.5 sm:bottom-4 sm:right-4 sm:h-12 sm:gap-3 sm:px-4 font-mono text-[11px] uppercase tracking-[0.16em] text-white backdrop-blur-md transition hover:bg-white/10"
              style={{ background: 'rgba(7,20,38,.55)', boxShadow: 'inset 0 0 0 1px rgba(138,243,255,.3)' }}
              aria-label={playing ? 'Pause film' : 'Play film'}
            >
              {playing ? (
                <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M4 2.5v9M10 2.5v9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
              ) : (
                <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3.5 2.2v9.6L11.8 7z" fill="currentColor" /></svg>
              )}
              <span className="hidden sm:inline">{playing ? 'Pause' : 'Play'} · </span>0:30
            </button>
          </div>
        </Reveal>

        <details id="film-transcript" className="group mt-5 max-w-3xl text-sm text-mist/70">
          <summary className="flex cursor-pointer list-none items-center gap-3 font-mono text-[11px] uppercase tracking-[0.18em] text-teal-light">
            <span className="transition group-open:rotate-90" aria-hidden="true">›</span> What the film shows
          </summary>
          <ol className="mt-4 space-y-2 border-l border-white/10 pl-5">
            {film.transcript.map((line) => <li key={line}>{line}</li>)}
          </ol>
          <p className="mt-3 text-xs italic text-mist/50">{film.note}</p>
        </details>
      </div>
    </section>
  )
}
