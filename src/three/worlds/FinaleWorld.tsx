import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useWorld } from '../World'
import { createGlow } from '../materials/glass'
import { createHolo } from '../materials/holo'
import { Holo } from '../Holo'
import { fogFade } from '../materials/glsl'
import { LightBeam } from '../Atmosphere'

const COLS = 22

export function FinaleWorld({ reduced }: { reduced: boolean }) {
  const { presence } = useWorld()
  const gyro = useRef<THREE.Group>(null)
  const colMat = useMemo(() => createHolo({ color: '#8AF3FF', size: 0.8, lines: 0.25 }), [])
  const ringMat = useMemo(() => createHolo({ color: '#3FD6CF', size: 0.9 }), [])
  const core = useMemo(() => createGlow('#B8FBFF', 2.0), [])
  const floor = useMemo(
    () => new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uFade: { value: 1 }, uTime: { value: 0 } },
      vertexShader: `varying vec2 vUv; varying float vDepth; void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.0); vDepth=-mv.z; gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `uniform float uFade; uniform float uTime; varying vec2 vUv; varying float vDepth; ${fogFade}
        void main(){ vec2 p=(vUv-0.5)*2.0; float r=length(p);
          float pool = exp(-r*r*7.0)*0.2;
          float rings = smoothstep(0.004,0.0,abs(fract(r*5.0 - uTime*0.03)-0.5)-0.496)*0.25*smoothstep(1.0,0.2,r);
          float ref = exp(-pow((r-0.5)*8.0,2.0))*0.12;
          gl_FragColor = vec4(vec3(0.35,0.88,0.86)*(pool+rings+ref)*uFade*lhFog(vDepth),1.0); }`,
    }),
    [],
  )

  useFrame((state, dt) => {
    const pr = presence()
    if (pr <= 0) return
    const t = state.clock.elapsedTime
    for (const m of [colMat, ringMat]) m.uniforms.uFade.value = pr
    core.uniforms.uFade.value = pr
    floor.uniforms.uFade.value = pr
    floor.uniforms.uTime.value = t
    if (gyro.current && !reduced) {
      gyro.current.children[0].rotation.x += dt * 0.12
      gyro.current.children[1].rotation.y += dt * 0.09
      gyro.current.children[2].rotation.z += dt * 0.07
      gyro.current.position.y = 1.8 + Math.sin(t * 0.4) * 0.15
    }
  })

  return (
    <group>
      <mesh material={floor} rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.2, 0]}><planeGeometry args={[40, 40]} /></mesh>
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
        <mesh material={core} scale={0.16}><icosahedronGeometry args={[1, 3]} /></mesh>
      </group>
      <LightBeam position={[0, 10, -1]} height={22} radius={7} intensity={0.2} color="#B8FBFF" fade={presence} />
    </group>
  )
}
