import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useWorld } from '../World'
import { createHolo } from '../materials/holo'
import { Holo } from '../Holo'
import { fogFade } from '../materials/glsl'
import { dna, stethoscope, syringe, clipboard, heartPulse } from '../icons'

/**
 * The visit: a slowly turning DNA helix — the patient — with the tools of the
 * visit (stethoscope, syringe, chart, heartbeat) orbiting it. As the visitor
 * scrolls on, a signal leaves the helix and heads into the revenue network.
 */
const ORBIT = [
  { geo: stethoscope, seed: 31, phase: 0 },
  { geo: syringe, seed: 32, phase: Math.PI / 2 },
  { geo: clipboard, seed: 33, phase: Math.PI },
  { geo: heartPulse, seed: 34, phase: (3 * Math.PI) / 2 },
]
const CENTER_Y = 1.2

export function VisitWorld() {
  const { presence, local } = useWorld()
  const helixMat = useMemo(() => createHolo({ color: '#5FE3DB', size: 1.0, lines: 0.5 }), [])
  const toolMat = useMemo(() => createHolo({ color: '#EEF4F8', size: 0.9, lines: 0.55 }), [])
  const helix = useRef<THREE.Group>(null)
  const tools = useRef<(THREE.Group | null)[]>([])
  const signal = useRef<THREE.Group>(null)

  // Path the signal takes out of the visit and into the network ahead (-z).
  const path = useMemo(
    () => new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, CENTER_Y, 0), new THREE.Vector3(0.4, 3.6, -2), new THREE.Vector3(-1.5, 4.2, -9), new THREE.Vector3(1.5, 2.5, -22), new THREE.Vector3(0, 1, -40),
    ]),
    [],
  )
  const trail = useMemo(() => {
    const geo = new THREE.TubeGeometry(path, 200, 0.03, 6, false)
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uHead: { value: 0 }, uFade: { value: 1 } },
      vertexShader: `varying vec2 vUv; varying float vDepth; void main(){ vUv = uv; vec4 mv = modelViewMatrix*vec4(position,1.0); vDepth=-mv.z; gl_Position = projectionMatrix*mv; }`,
      fragmentShader: `uniform float uHead; uniform float uFade; varying vec2 vUv; varying float vDepth; ${fogFade}
        void main(){ float d = uHead - vUv.x; float a = smoothstep(0.35, 0.0, d) * step(0.0, d); gl_FragColor = vec4(vec3(0.55,0.97,1.0) * a * 1.3 * uFade * lhFog(vDepth), 1.0); }`,
    })
    return { geo, mat }
  }, [path])

  // the signal is a soft point of light (a point sprite, so it is always round)
  const spark = useMemo(() => {
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3))
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uA: { value: 1 }, uPx: { value: 60 } },
      vertexShader: `uniform float uPx; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); gl_PointSize = uPx * 10.0 / -mv.z; gl_Position = projectionMatrix*mv; }`,
      fragmentShader: `uniform float uA; void main(){ float d = length(gl_PointCoord-0.5); float a = smoothstep(0.5, 0.0, d); a = a*a*a + smoothstep(0.12,0.0,d); gl_FragColor = vec4(vec3(0.75,0.99,1.0)*a*uA, 1.0); }`,
    })
    return { geo, mat }
  }, [])

  const tmp = useMemo(() => new THREE.Vector3(), [])

  useFrame((state) => {
    const pr = presence()
    if (pr <= 0) return
    const l = local()
    const t = state.clock.elapsedTime
    for (const m of [helixMat, toolMat]) m.uniforms.uFade.value = pr
    helixMat.uniforms.uGlow.value = 0.25 + 0.15 * Math.sin(t * 1.4)
    if (helix.current) helix.current.rotation.y = t * 0.35
    tools.current.forEach((g, i) => {
      if (!g) return
      const a = ORBIT[i].phase + t * 0.22
      g.position.set(Math.cos(a) * 3.4, CENTER_Y + Math.sin(a * 2 + i) * 0.35, Math.sin(a) * 2.0)
      g.rotation.y = Math.sin(t * 0.5 + i) * 0.5
    })
    // signal is born as the visitor arrives, then leaves as they scroll on
    const born = THREE.MathUtils.smoothstep(l, -0.55, -0.15)
    const travel = THREE.MathUtils.clamp((l + 0.05) / 0.95, 0, 1)
    const head = travel * travel * (3 - 2 * travel)
    trail.mat.uniforms.uHead.value = head
    trail.mat.uniforms.uFade.value = pr
    path.getPointAt(head, tmp)
    if (signal.current) signal.current.position.copy(tmp)
    const beat = 1 + Math.exp(-Math.pow(((t * 0.8) % 1) * 9 - 0.6, 2) * 3) * 0.35
    spark.mat.uniforms.uA.value = pr * born * (head > 0.001 ? 1 : 0)
    spark.mat.uniforms.uPx.value = 60 * beat * state.gl.getPixelRatio()
  })

  return (
    <group>
      <group ref={helix} position={[0, CENTER_Y, 0]}>
        <Holo mat={helixMat} geo={() => dna(5.2, 2.4, 0.95)} count={3600} edges={0} seed={30} />
      </group>
      {ORBIT.map((o, i) => (
        <group key={i} ref={(el) => (tools.current[i] = el)} scale={0.9}>
          <Holo mat={toolMat} geo={o.geo} count={1300} seed={o.seed} />
        </group>
      ))}
      <group ref={signal}>
        <points geometry={spark.geo} material={spark.mat} frustumCulled={false} />
      </group>
      <mesh geometry={trail.geo} material={trail.mat} />
    </group>
  )
}
