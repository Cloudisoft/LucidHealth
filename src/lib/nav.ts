import { prefersReducedMotion } from './quality'

/** Scroll to a home section by id. */
export function scrollToSection(id: string, smooth = true) {
  const el = document.getElementById(id)
  if (!el) return false
  const top = id === 'home' ? 0 : el.getBoundingClientRect().top + scrollY - (innerWidth < 768 ? 64 : 24)
  window.scrollTo({ top, behavior: smooth && !prefersReducedMotion() ? 'smooth' : 'auto' })
  return true
}
