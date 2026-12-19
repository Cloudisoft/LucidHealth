import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useWorld } from '../World'
import { createHolo } from '../materials/holo'
import { Holo } from '../Holo'
import { linkedRings } from '../icons'

const COLS = 22

export function FinaleWorld({ reduced }: { reduced: boolean }) {
  const { presence } = useWorld()
  const gyro = useRef<THREE.Group>(null)
  const colMat = useMemo(() => createHolo({ color: '#8AF3FF', size: 0.8, lines: 0.25 }), [])
  const ringMat = useMemo(() => createHolo({ color: '#3FD6CF', size: 0.9 }), [])
  const core = useMemo(() => createHolo({ color: '#EEF4F8', size: 0.9, lines: 0.55 }), [])

  useFrame((state, dt) => {
    const pr = presence()
    if (pr <= 0) return
    const t = state.clock.elapsedTime
    for (const m of [colMat, ringMat]) m.uniforms.uFade.value = pr
    core.uniforms.uFade.value = pr
    if (gyro.current && !reduced) {
      gyro.current.children[0].rotation.x += dt * 0.12
      gyro.current.children[1].rotation.y += dt * 0.09
      gyro.current.children[2].rotation.z += dt * 0.07
      gyro.current.children[3].rotation.y += dt * 0.3
      gyro.current.position.y = 1.8 + Math.sin(t * 0.4) * 0.15
    }
  })

  return (
    <group>
      {Array.from({ length: COLS }, (_, i) => {
        const a = Math.PI * (1.08 + (i / (COLS - 1)) * 0.84)
        const h = 9 + (i % 3) * 1.5
        return (
          <Holo key={i} mat={colMat} position={[Math.cos(a) * 15, -2.2 + h / 2, Math.sin(a) * 9 - 6]} geo={() => new THREE.BoxGeometry(0.22, h, 0.22)} count={260} seed={140 + i} />
        )
      })}
      <group ref={gyro} position={[0, 1.8, -1]}>
        <Holo mat={ringMat} geo={() => new THREE.TorusGeometry(2.4, 0.03, 6, 160)} count={700} edges={0} seed={170} />
        <Holo mat={ringMat} rotation={[Math.PI / 2, 0, 0]} geo={() => new THREE.TorusGeometry(2.0, 0.03, 6, 160)} count={600} edges={0} seed={171} />
        <Holo mat={ringMat} rotation={[0, Math.PI / 2, 0.6]} geo={() => new THREE.TorusGeometry(1.6, 0.03, 6, 160)} count={480} edges={0} seed={172} />
        <Holo mat={core} scale={1.05} geo={linkedRings} count={1400} edges={0} seed={173} />
      </group>
    </group>
  )
}
