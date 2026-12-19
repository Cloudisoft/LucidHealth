import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useWorld } from '../World'
import { createGlow } from '../materials/glass'
import { createHolo, type HoloMaterial } from '../materials/holo'
import { Holo } from '../Holo'
import { fogFade } from '../materials/glsl'
import { LightBeam } from '../Atmosphere'

/** Floor: concentric luminous rings and a faint radial grid, like a lit exam-room floor seen in the dark. */
function useFloorMat() {
  return useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        uniforms: { uTime: { value: 0 }, uFade: { value: 1 }, uPulse: { value: 0 } },
        vertexShader: `varying vec2 vUv; varying float vDepth; void main(){ vUv = uv; vec4 mv = modelViewMatrix*vec4(position,1.0); vDepth=-mv.z; gl_Position = projectionMatrix*mv; }`,
        fragmentShader: /* glsl */ `
          uniform float uTime; uniform float uFade; uniform float uPulse; varying vec2 vUv; varying float vDepth;
          ${fogFade}
          void main(){
            vec2 p = (vUv - 0.5) * 2.0; float r = length(p); float a = atan(p.y, p.x);
            float rings = smoothstep(0.012, 0.0, abs(fract(r * 6.0) - 0.5) - 0.48) * 0.35;
            float spokes = smoothstep(0.004, 0.0, abs(fract(a / 6.2831 * 48.0) - 0.5) - 0.495) * 0.12 * step(0.3, r);
            float pulse = smoothstep(0.03, 0.0, abs(r - fract(uTime * 0.18) * 1.2)) * 0.7 * uPulse;
            float glow = exp(-r * r * 6.0) * 0.35;
            float m = (rings + spokes + pulse) * smoothstep(1.0, 0.4, r) + glow;
            gl_FragColor = vec4(vec3(0.25,0.84,0.81) * m * uFade * lhFog(vDepth), 1.0);
          }`,
      }),
    [],
  )
}

function Figure({ position, seated = false, mat, rotY = 0 }: { position: [number, number, number]; seated?: boolean; mat: HoloMaterial; rotY?: number }) {
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      {seated ? (
        <>
          <Holo mat={mat} position={[0, 0.55, 0]} geo={() => new THREE.BoxGeometry(1.1, 0.12, 1.0)} count={320} seed={11} />
          <Holo mat={mat} position={[0, 1.35, -0.1]} geo={() => new THREE.CapsuleGeometry(0.42, 0.75, 12, 32)} count={1100} edges={0} seed={12} />
          <Holo mat={mat} position={[0, 2.35, -0.05]} geo={() => new THREE.SphereGeometry(0.32, 32, 24)} count={480} edges={0} seed={13} />
          <Holo mat={mat} position={[0, 0.85, 0.45]} rotation={[Math.PI / 2, 0, 0]} geo={() => new THREE.CapsuleGeometry(0.2, 0.5, 8, 16)} count={320} edges={0} seed={14} />
        </>
      ) : (
        <>
          <Holo mat={mat} position={[0, 1.15, 0]} geo={() => new THREE.CapsuleGeometry(0.25, 1.4, 12, 24)} count={700} edges={0} seed={21} />
          <Holo mat={mat} position={[0, 2.25, 0]} geo={() => new THREE.CapsuleGeometry(0.48, 0.9, 12, 32)} count={1200} edges={0} seed={22} />
          <Holo mat={mat} position={[0, 3.3, 0]} geo={() => new THREE.SphereGeometry(0.34, 32, 24)} count={480} edges={0} seed={23} />
        </>
      )}
    </group>
  )
}

export function VisitWorld() {
  const { presence, local } = useWorld()
  const floor = useFloorMat()
  const glass = useMemo(() => createHolo({ color: '#8AF3FF', size: 0.95 }), [])
  const arch = useMemo(() => createHolo({ color: '#3FD6CF', size: 0.85 }), [])
  const coreMat = useMemo(() => createGlow('#B8FBFF', 2.4), [])
  const signal = useRef<THREE.Group>(null)
  const archRef = useRef<THREE.Group>(null)

  // Path the signal takes out of the exam room and into the network ahead (-z).
  const path = useMemo(
    () => new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.1, 2.0, 0.2), new THREE.Vector3(0.4, 3.6, -2), new THREE.Vector3(-1.5, 4.2, -9), new THREE.Vector3(1.5, 2.5, -22), new THREE.Vector3(0, 1, -40),
    ]),
    [],
  )
  const trail = useMemo(() => {
    const geo = new THREE.TubeGeometry(path, 200, 0.035, 6, false)
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uHead: { value: 0 }, uFade: { value: 1 } },
      vertexShader: `varying vec2 vUv; varying float vDepth; void main(){ vUv = uv; vec4 mv = modelViewMatrix*vec4(position,1.0); vDepth=-mv.z; gl_Position = projectionMatrix*mv; }`,
      fragmentShader: `uniform float uHead; uniform float uFade; varying vec2 vUv; varying float vDepth; ${fogFade}
        void main(){ float d = uHead - vUv.x; float a = smoothstep(0.35, 0.0, d) * step(0.0, d); gl_FragColor = vec4(vec3(0.55,0.97,1.0) * a * 1.6 * uFade * lhFog(vDepth), 1.0); }`,
    })
    return { geo, mat }
  }, [path])

  const halo = useMemo(
    () => new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uA: { value: 1 } },
      vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `uniform float uA; varying vec2 vUv; void main(){ float d=length(vUv-0.5); float a=exp(-d*d*40.0)+exp(-d*d*8.0)*0.3; gl_FragColor=vec4(vec3(0.55,0.97,1.0)*a*uA,1.0); }`,
    }),
    [],
  )

  const tmp = useMemo(() => new THREE.Vector3(), [])

  useFrame((state) => {
    const pr = presence()
    const l = local()
    const t = state.clock.elapsedTime
    floor.uniforms.uTime.value = t
    floor.uniforms.uFade.value = pr
    floor.uniforms.uPulse.value = THREE.MathUtils.smoothstep(l, -0.6, -0.1)
    for (const m of [glass, arch]) m.uniforms.uFade.value = pr
    // signal is born as the visitor arrives, then leaves as they scroll on
    const born = THREE.MathUtils.smoothstep(l, -0.55, -0.15)
    const travel = THREE.MathUtils.clamp((l + 0.05) / 0.95, 0, 1)
    const head = travel * travel * (3 - 2 * travel)
    trail.mat.uniforms.uHead.value = head
    trail.mat.uniforms.uFade.value = pr
    path.getPointAt(head, tmp)
    if (signal.current) {
      signal.current.position.copy(tmp)
      const beat = 1 + Math.exp(-Math.pow(((t * 0.8) % 1) * 9 - 0.6, 2) * 3) * 0.35
      signal.current.scale.setScalar(born * beat)
      signal.current.children[1].lookAt(state.camera.position)
    }
    coreMat.uniforms.uFade.value = pr
    halo.uniforms.uA.value = pr * born
    if (archRef.current) archRef.current.rotation.y = Math.sin(t * 0.1) * 0.05
  })

  return (
    <group>
      <mesh material={floor} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[18, 18]} /></mesh>
      <Figure position={[-1.7, 0, 0.2]} mat={glass} rotY={0.9} />
      <Figure position={[1.8, 0, 0.4]} mat={glass} rotY={-0.9} seated />
      {/* exam-room arch: a ribbed portal of light */}
      <group ref={archRef} position={[0, 0, -2.5]}>
        {Array.from({ length: 9 }, (_, i) => (
          <Holo key={i} mat={arch} position={[0, 0, -i * 0.7]} geo={() => new THREE.TorusGeometry(5.2 + i * 0.12, 0.02, 4, 96, Math.PI)} count={260} edges={0} seed={30 + i} />
        ))}
      </group>
      <LightBeam position={[0, 7, 0]} height={14} radius={4.2} intensity={0.2} fade={presence} />
      <group ref={signal}>
        <mesh material={coreMat}><sphereGeometry args={[0.12, 24, 16]} /></mesh>
        <mesh material={halo}><planeGeometry args={[1.6, 1.6]} /></mesh>
      </group>
      <mesh geometry={trail.geo} material={trail.mat} />
    </group>
  )
}
