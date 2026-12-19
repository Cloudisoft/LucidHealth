import { useLayoutEffect, useRef, type ElementType, type ReactNode } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { prefersReducedMotion } from '../lib/quality'

gsap.registerPlugin(ScrollTrigger)

/** Heading whose words rise out of a mask as it enters the viewport. */
export function SplitHeading({ as: Tag = 'h2', text, accent, className = 'h-section', id }: { as?: ElementType; text: string; accent?: string; className?: string; id?: string }) {
  const ref = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    if (!ref.current || prefersReducedMotion()) return
    const words = ref.current.querySelectorAll('.word > span')
    const ctx = gsap.context(() => {
      gsap.from(words, {
        yPercent: 110, rotate: 4, duration: 1.1, ease: 'expo.out', stagger: 0.045,
        scrollTrigger: { trigger: ref.current, start: 'top 85%' },
      })
    })
    return () => ctx.revert()
  }, [text])
  const render = (s: string, cls?: string) =>
    s.split(' ').filter(Boolean).map((w, i) => (
      <span className="word" key={`${cls}-${i}`}>
        <span className={cls}>{w}&nbsp;</span>
      </span>
    ))
  // "Plain words *accent words*" → the starred part is set in the italic serif accent
  const [plain, marked] = text.includes('*') ? [text.slice(0, text.indexOf('*')), text.slice(text.indexOf('*') + 1).replace(/\*$/, '')] : [text, '']
  const label = `${plain}${marked}${accent ? ' ' + accent : ''}`.replace(/\s+/g, ' ').trim()
  return (
    <Tag ref={ref} className={className} id={id} aria-label={label}>
      <span aria-hidden="true">
        {render(plain)}
        {marked && render(marked, 'accent')}
        {accent && (<><br />{render(accent, 'accent')}</>)}
      </span>
    </Tag>
  )
}

/** Fades/slides children in on scroll (staggered over `[data-r]` descendants). */
export function Reveal({ children, className, as: Tag = 'div', delay = 0 }: { children: ReactNode; className?: string; as?: ElementType; delay?: number }) {
  const ref = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    if (!ref.current || prefersReducedMotion()) return
    const targets = ref.current.querySelectorAll('[data-r]')
    const ctx = gsap.context(() => {
      gsap.from(targets.length ? targets : ref.current, {
        y: 28, opacity: 0, filter: 'blur(6px)', duration: 1, ease: 'power3.out', stagger: 0.07, delay,
        scrollTrigger: { trigger: ref.current, start: 'top 88%' },
      })
    })
    return () => ctx.revert()
  }, [delay])
  return <Tag ref={ref} className={className}>{children}</Tag>
}
