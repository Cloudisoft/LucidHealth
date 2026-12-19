import { useFrame, useThree } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useWorld } from '../World'
import { createGlass, createGlow, createInstancedGlow, createLineMat } from '../materials/glass'
import { fogFade } from '../materials/glsl'
import { projectAnchor, hideAnchor, gate } from '../Anchors'
import { WORLDS } from '../layout'
import { C } from '../palette'
import { INJURY_LABELS } from '../../content/labels'


const LANES = [-2.4, 0, 2.4]
const SETUP = new THREE.Vector3(-5.2, 0, 0)
const SPLIT_X = -1.6
const CARRIER_X = 3.2
const FOLLOW = new THREE.Vector3(6.6, 0, 0)

/** Polyline for lane k: setup → split → lane → carrier → merge → follow-up. */
function lanePath(k: number) {
  const z = LANES[k]
  return [
    new THREE.Vector3(SETUP.x, 0.05, 0), new THREE.Vector3(SPLIT_X, 0.05, 0), new THREE.Vector3(SPLIT_X, 0.05, z),
    new THREE.Vector3(CARRIER_X, 0.05, z), new THREE.Vector3(5.2, 0.05, z), new THREE.Vector3(5.2, 0.05, 0), new THREE.Vector3(FOLLOW.x, 0.05, 0),
  ]
}

function pointOnPolyline(pts: THREE.Vector3[], lens: number[], total: number, u: number, out: THREE.Vector3) {
  let d = u * total
  for (let i = 0; i < lens.length; i++) {
    if (d <= lens[i]) return out.lerpVectors(pts[i], pts[i + 1], lens[i] ? d / lens[i] : 0)
    d -= lens[i]
  }
  return out.copy(pts[pts.length - 1])
}

const PK = 36

export function InjuryWorld({ reduced }: { reduced: boolean }) {
  const { presence } = useWorld()
  const { camera, size } = useThree()
  const caseRef = useRef<THREE.Group>(null)
  const docs = useRef<(THREE.Mesh | null)[]>([])
  const packets = useRef<THREE.InstancedMesh>(null)

  const grid = useMemo(
    () => new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uFade: { value: 1 }, uTime: { value: 0 } },
      vertexShader: `varying vec2 vUv; varying float vDepth; void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.0); vDepth=-mv.z; gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `uniform float uFade; uniform float uTime; varying vec2 vUv; varying float vDepth; ${fogFade}
        void main(){ vec2 g = vUv * 36.0; vec2 f = abs(fract(g) - 0.5); float line = smoothstep(0.035, 0.0, min(f.x, f.y) - 0.465);
          vec2 g2 = vUv * 6.0; vec2 f2 = abs(fract(g2) - 0.5); float major = smoothstep(0.012, 0.0, min(f2.x, f2.y) - 0.488);
          float r = length(vUv - 0.5) * 2.0; float m = (line * 0.12 + major * 0.25) * smoothstep(1.0, 0.3, r);
          float scan = smoothstep(0.02, 0.0, abs(vUv.x - fract(uTime * 0.07))) * 0.25 * smoothstep(1.0, 0.3, r);
          gl_FragColor = vec4(vec3(0.25,0.84,0.81) * (m + scan) * uFade * lhFog(vDepth), 1.0); }`,
    }),
    [],
  )
  const glass = useMemo(() => createGlass({ color: '#8AF3FF', rim: 1.2, body: 0.07, power: 2.0 }), [])
  const docGlass = useMemo(() => createGlass({ color: '#EEF4F8', rim: 0.9, body: 0.1, power: 1.6 }), [])
  const glow = useMemo(() => createGlow('#3FD6CF', 1.8), [])
  const pkMat = useMemo(() => createInstancedGlow(2.0), [])
  const lineMat = useMemo(() => createLineMat(true), [])

  const lanes = useMemo(() => LANES.map((_, k) => {
    const pts = lanePath(k)
    const lens = pts.slice(1).map((p, i) => p.distanceTo(pts[i]))
    return { pts, lens, total: lens.reduce((a, b) => a + b, 0) }
  }), [])

  const laneGeo = useMemo(() => {
    const pos: number[] = [], col: number[] = []
    lanes.forEach((l) => l.pts.slice(1).forEach((p, i) => {
      const a = l.pts[i]
      pos.push(a.x, a.y, a.z, p.x, p.y, p.z)
      col.push(C.teal.r, C.teal.g, C.teal.b, 0.6, C.teal.r, C.teal.g, C.teal.b, 0.6)
    }))
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('aColor', new THREE.Float32BufferAttribute(col, 4))
    return g
  }, [lanes])

  const pk = useMemo(() => Array.from({ length: PK }, (_, i) => ({ lane: i % 3, u: Math.random(), back: i % 6 === 5, speed: 0.06 + Math.random() * 0.04 })), [])
  const tmp = useMemo(() => ({ p: new THREE.Vector3(), m: new THREE.Matrix4(), q: new THREE.Quaternion(), s: new THREE.Vector3(), c: new THREE.Color(), a: new THREE.Vector3() }), [])

  useFrame((state, dt) => {
    const pr = presence()
    if (pr <= 0) { INJURY_LABELS.forEach((_, i) => hideAnchor(`injury-${i}`)); return }
    const t = state.clock.elapsedTime
    for (const m of [grid, glass, docGlass, glow, pkMat, lineMat]) m.uniforms.uFade.value = pr
    grid.uniforms.uTime.value = t
    glass.uniforms.uTime.value = t

    // 9s loop: case arrives, documentation stacks, then holds
    const loop = reduced ? 8 : t % 9
    const arrive = THREE.MathUtils.smoothstep(loop, 0, 1.6)
    if (caseRef.current) {
      caseRef.current.position.set(THREE.MathUtils.lerp(-9, SETUP.x, arrive), 0.5, 0)
      caseRef.current.rotation.y = (1 - arrive) * 1.2
    }
    docs.current.forEach((d, i) => {
      if (!d) return
      const k = THREE.MathUtils.smoothstep(loop, 1.6 + i * 0.45, 2.2 + i * 0.45)
      d.position.set(SETUP.x + 1.8, 0.35 + i * 0.28 * k + (1 - k) * 1.5, -0.2 + i * 0.05)
      d.scale.setScalar(Math.max(0.001, k))
    })

    pk.forEach((p, i) => {
      p.u += p.speed * Math.min(dt, 1 / 30) * (reduced ? 0 : 1)
      if (p.u > 1) { p.u = 0; p.lane = Math.floor(Math.random() * 3) }
      const l = lanes[p.lane]
      pointOnPolyline(l.pts, l.lens, l.total, p.back ? 1 - p.u : p.u, tmp.p)
      tmp.p.y = 0.18
      tmp.s.setScalar(p.back ? 0.09 : 0.13)
      tmp.m.compose(tmp.p, tmp.q, tmp.s)
      packets.current?.setMatrixAt(i, tmp.m)
      tmp.c.copy(p.back ? C.cyan : C.white).multiplyScalar(p.back ? 0.8 : 1)
      packets.current?.setColorAt(i, tmp.c)
    })
    if (packets.current) {
      packets.current.instanceMatrix.needsUpdate = true
      if (packets.current.instanceColor) packets.current.instanceColor.needsUpdate = true
    }

    const anchorsAt = [
      tmp.a.set(SETUP.x, -0.6, 1.4), new THREE.Vector3(SETUP.x + 1.8, 2.1, 0),
      new THREE.Vector3(CARRIER_X, 1.6, LANES[0]), new THREE.Vector3(CARRIER_X, 1.6, LANES[1]), new THREE.Vector3(CARRIER_X, 1.6, LANES[2]),
      new THREE.Vector3(FOLLOW.x, -0.6, 1.3),
    ]
    anchorsAt.forEach((v, i) => projectAnchor(`injury-${i}`, v.add(WORLDS[7].center), camera, size.width, size.height, gate(pr)))
  })

  return (
    <group>
      <mesh material={grid} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[22, 22]} /></mesh>
      <lineSegments geometry={laneGeo} material={lineMat} />
      {/* the case */}
      <group ref={caseRef}>
        <mesh material={glass}><boxGeometry args={[0.9, 0.9, 0.9]} /></mesh>
        <mesh material={glow} scale={0.2}><boxGeometry args={[1, 1, 1]} /></mesh>
      </group>
      {/* documentation layers */}
      {Array.from({ length: 4 }, (_, i) => (
        <mesh key={i} ref={(el) => (docs.current[i] = el)} material={docGlass} rotation={[-Math.PI / 2, 0, 0.08 * i]}>
          <boxGeometry args={[1.3, 1.7, 0.03]} />
        </mesh>
      ))}
      {/* carrier stations */}
      {LANES.map((z, k) => (
        <group key={k} position={[CARRIER_X, 0, z]}>
          <mesh material={glass} position={[0, 0.7, 0]}><boxGeometry args={[0.18, 1.4, 1.5]} /></mesh>
          <mesh material={glow} position={[0, 0.02, 0]} scale={[0.6, 0.02, 1.6]}><boxGeometry args={[1, 1, 1]} /></mesh>
        </group>
      ))}
      {/* follow-up ring */}
      <group position={[FOLLOW.x, 0.4, 0]}>
        <mesh material={glass} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.7, 0.06, 16, 64]} /></mesh>
        <mesh material={glow} scale={0.16}><sphereGeometry args={[1, 16, 12]} /></mesh>
      </group>
      <instancedMesh ref={packets} args={[undefined, undefined, PK]} material={pkMat} frustumCulled={false}>
        <boxGeometry args={[1, 0.5, 1]} />
        <instancedBufferAttribute attach="instanceColor" args={[new Float32Array(PK * 3).fill(1), 3]} />
      </instancedMesh>
    </group>
  )
}
