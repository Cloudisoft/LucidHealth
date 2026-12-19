import { createContext, useContext, useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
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

/**
 * Places children at a world's center and hides them entirely when the camera
 * is far away, so only nearby worlds cost GPU time.
 */
export function World({ index, span = [index, index], reach = 1.35, children }: { index: number; span?: [number, number]; reach?: number; children: ReactNode }) {
  const ref = useRef<Group>(null)
  const ctx = useRef<WorldCtx>({
    presence: () => {
      const w = frame.worldSmooth
      const d = w < span[0] ? span[0] - w : w > span[1] ? w - span[1] : 0
      return Math.max(0, 1 - d / reach)
    },
    local: () => frame.worldSmooth - index,
  }).current

  useFrame(() => {
    if (ref.current) ref.current.visible = ctx.presence() > 0.001
  })

  const c = WORLDS[index].center
  return (
    <group ref={ref} position={[c.x, c.y, c.z]}>
      <Ctx.Provider value={ctx}>{children}</Ctx.Provider>
    </group>
  )
}
