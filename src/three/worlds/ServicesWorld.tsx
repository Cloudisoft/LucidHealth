import { useFrame, useThree } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { ui } from '../../lib/store'
import { useWorld } from '../World'
import { createGlass, createGlow, createInstancedGlow } from '../materials/glass'
import { projectAnchor, hideAnchor, gate } from '../Anchors'
import { WORLDS } from '../layout'

const R = 4.6
const N = 4

function Gateway({ mat, glow }: { mat: THREE.Material; glow: THREE.Material }) {
  const ref = useRef<THREE.Group>(null)
  useFrame((_, dt) => {
    const g = ref.current
    if (!g) return
    g.children[0].rotation.y += dt * 0.3
    g.children[1].rotation.x += dt * 0.22
    g.children[2].rotation.y -= dt * 0.18
  })
  return (
    <group ref={ref}>
      <mesh material={mat}><torusGeometry args={[1.5, 0.09, 24, 96]} /></mesh>
      <mesh material={mat}><torusGeometry args={[1.15, 0.07, 24, 96]} /></mesh>
      <mesh material={mat} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.8, 0.05, 24, 96]} /></mesh>
      <mesh material={glow} scale={0.18}><sphereGeometry args={[1, 24, 16]} /></mesh>
    </group>
  )
}

function Lattice({ mat, glow }: { mat: THREE.Material; glow: THREE.Material }) {
  const ref = useRef<THREE.Group>(null)
  useFrame((s) => {
    ref.current?.children.forEach((c, i) => {
      if (i < 5) c.position.x = Math.sin(s.clock.elapsedTime * 0.8 + i * 0.9) * 0.12
    })
  })
  return (
    <group ref={ref} rotation={[0.2, 0.5, 0]}>
      {Array.from({ length: 5 }, (_, i) => (
        <mesh key={i} material={mat} position={[0, -1 + i * 0.5, 0]}><boxGeometry args={[2.1, 0.08, 1.4]} /></mesh>
      ))}
      {Array.from({ length: 5 }, (_, i) => (
        <mesh key={`l${i}`} material={glow} position={[0, -0.95 + i * 0.5, 0]}><boxGeometry args={[1.6, 0.012, 0.012]} /></mesh>
      ))}
    </group>
  )
}

function Flow({ mat, glowMat }: { mat: THREE.Material; glowMat: THREE.ShaderMaterial }) {
  const inst = useRef<THREE.InstancedMesh>(null)
  const COUNT = 26
  const m = useMemo(() => new THREE.Matrix4(), [])
  const q = useMemo(() => new THREE.Quaternion(), [])
  const p = useMemo(() => new THREE.Vector3(), [])
  const s = useMemo(() => new THREE.Vector3(1, 1, 1), [])
  useFrame((st) => {
    const t = st.clock.elapsedTime
    for (let i = 0; i < COUNT; i++) {
      const u = ((i / COUNT + t * 0.05) % 1)
      const a = u * Math.PI * 4
      p.set(Math.cos(a) * 1.1, -1.4 + u * 2.8, Math.sin(a) * 1.1)
      q.setFromEuler(new THREE.Euler(0.4, -a, 0))
      const k = Math.sin(u * Math.PI)
      s.set(k, k, k)
      m.compose(p, q, s)
      inst.current?.setMatrixAt(i, m)
    }
    if (inst.current) inst.current.instanceMatrix.needsUpdate = true
  })
  return (
    <group>
      <instancedMesh ref={inst} args={[undefined, undefined, COUNT]} material={glowMat} frustumCulled={false}>
        <cylinderGeometry args={[0.22, 0.22, 0.05, 32]} />
      </instancedMesh>
      <mesh material={mat}><cylinderGeometry args={[0.28, 0.28, 3.2, 32, 1, true]} /></mesh>
    </group>
  )
}

function Prism({ mat, glow }: { mat: THREE.Material; glow: THREE.Material }) {
  const ref = useRef<THREE.Group>(null)
  useFrame((_, dt) => { if (ref.current) ref.current.rotation.y += dt * 0.35 })
  return (
    <group ref={ref}>
      <mesh material={mat} scale={[1, 1.6, 1]}><octahedronGeometry args={[1.05, 0]} /></mesh>
      <mesh material={glow} scale={[0.3, 0.5, 0.3]}><octahedronGeometry args={[1, 0]} /></mesh>
      {Array.from({ length: 3 }, (_, i) => (
        <mesh key={i} material={mat} rotation={[Math.PI / 2 + i * 0.5, i * 1.1, 0]}><torusGeometry args={[1.6 + i * 0.18, 0.008, 6, 128]} /></mesh>
      ))}
    </group>
  )
}

export function ServicesWorld({ reduced }: { reduced: boolean }) {
  const { presence } = useWorld()
  const { camera, size } = useThree()
  const carousel = useRef<THREE.Group>(null)
  const slots = useRef<(THREE.Group | null)[]>([])
  const glass = useMemo(() => Array.from({ length: N }, () => createGlass({ color: '#8AF3FF', rim: 1.25, body: 0.05, power: 2.1 })), [])
  const glows = useMemo(() => Array.from({ length: N }, () => createGlow('#3FD6CF', 1.8)), [])
  const flowGlow = useMemo(() => createInstancedGlow(1.6), [])
  const tmp = useMemo(() => new THREE.Vector3(), [])

  useFrame((state, dt) => {
    const pr = presence()
    if (pr <= 0) { for (let i = 0; i < N; i++) hideAnchor(`service-${i}`); return }
    const active = ui.get().activeService
    if (carousel.current) {
      const target = -(active / N) * Math.PI * 2
      // shortest rotation path
      let cur = carousel.current.rotation.y
      const diff = Math.atan2(Math.sin(target - cur), Math.cos(target - cur))
      cur += diff * (1 - Math.exp(-(reduced ? 50 : 3.5) * dt))
      carousel.current.rotation.y = cur
    }
    for (let i = 0; i < N; i++) {
      const on = i === active
      glass[i].uniforms.uFade.value = pr
      glass[i].uniforms.uTime.value = state.clock.elapsedTime
      glass[i].uniforms.uGlow.value = THREE.MathUtils.damp(glass[i].uniforms.uGlow.value, on ? 0.8 : 0, 5, dt)
      glass[i].uniforms.uOpacity.value = THREE.MathUtils.damp(glass[i].uniforms.uOpacity.value, on ? 1 : 0.35, 5, dt)
      glows[i].uniforms.uFade.value = pr * (on ? 1 : 0.3)
      const g = slots.current[i]
      if (g) {
        g.scale.setScalar(THREE.MathUtils.damp(g.scale.x, on ? 1.15 : 0.62, 5, dt))
        g.getWorldPosition(tmp)
        tmp.y -= on ? 2.6 : 1.5
        projectAnchor(`service-${i}`, tmp, camera, size.width, size.height, gate(pr) * (on ? 0 : 0.85))
      }
    }
    flowGlow.uniforms.uFade.value = pr * (active === 2 ? 1 : 0.35)
    void WORLDS
  })

  const forms = [Gateway, Lattice, null, Prism]
  return (
    <group ref={carousel}>
      {Array.from({ length: N }, (_, i) => {
        const a = (i / N) * Math.PI * 2
        const F = forms[i]
        return (
          <group key={i} position={[Math.sin(a) * R, 0, Math.cos(a) * R]}>
            <group ref={(el) => (slots.current[i] = el)}>
              {F ? <F mat={glass[i]} glow={glows[i]} /> : <Flow mat={glass[i]} glowMat={flowGlow} />}
            </group>
          </group>
        )
      })}
    </group>
  )
}
