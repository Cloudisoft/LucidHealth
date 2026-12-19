import { useFrame, useThree } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { ui } from '../../lib/store'
import { useWorld } from '../World'
import { createGlow } from '../materials/glass'
import { createHolo, type HoloMaterial } from '../materials/holo'
import { Holo } from '../Holo'
import { fogFade } from '../materials/glsl'
import { projectAnchor, hideAnchor, gate } from '../Anchors'
import { supportedSpecialties, type Specialty } from '../../content/specialties'

/** Slots: every supported specialty, then "multi-specialty & more". */
export const SPECIALTY_SLOTS = supportedSpecialties.length + 1

export function specialtyPosition(i: number, out: THREE.Vector3) {
  const n = SPECIALTY_SLOTS
  const x = (i - (n - 1) / 2) * 4.4
  return out.set(x, 0, -Math.abs(x) * 0.28)
}

/** Physical therapy: a flowing ribbon — movement. */
function Ribbon({ fade }: { fade: () => number }) {
  const mat = useMemo(
    () => new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uFade: { value: 1 } },
      vertexShader: `uniform float uTime; varying vec2 vUv; varying float vDepth; varying float vS;
        void main(){ vUv = uv; vec3 p = position; float a = uv.x * 6.2831;
          float r = 1.35 + 0.25 * sin(a * 2.0 + uTime * 0.8);
          vec3 c = vec3(cos(a) * r, sin(a * 2.0 + uTime * 0.6) * 0.55, sin(a) * r);
          vec3 up = normalize(vec3(-sin(a)*0.3, 1.0, cos(a)*0.3));
          p = c + up * (uv.y - 0.5) * (0.5 + 0.3 * sin(a * 3.0 - uTime));
          vS = sin(a * 3.0 - uTime * 1.2) * 0.5 + 0.5;
          vec4 mv = modelViewMatrix * vec4(p,1.0); vDepth = -mv.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform float uFade; varying vec2 vUv; varying float vDepth; varying float vS; ${fogFade}
        void main(){ float edge = smoothstep(0.0, 0.15, vUv.y) * smoothstep(1.0, 0.85, vUv.y);
          float lines = 0.25 + 0.75 * smoothstep(0.92, 1.0, fract(vUv.y * 9.0));
          vec3 c = mix(vec3(0.07,0.64,0.63), vec3(0.55,0.97,1.0), vS);
          gl_FragColor = vec4(c * edge * lines * 0.9 * uFade * lhFog(vDepth), 1.0); }`,
    }),
    [],
  )
  useFrame((s) => { mat.uniforms.uTime.value = s.clock.elapsedTime; mat.uniforms.uFade.value = fade() })
  return <mesh material={mat} frustumCulled={false}><planeGeometry args={[1, 1, 220, 12]} /></mesh>
}

/** Chiropractic: a column of discs settling into alignment. */
function Column({ glass, glow }: { glass: HoloMaterial; glow: THREE.ShaderMaterial }) {
  const ref = useRef<THREE.Group>(null)
  useFrame((s) => {
    const t = s.clock.elapsedTime
    const cycle = (Math.sin(t * 0.5) + 1) / 2 // 0 misaligned → 1 aligned
    ref.current?.children.forEach((c, i) => {
      if (i >= 9) return
      const off = Math.sin(i * 1.7) * 0.45 * (1 - cycle)
      c.position.x = off
      c.rotation.z = off * 0.4
    })
  })
  return (
    <group ref={ref}>
      {Array.from({ length: 9 }, (_, i) => (
        <Holo key={i} mat={glass} position={[0, -1.7 + i * 0.42, 0]} geo={() => new THREE.CylinderGeometry(0.55 - Math.abs(i - 4) * 0.03, 0.55 - Math.abs(i - 4) * 0.03, 0.22, 40)} count={360} edges={30} seed={150 + i} />
      ))}
      <mesh material={glow} scale={[0.03, 1.9, 0.03]}><cylinderGeometry args={[1, 1, 2, 8]} /></mesh>
    </group>
  )
}

/** Pain management: calm concentric waves. */
function Waves({ fade }: { fade: () => number }) {
  const mat = useMemo(
    () => new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uTime: { value: 0 }, uFade: { value: 1 } },
      vertexShader: `uniform float uTime; varying vec2 vUv; varying float vDepth; void main(){ vUv=uv; vec3 p=position; float r=length(uv-0.5)*2.0; p.z += sin(r*10.0 - uTime*1.2)*0.12*(1.0-r); vec4 mv=modelViewMatrix*vec4(p,1.0); vDepth=-mv.z; gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `uniform float uTime; uniform float uFade; varying vec2 vUv; varying float vDepth; ${fogFade}
        void main(){ float r = length(vUv-0.5)*2.0; float w = smoothstep(0.06,0.0,abs(fract(r*4.0 - uTime*0.15)-0.5)-0.44);
          float core = exp(-r*r*12.0)*0.8; float m = (w*0.8 + core) * smoothstep(1.0,0.6,r);
          gl_FragColor = vec4(mix(vec3(0.07,0.64,0.63), vec3(0.85,0.97,1.0), core) * m * uFade * lhFog(vDepth), 1.0); }`,
    }),
    [],
  )
  useFrame((s) => { mat.uniforms.uTime.value = s.clock.elapsedTime; mat.uniforms.uFade.value = fade() })
  return <mesh material={mat} rotation={[-1.0, 0, 0]}><planeGeometry args={[3.8, 3.8, 64, 64]} /></mesh>
}

/** Multi-specialty: a quiet constellation. */
function Constellation({ fade }: { fade: () => number }) {
  const { geo, mat } = useMemo(() => {
    const n = 140
    const pos = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      const v = new THREE.Vector3().randomDirection().multiplyScalar(0.6 + Math.random() * 1.2)
      pos.set([v.x, v.y, v.z], i * 3)
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    const mat = new THREE.PointsMaterial({ size: 0.07, color: '#8AF3FF', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
    return { geo, mat }
  }, [])
  const ref = useRef<THREE.Points>(null)
  useFrame((_, dt) => { if (ref.current) ref.current.rotation.y += dt * 0.1; mat.opacity = fade() * 0.8 })
  return <points ref={ref} geometry={geo} material={mat} />
}

function Form({ s, glass, glow, fade }: { s: Specialty | null; glass: HoloMaterial; glow: THREE.ShaderMaterial; fade: () => number }) {
  if (!s) return <Constellation fade={fade} />
  if (s.form === 'ribbon') return <Ribbon fade={fade} />
  if (s.form === 'column') return <Column glass={glass} glow={glow} />
  if (s.form === 'waves') return <Waves fade={fade} />
  return <Constellation fade={fade} />
}

export function SpecialtiesWorld() {
  const { presence } = useWorld()
  const { camera, size } = useThree()
  const slots = useRef<(THREE.Group | null)[]>([])
  const dims = useRef<number[]>(Array(SPECIALTY_SLOTS).fill(1))
  const glass = useMemo(() => createHolo({ color: '#8AF3FF', size: 1.0, lines: 0.45 }), [])
  const glow = useMemo(() => createGlow('#3FD6CF', 1.8), [])
  const tmp = useMemo(() => new THREE.Vector3(), [])
  const fades = useMemo(() => Array.from({ length: SPECIALTY_SLOTS }, (_, i) => () => presence() * dims.current[i]), [presence])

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
        g.getWorldPosition(tmp)
        tmp.y -= 2.7
        projectAnchor(`spec-${i}`, tmp, camera, size.width, size.height, page ? 0 : gate(pr) * (on ? 1 : size.width < 1024 ? 0 : 0.7))
      }
    }
    glass.uniforms.uFade.value = pr * dims.current[1]
    glow.uniforms.uFade.value = pr * dims.current[1]
  })

  return (
    <group>
      {Array.from({ length: SPECIALTY_SLOTS }, (_, i) => (
        <group key={i} position={specialtyPosition(i, new THREE.Vector3())}>
          <group ref={(el) => (slots.current[i] = el)}>
            <Form s={supportedSpecialties[i] ?? null} glass={glass} glow={glow} fade={fades[i]} />
          </group>
        </group>
      ))}
    </group>
  )
}
