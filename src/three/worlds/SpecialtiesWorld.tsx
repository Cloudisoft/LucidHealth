import { useFrame, useThree } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { ui } from '../../lib/store'
import { useWorld } from '../World'
import { createHolo } from '../materials/holo'
import { Holo } from '../Holo'
import { dumbbell, spine, capsules, medicalCross } from '../icons'
import { projectAnchor, hideAnchor, gate } from '../Anchors'
import { supportedSpecialties, type Specialty } from '../../content/specialties'

/** Slots: every supported specialty, then "multi-specialty & more". */
export const SPECIALTY_SLOTS = supportedSpecialties.length + 1

export function specialtyPosition(i: number, out: THREE.Vector3) {
  const n = SPECIALTY_SLOTS
  const x = (i - (n - 1) / 2) * 3.5
  return out.set(x, 0, -Math.abs(x) * 0.28)
}

/** Each specialty is drawn as a recognisable object. */
const ICON: Record<Specialty['form'], () => THREE.BufferGeometry> = {
  ribbon: dumbbell, // physical therapy: strength and rehab
  column: spine, // chiropractic
  waves: capsules, // pain management
  constellation: medicalCross, // multi-specialty & more
}

export function SpecialtiesWorld() {
  const { presence } = useWorld()
  const { camera, size } = useThree()
  const slots = useRef<(THREE.Group | null)[]>([])
  const dims = useRef<number[]>(Array(SPECIALTY_SLOTS).fill(1))
  const mats = useMemo(() => Array.from({ length: SPECIALTY_SLOTS }, (_, i) => createHolo({ color: i % 2 ? '#EEF4F8' : '#5FE3DB', size: 1.0, lines: 0.5 })), [])
  const spinners = useRef<(THREE.Group | null)[]>([])
  const tmp = useMemo(() => new THREE.Vector3(), [])

  useFrame((state, dt) => {
    const pr = presence()
    if (pr <= 0) { for (let i = 0; i < SPECIALTY_SLOTS; i++) hideAnchor(`spec-${i}`); return }
    const s = ui.get()
    const page = s.mode.kind === 'specialty'
    for (let i = 0; i < SPECIALTY_SLOTS; i++) {
      const on = i === s.activeSpecialty
      dims.current[i] = THREE.MathUtils.damp(dims.current[i], on ? 1 : page ? 0.15 : 0.45, 4, dt)
      const g = slots.current[i]
      if (g) {
        g.scale.setScalar(THREE.MathUtils.damp(g.scale.x, on ? 1.12 : 0.85, 4, dt))
        g.position.y = Math.sin(state.clock.elapsedTime * 0.5 + i) * 0.15
        const sp = spinners.current[i]
        if (sp) sp.rotation.y = Math.sin(state.clock.elapsedTime * (on ? 0.6 : 0.35) + i) * 0.55
        mats[i].uniforms.uFade.value = pr * dims.current[i]
        mats[i].uniforms.uGlow.value = THREE.MathUtils.damp(mats[i].uniforms.uGlow.value, on ? 0.7 : 0, 4, dt)
        g.getWorldPosition(tmp)
        tmp.y -= 2.3
        projectAnchor(`spec-${i}`, tmp, camera, size.width, size.height, page ? 0 : gate(pr) * (on ? 1 : size.width < 1024 ? 0 : 0.7))
      }
    }
  })

  return (
    <group>
      {Array.from({ length: SPECIALTY_SLOTS }, (_, i) => (
        <group key={i} position={specialtyPosition(i, new THREE.Vector3())}>
          <group ref={(el) => (slots.current[i] = el)}>
            <group ref={(el) => (spinners.current[i] = el)} scale={i === 1 ? 1.05 : 1.15}>
              <Holo mat={mats[i]} geo={ICON[supportedSpecialties[i]?.form ?? 'constellation']} count={1800} seed={150 + i} />
            </group>
          </group>
        </group>
      ))}
    </group>
  )
}
