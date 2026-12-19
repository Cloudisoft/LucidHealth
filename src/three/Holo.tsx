import { forwardRef, useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { frame } from '../lib/store'
import { WORLDS } from './layout'
import { holoShared, sampleSurface, type HoloMaterial } from './materials/holo'

type GroupProps = JSX.IntrinsicElements['group']

interface HoloProps extends Omit<GroupProps, 'ref'> {
  /** builds the source shape once; it is sampled into particles and hairline edges */
  geo: () => THREE.BufferGeometry
  mat: HoloMaterial
  /** number of surface particles */
  count?: number
  /** crease angle for hairline edges in degrees; 0 turns edges off */
  edges?: number
  seed?: number
}

/** A form drawn as light: surface particles plus hairline edges. */
export const Holo = forwardRef<THREE.Group, HoloProps>(function Holo({ geo, mat, count = 900, edges = 28, seed = 1, ...rest }, ref) {
  const { pts, lines } = useMemo(() => {
    const src = geo()
    const pts = sampleSurface(src, count, seed)
    const lines = edges > 0 ? new THREE.EdgesGeometry(src, edges) : null
    src.dispose()
    return { pts, lines: lines && lines.getAttribute('position').count > 0 ? lines : null }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => () => { pts.dispose(); lines?.dispose() }, [pts, lines])
  return (
    <group ref={ref} {...rest}>
      <points geometry={pts} material={mat} frustumCulled={false} />
      {lines && <lineSegments geometry={lines} material={mat.userData.lines as THREE.Material} />}
    </group>
  )
})

/** Advances the shared holo uniforms once per frame (time, pixel ratio, focal distance). */
export function HoloClock() {
  useFrame((state) => {
    holoShared.uTime.value = state.clock.elapsedTime
    holoShared.uPixel.value = state.gl.getPixelRatio() * Math.min(1.4, state.size.height / 800)
    const i = Math.max(0, Math.min(WORLDS.length - 1, Math.round(frame.worldSmooth)))
    const target = WORLDS[i].cam.length() * (state.size.width < 768 ? WORLDS[i].mobileDolly : 1)
    holoShared.uFocus.value += (target - holoShared.uFocus.value) * 0.08
  })
  return null
}
