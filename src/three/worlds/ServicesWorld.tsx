import { useFrame, useThree } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { ui } from '../../lib/store'
import { useWorld } from '../World'
import { createHolo } from '../materials/holo'
import { Holo } from '../Holo'
import { projectAnchor, hideAnchor, gate } from '../Anchors'
import { idCard, codeBrackets, coins, barChart } from '../icons'

const R = 3.4
const N = 4

/** One icon per service group, in the order of content/site.ts service groups. */
const ICONS = [
  idCard, // front end & patient access
  codeBrackets, // coding & claims
  coins, // payments & recovery
  barChart, // specialty billing & insight
]

export function ServicesWorld({ reduced }: { reduced: boolean }) {
  const { presence } = useWorld()
  const { camera, size } = useThree()
  const carousel = useRef<THREE.Group>(null)
  const slots = useRef<(THREE.Group | null)[]>([])
  const spin = useRef<(THREE.Group | null)[]>([])
  const mats = useMemo(() => Array.from({ length: N }, (_, i) => createHolo({ color: i % 2 ? '#EEF4F8' : '#5FE3DB', size: 1.0, lines: 0.5 })), [])
  const halo = useMemo(() => createHolo({ color: '#5FE3DB', size: 0.7, lines: 0 }), [])
  const tmp = useMemo(() => new THREE.Vector3(), [])

  useFrame((state, dt) => {
    const pr = presence()
    if (pr <= 0) { for (let i = 0; i < N; i++) hideAnchor(`service-${i}`); return }
    const t = state.clock.elapsedTime
    const active = ui.get().activeService
    if (carousel.current) {
      const target = -(active / N) * Math.PI * 2
      let cur = carousel.current.rotation.y
      const diff = Math.atan2(Math.sin(target - cur), Math.cos(target - cur))
      cur += diff * (1 - Math.exp(-(reduced ? 50 : 3.5) * dt))
      carousel.current.rotation.y = cur
    }
    halo.uniforms.uFade.value = pr
    for (let i = 0; i < N; i++) {
      const on = i === active
      const m = mats[i]
      m.uniforms.uFade.value = pr
      m.uniforms.uGlow.value = THREE.MathUtils.damp(m.uniforms.uGlow.value, on ? 0.8 : 0, 5, dt)
      m.uniforms.uOpacity.value = THREE.MathUtils.damp(m.uniforms.uOpacity.value, on ? 1 : 0.4, 5, dt)
      const g = slots.current[i]
      const s = spin.current[i]
      if (s) {
        // the active icon turns to show its depth; the others idle
        s.rotation.y = Math.sin(t * (on ? 0.7 : 0.35) + i) * (on ? 0.6 : 0.3) - (carousel.current?.rotation.y ?? 0) - (i / N) * Math.PI * 2
        s.position.y = Math.sin(t * 0.9 + i * 1.7) * 0.12
      }
      if (g) {
        g.scale.setScalar(THREE.MathUtils.damp(g.scale.x, on ? 1.15 : 0.6, 5, dt))
        g.getWorldPosition(tmp)
        tmp.y -= on ? 1.9 : 1.15
        // label the side items only; the active one is named in the page, the far one is hidden behind it
        const behind = (i - active + N) % N === 2
        projectAnchor(`service-${i}`, tmp, camera, size.width, size.height, size.width < 768 || behind ? 0 : gate(pr) * (on ? 0 : 0.85))
      }
    }
  })

  return (
    <group position={[-1.2, 0.2, -1]}>
    <group ref={carousel}>
      <Holo mat={halo} rotation={[Math.PI / 2, 0, 0]} position={[0, -1.6, 0]} geo={() => new THREE.TorusGeometry(R, 0.01, 4, 256)} count={900} edges={0} seed={59} />
      {ICONS.map((geo, i) => {
        const a = (i / N) * Math.PI * 2
        return (
          <group key={i} position={[Math.sin(a) * R, 0, Math.cos(a) * R]}>
            <group ref={(el) => (slots.current[i] = el)}>
              <group ref={(el) => (spin.current[i] = el)}>
                <Holo mat={mats[i]} geo={geo} count={1500} seed={51 + i} />
              </group>
            </group>
          </group>
        )
      })}
    </group>
    </group>
  )
}
