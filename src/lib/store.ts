/**
 * A tiny mutable store shared by the DOM and the WebGL scene.
 * Values that change every frame (scroll position, pointer) are read inside
 * useFrame and never trigger React renders. Discrete UI state (active stage,
 * active service, mode) uses subscribe/useSyncExternalStore.
 */
import { useSyncExternalStore } from 'react'

export type Mode = { kind: 'home' } | { kind: 'specialty'; slug: string } | { kind: 'page' }

interface UIState {
  activeStage: number // 0..5 revenue-cycle stage
  stageLocked: boolean // user has interacted; stop auto-advancing
  activeService: number // 0..3
  activeSpecialty: number // index into supported specialties
  mode: Mode
  webgl: 'pending' | 'ok' | 'failed' | 'off'
  formed: boolean // hero particles have formed
}

export const frame = {
  /** Continuous world coordinate: 0 = hero, 1 = visit, ... 10 = contact */
  world: 0,
  /** Smoothed world coordinate (eased toward `world`) */
  worldSmooth: 0,
  /** Pointer in normalized device coords (-1..1) */
  pointer: { x: 0, y: 0 },
  pointerSmooth: { x: 0, y: 0 },
  /** Scroll velocity (px/frame, smoothed) */
  velocity: 0,
  /** Set by the canvas: request frames when rendering on demand (reduced motion) */
  invalidate: null as null | (() => void),
  /** When set, the camera jumps to its target instead of flying (direct page loads) */
  snap: false,
  /** true while post-processing renders through a linear target (sky colours are converted for it) */
  postfx: false,
}

let state: UIState = {
  activeStage: 0,
  stageLocked: false,
  activeService: 0,
  activeSpecialty: 0,
  mode: { kind: 'home' },
  webgl: 'pending',
  formed: false,
}

const listeners = new Set<() => void>()

export const ui = {
  get: () => state,
  set(patch: Partial<UIState>) {
    let changed = false
    for (const k in patch) {
      if ((state as never)[k] !== (patch as never)[k]) changed = true
    }
    if (!changed) return
    state = { ...state, ...patch }
    listeners.forEach((l) => l())
  },
  subscribe(l: () => void) {
    listeners.add(l)
    return () => listeners.delete(l)
  },
}

export function useUI<T>(select: (s: UIState) => T): T {
  return useSyncExternalStore(ui.subscribe, () => select(state), () => select(state))
}

/** Screen-anchored DOM labels that follow 3D objects. Written by the scene each frame. */
export const anchors = new Map<string, HTMLElement>()
