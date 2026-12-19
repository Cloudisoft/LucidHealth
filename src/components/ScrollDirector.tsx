import { useEffect } from 'react'
import { frame, ui } from '../lib/store'
import { useLocation } from 'react-router-dom'

/**
 * Maps native scroll position onto the continuous world coordinate the camera
 * follows. Scrolling stays 100% native (no hijacking): we only *read* it.
 * The coordinate is interpolated between the vertical centers of sections.
 */
export function ScrollDirector({ reduced }: { reduced: boolean }) {
  const { pathname } = useLocation()

  useEffect(() => {
    let raf = 0
    let lastY = scrollY
    // land in place on a fresh route instead of flying through every world
    const snapUntil = performance.now() + 700
    const compute = () => {
      raf = 0
      const mode = ui.get().mode
      const jump = performance.now() < snapUntil
      if (mode.kind === 'specialty') { frame.world = 6; if (jump) { frame.worldSmooth = 6; frame.snap = true } frame.invalidate?.(); return }
      if (mode.kind === 'page') { frame.world = 10; if (jump) { frame.worldSmooth = 10; frame.snap = true } frame.invalidate?.(); return }
      const els = Array.from(document.querySelectorAll<HTMLElement>('[data-world]'))
      if (!els.length) return
      const vc = innerHeight / 2
      const pts = els.map((el) => {
        const r = el.getBoundingClientRect()
        // anchor at the section's top-third for tall sections, its center for short ones
        const anchor = r.height > innerHeight * 1.2 ? r.top + innerHeight * 0.55 : r.top + r.height / 2
        return { c: anchor, w: Number(el.dataset.world), end: r.bottom }
      })
      let w = pts[0].w
      if (vc <= pts[0].c) w = pts[0].w
      else if (vc >= pts[pts.length - 1].c) w = pts[pts.length - 1].w
      else {
        for (let i = 0; i < pts.length - 1; i++) {
          const a = pts[i], b = pts[i + 1]
          if (vc >= a.c && vc <= b.c) {
            const f = (vc - a.c) / Math.max(1, b.c - a.c)
            w = a.w + (b.w - a.w) * f
            break
          }
        }
      }
      frame.world = w
      if (performance.now() < snapUntil) { frame.worldSmooth = w; frame.snap = true }
      frame.velocity = frame.velocity * 0.8 + (scrollY - lastY) * 0.2
      lastY = scrollY
      frame.invalidate?.()
    }
    const schedule = () => { if (!raf) raf = requestAnimationFrame(compute) }
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      frame.pointer.x = (e.clientX / innerWidth) * 2 - 1
      frame.pointer.y = -(e.clientY / innerHeight) * 2 + 1
    }
    addEventListener('scroll', schedule, { passive: true })
    addEventListener('resize', schedule)
    addEventListener('pointermove', onPointer, { passive: true })
    const unsub = ui.subscribe(schedule)
    const ro = new ResizeObserver(schedule)
    ro.observe(document.body)
    schedule()
    return () => {
      removeEventListener('scroll', schedule)
      removeEventListener('resize', schedule)
      removeEventListener('pointermove', onPointer)
      unsub()
      ro.disconnect()
      if (raf) cancelAnimationFrame(raf)
    }
  }, [pathname, reduced])

  return null
}
