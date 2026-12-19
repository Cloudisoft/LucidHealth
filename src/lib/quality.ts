export type Tier = 'low' | 'medium' | 'high'

export interface Quality {
  tier: Tier
  mobile: boolean
  particles: number
  dust: number
  nodes: number
  postfx: boolean
  dpr: [number, number]
}

export function detectQuality(): Quality {
  const w = typeof window !== 'undefined' ? window.innerWidth : 1280
  const coarse = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches
  const mobile = coarse || w < 768
  const cores = (typeof navigator !== 'undefined' && navigator.hardwareConcurrency) || 4
  const mem = (typeof navigator !== 'undefined' && (navigator as Navigator & { deviceMemory?: number }).deviceMemory) || 8
  let tier: Tier = 'high'
  if (mobile || cores <= 4 || mem <= 4) tier = 'medium'
  if (mobile && (cores <= 4 || mem <= 3)) tier = 'low'
  const forced = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('quality') : null
  if (forced === 'low' || forced === 'medium' || forced === 'high') tier = forced
  return {
    tier,
    mobile,
    particles: tier === 'high' ? 22000 : tier === 'medium' ? 11000 : 6000,
    dust: tier === 'high' ? 2600 : tier === 'medium' ? 1500 : 800,
    nodes: tier === 'high' ? 72 : tier === 'medium' ? 54 : 38,
    postfx: tier !== 'low',
    dpr: tier === 'high' ? [1, 2] : tier === 'medium' ? [1, 1.5] : [1, 1.25],
  }
}

export function hasWebGL(): boolean {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

export const prefersReducedMotion = () =>
  typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
