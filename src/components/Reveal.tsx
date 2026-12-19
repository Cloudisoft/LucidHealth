import { useEffect, useLayoutEffect, useRef, type ElementType, type ReactNode, type RefObject } from 'react'

/*
 * Scroll reveals run on one shared IntersectionObserver and plain CSS transitions
 * (see .rv / .sh in index.css). Nothing is measured on the main thread, so
 * a page with dozens of reveals loads without the style-recalculation stalls a
 * tween library causes on phones. Reduced motion shows everything at once.
 */
const seen = new WeakMap<Element, () => void>()
let io: IntersectionObserver | null = null
function observe(el: Element, onIn: () => void) {
  if (typeof IntersectionObserver === 'undefined') { onIn(); return () => {} }
  io ??= new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue
      seen.get(e.target)?.()
      seen.delete(e.target)
      io?.unobserve(e.target)
    }
  }, { rootMargin: '0px 0px -12% 0px' })
  seen.set(el, onIn)
  io.observe(el)
  return () => { seen.delete(el); io?.unobserve(el) }
}

function useReveal(ref: RefObject<HTMLElement>) {
  useEffect(() => {
    const el = ref.current
    if (!el) return
    return observe(el, () => el.classList.add('in'))
  }, [ref])
}

/** Heading whose words rise out of a mask as it enters the viewport. */
export function SplitHeading({ as: Tag = 'h2', text, accent, className = 'h-section', id }: { as?: ElementType; text: string; accent?: string; className?: string; id?: string }) {
  const ref = useRef<HTMLElement>(null)
  useReveal(ref)
  let n = 0
  const render = (s: string, cls?: string) =>
    s.split(' ').filter(Boolean).map((w, i) => (
      <span className="word" key={`${cls}-${i}`}>
        <span className={cls} style={{ ['--i' as string]: n++ }}>{w}&nbsp;</span>
      </span>
    ))
  // "Plain words *accent words*" → the starred part is set in the italic serif accent
  const [plain, marked] = text.includes('*') ? [text.slice(0, text.indexOf('*')), text.slice(text.indexOf('*') + 1).replace(/\*$/, '')] : [text, '']
  const label = `${plain}${marked}${accent ? ' ' + accent : ''}`.replace(/\s+/g, ' ').trim()
  return (
    <Tag ref={ref} className={`sh ${className}`} id={id} aria-label={label}>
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
    const el = ref.current
    if (!el) return
    const targets = el.querySelectorAll<HTMLElement>('[data-r]')
    if (!targets.length) el.classList.add('rv-self')
    targets.forEach((t, i) => t.style.setProperty('--i', String(i)))
  }, [])
  useReveal(ref)
  return <Tag ref={ref} className={`rv ${className ?? ''}`} style={{ ['--d' as string]: `${delay}s` }}>{children}</Tag>
}
