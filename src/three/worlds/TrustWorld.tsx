import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useWorld } from '../World'
import { createHolo } from '../materials/holo'
import { Holo } from '../Holo'
import { shieldLock } from '../icons'


export function TrustWorld({ reduced }: { reduced: boolean }) {
  const { presence } = useWorld()
  const shield = useRef<THREE.Group>(null)
  const mats = useMemo(() => [createHolo({ color: '#EEF4F8', size: 1.15, lines: 0.75 }), createHolo({ color: '#5FE3DB', size: 0.8, lines: 0 })], [])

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
    mats.forEach((m) => { m.uniforms.uFade.value = pr })
    mats[0].uniforms.uGlow.value = 0.25 + 0.2 * Math.sin(t * 1.3)
    stream.mat.uniforms.uTime.value = reduced ? 0 : t
    stream.mat.uniforms.uFade.value = pr
    stream.mat.uniforms.uPixel.value = state.gl.getPixelRatio()
    if (shield.current && !reduced) {
      shield.current.rotation.y = Math.sin(t * 0.4) * 0.45
      shield.current.position.y = Math.sin(t * 0.7) * 0.12
      shield.current.children[1].rotation.z = t * 0.2
    }
  })

  return (
    <group>
      <group ref={shield}>
        <Holo mat={mats[0]} scale={1.35} geo={shieldLock} count={2600} seed={120} />
        <Holo mat={mats[1]} geo={() => new THREE.TorusGeometry(2.3, 0.012, 4, 200)} count={700} edges={0} seed={121} />
      </group>
      <points geometry={stream.geo} material={stream.mat} frustumCulled={false} />
    </group>
  )
}
