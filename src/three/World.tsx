import { createContext, useContext, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import type { Group } from 'three'
import { frame } from '../lib/store'
import { WORLDS } from './layout'

interface WorldCtx {
  /** 0..1 how present this world is (1 when the camera is on it) */
  presence: () => number
  /** signed distance in world-units from this world (negative = before it) */
  local: () => number
}

const Ctx = createContext<WorldCtx>({ presence: () => 1, local: () => 0 })
export const useWorld = () => useContext(Ctx)

type Idle = (cb: () => void, o?: { timeout: number }) => number
const idle: Idle = (cb, o) => {
  const ric = (window as Window & { requestIdleCallback?: Idle }).requestIdleCallback
  return ric ? ric(cb, o) : window.setTimeout(cb, 1)
}

/**
 * Places children at a world's center and hides them entirely when the camera
 * is far away, so only nearby worlds cost GPU time.
 *
 * Worlds are built progressively: the one the visitor lands on first, then the
 * others one by one in idle time, nearest first. A world the camera is
 * approaching is built at once. After building, its shaders are compiled while
 * it is still off screen, so arriving at it never stalls a frame. This keeps the
 * first seconds smooth on phones, where building everything at once froze the
 * page for well over a second.
 */
export function World({ index, span = [index, index], reach = 1.35, children }: { index: number; span?: [number, number]; reach?: number; children: ReactNode }) {
  const ref = useRef<Group>(null)
  const [built, setBuilt] = useState(() => frame.world >= span[0] - 0.5 && frame.world <= span[1] + 0.5)
  const ctx = useRef<WorldCtx>({
    presence: () => {
      const w = frame.worldSmooth
      const d = w < span[0] ? span[0] - w : w > span[1] ? w - span[1] : 0
      return Math.max(0, 1 - d / reach)
    },
    local: () => frame.worldSmooth - index,
  }).current

  const [lo, hi] = span
  useEffect(() => {
    if (built) return
    const dist = frame.world < lo ? lo - frame.world : frame.world > hi ? frame.world - hi : 0
    let id = 0
    const t = window.setTimeout(() => { id = idle(() => setBuilt(true), { timeout: 1500 }) }, 500 + dist * 260)
    return () => {
      window.clearTimeout(t)
      const cic = (window as Window & { cancelIdleCallback?: (n: number) => void }).cancelIdleCallback
      if (id) cic ? cic(id) : window.clearTimeout(id)
    }
  }, [built, lo, hi])

  useFrame(() => {
    const p = ctx.presence()
    if (!built && p > 0) setBuilt(true)
    if (ref.current) ref.current.visible = built && p > 0.001
  })

  const c = WORLDS[index].center
  return (
    <group ref={ref} position={[c.x, c.y, c.z]} visible={false}>
      {built && (
        <Ctx.Provider value={ctx}>
          {children}
          <Precompile target={ref} />
        </Ctx.Provider>
      )}
    </group>
  )
}

/** Compiles a freshly built world's shaders in the background (parallel where the GPU allows). */
function Precompile({ target }: { target: RefObject<Group> }) {
  const { gl, camera, scene } = useThree()
  useEffect(() => {
    const g = target.current
    if (!g) return
    const was = g.visible
    g.visible = true
    gl.compileAsync(g, camera, scene).catch(() => {})
    g.visible = was
  }, [gl, camera, scene, target])
  return null
}
