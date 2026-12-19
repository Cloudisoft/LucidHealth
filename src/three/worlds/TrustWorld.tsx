import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useWorld } from '../World'
import { createGlass } from '../materials/glass'
import { LightBeam } from '../Atmosphere'

function frameShape(w: number, h: number, r: number, t: number) {
  const rect = (W: number, H: number, R: number) => {
    const s = new THREE.Shape()
    s.moveTo(-W / 2 + R, -H / 2)
    s.lineTo(W / 2 - R, -H / 2); s.quadraticCurveTo(W / 2, -H / 2, W / 2, -H / 2 + R)
    s.lineTo(W / 2, H / 2 - R); s.quadraticCurveTo(W / 2, H / 2, W / 2 - R, H / 2)
    s.lineTo(-W / 2 + R, H / 2); s.quadraticCurveTo(-W / 2, H / 2, -W / 2, H / 2 - R)
    s.lineTo(-W / 2, -H / 2 + R); s.quadraticCurveTo(-W / 2, -H / 2, -W / 2 + R, -H / 2)
    return s
  }
  const outer = rect(w, h, r)
  outer.holes.push(rect(w - t * 2, h - t * 2, Math.max(0.05, r - t)) as unknown as THREE.Path)
  return new THREE.ExtrudeGeometry(outer, { depth: 0.08, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 16 })
}

const LAYERS = 6

export function TrustWorld({ reduced }: { reduced: boolean }) {
  const { presence } = useWorld()
  const frames = useRef<THREE.Group>(null)
  const geos = useMemo(() => Array.from({ length: LAYERS }, (_, i) => frameShape(4.6 + i * 0.9, 6 + i * 0.9, 1.4 + i * 0.2, 0.14)), [])
  const pane = useMemo(() => new THREE.PlaneGeometry(1, 1), [])
  const mats = useMemo(() => Array.from({ length: LAYERS }, (_, i) => createGlass({ color: i === 0 ? '#8AF3FF' : '#3FD6CF', rim: 1.0, body: 0.05, power: 1.8 })), [])
  const paneMat = useMemo(() => createGlass({ color: '#8AF3FF', rim: 0.4, body: 0.035, power: 1.2 }), [])

  // calm, ordered stream of data passing through the layers
  const stream = useMemo(() => {
    const n = 420
    const pos = new Float32Array(n * 3)
    const seed = new Float32Array(n)
    for (let i = 0; i < n; i++) {
      const lane = i % 12
      const a = (lane / 12) * Math.PI * 2
      pos.set([Math.cos(a) * 1.1, Math.sin(a) * 1.1, 0], i * 3)
      seed[i] = Math.random()
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1))
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uFade: { value: 1 }, uPixel: { value: 1 } },
      vertexShader: `attribute float aSeed; uniform float uTime; uniform float uPixel; varying float vA;
        void main(){ vec3 p = position; float z = mod(aSeed * 30.0 + uTime * 1.4, 30.0); p.z = 8.0 - z; p.xy *= 1.0 + 0.6 * smoothstep(-6.0, -22.0, p.z);
          vec4 mv = modelViewMatrix * vec4(p,1.0); vA = smoothstep(8.0, 5.0, p.z) * smoothstep(-22.0, -14.0, p.z);
          gl_PointSize = clamp(uPixel * 26.0 / -mv.z, 0.0, 10.0); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform float uFade; varying float vA; void main(){ float d=length(gl_PointCoord-0.5); float a=smoothstep(0.5,0.0,d); gl_FragColor=vec4(vec3(0.55,0.97,1.0)*a*a*vA*uFade,1.0); }`,
    })
    return { geo, mat }
  }, [])

  useFrame((state) => {
    const pr = presence()
    if (pr <= 0) return
    const t = state.clock.elapsedTime
    mats.forEach((m, i) => { m.uniforms.uFade.value = pr * (1 - i * 0.1); m.uniforms.uTime.value = t })
    paneMat.uniforms.uFade.value = pr
    stream.mat.uniforms.uTime.value = reduced ? 0 : t
    stream.mat.uniforms.uFade.value = pr
    stream.mat.uniforms.uPixel.value = state.gl.getPixelRatio()
    if (frames.current && !reduced) {
      frames.current.children.forEach((c, i) => { c.rotation.z = Math.sin(t * 0.15 + i * 0.5) * 0.02 })
    }
  })

  return (
    <group>
      <group ref={frames}>
        {geos.map((g, i) => (
          <group key={i} position={[0, 0, 1 - i * 2.6]}>
            <mesh geometry={g} material={mats[i]} />
            {i % 2 === 0 && <mesh geometry={pane} material={paneMat} scale={[4.3 + i * 0.9, 5.7 + i * 0.9, 1]} position={[0, 0, 0.04]} />}
          </group>
        ))}
      </group>
      <points geometry={stream.geo} material={stream.mat} frustumCulled={false} />
      <LightBeam position={[0, 9, -4]} height={18} radius={6} intensity={0.16} color="#8AF3FF" fade={presence} />
    </group>
  )
}
