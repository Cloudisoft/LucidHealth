import { useFrame, useThree } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { ui } from '../../lib/store'
import { useWorld } from '../World'
import { createGlow } from '../materials/glass'
import { createHolo } from '../materials/holo'
import { Holo } from '../Holo'
import { fogFade } from '../materials/glsl'
import { projectAnchor, hideAnchor, gate } from '../Anchors'
import { WORLDS } from '../layout'

const RADIUS = 5.2
const STAGES = 6

/** Local position of a revenue-cycle stage (also used by the camera rig to focus). */
export function stagePosition(i: number, out: THREE.Vector3) {
  const a = -Math.PI / 2 - Math.PI / 6 + (i / STAGES) * Math.PI * 2
  return out.set(Math.cos(a) * RADIUS, 0, Math.sin(a) * RADIUS * 0.82 + 0.6)
}

function stageGeo(i: number): THREE.BufferGeometry {
  switch (i) {
    case 0: return new THREE.TorusGeometry(0.62, 0.16, 20, 64)
    case 1: return new THREE.OctahedronGeometry(0.78, 0)
    case 2: return new THREE.BoxGeometry(1.05, 0.62, 0.78)
    case 3: return new THREE.CylinderGeometry(0.72, 0.72, 0.3, 48)
    case 4: return new THREE.DodecahedronGeometry(0.72, 0)
    default: return new THREE.IcosahedronGeometry(0.74, 0)
  }
}

function flowMaterial(color: string) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uFade: { value: 1 }, uColor: { value: new THREE.Color(color) }, uBoost: { value: 0 } },
    vertexShader: `varying vec2 vUv; varying float vDepth; void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.0); vDepth=-mv.z; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform float uTime; uniform float uFade; uniform vec3 uColor; uniform float uBoost; varying vec2 vUv; varying float vDepth; ${fogFade}
      void main(){
        float dash = smoothstep(0.0, 0.08, fract(vUv.x * 6.0 - uTime * 0.6)) * smoothstep(0.35, 0.1, fract(vUv.x * 6.0 - uTime * 0.6));
        float base = 0.18 + uBoost * 0.25;
        gl_FragColor = vec4(uColor * (base + dash * (0.9 + uBoost)) * uFade * lhFog(vDepth), 1.0);
      }`,
  })
}

export function CycleWorld({ reduced }: { reduced: boolean }) {
  const { presence } = useWorld()
  const { camera, size } = useThree()
  const groups = useRef<(THREE.Group | null)[]>([])
  const hub = useRef<THREE.Group>(null)

  const mats = useMemo(() => Array.from({ length: STAGES }, () => createHolo({ color: '#8AF3FF', size: 1.05, lines: 0.45 })), [])
  const cores = useMemo(() => Array.from({ length: STAGES }, () => createGlow('#3FD6CF', 1.6)), [])
  const hubGlass = useMemo(() => createHolo({ color: '#3FD6CF', size: 0.8 }), [])
  const hubCore = useMemo(() => createGlow('#8AF3FF', 1.8), [])

  const arcs = useMemo(() => {
    const p = new THREE.Vector3(), q = new THREE.Vector3()
    return Array.from({ length: STAGES }, (_, i) => {
      stagePosition(i, p)
      stagePosition((i + 1) % STAGES, q)
      const feedback = i === STAGES - 1
      const mid = p.clone().add(q).multiplyScalar(0.5)
      if (feedback) mid.multiplyScalar(0.25).setY(3.4)
      else mid.multiplyScalar(1.12).setY(0.25)
      const curve = new THREE.QuadraticBezierCurve3(p.clone(), mid, q.clone())
      return { geo: new THREE.TubeGeometry(curve, 64, feedback ? 0.028 : 0.04, 8, false), mat: flowMaterial(feedback ? '#8AF3FF' : '#3FD6CF'), feedback }
    })
  }, [])

  // platform rings under the cycle
  const plate = useMemo(
    () => new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uFade: { value: 1 }, uTime: { value: 0 } },
      vertexShader: `varying vec2 vUv; varying float vDepth; void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.0); vDepth=-mv.z; gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `uniform float uFade; uniform float uTime; varying vec2 vUv; varying float vDepth; ${fogFade}
        void main(){ vec2 p=(vUv-0.5)*2.0; float r=length(p); float a=atan(p.y,p.x);
          float ring = smoothstep(0.006,0.0,abs(r-0.62)) + smoothstep(0.004,0.0,abs(r-0.74))*0.6 + smoothstep(0.003,0.0,abs(r-0.95))*0.3;
          float ticks = step(0.985, fract(a/6.2831*120.0)) * smoothstep(0.02,0.0,abs(r-0.8));
          float sweep = smoothstep(0.6, 1.0, fract(a/6.2831 - uTime*0.05)) * smoothstep(0.98, 0.3, r) * 0.15;
          gl_FragColor = vec4(vec3(0.25,0.84,0.81)*(ring*0.5+ticks*0.6+sweep)*uFade*lhFog(vDepth),1.0); }`,
    }),
    [],
  )

  const tmp = useMemo(() => new THREE.Vector3(), [])

  useFrame((state, dt) => {
    const pr = presence()
    if (pr <= 0) { for (let i = 0; i < STAGES; i++) hideAnchor(`stage-${i}`); return }
    const t = state.clock.elapsedTime
    const active = ui.get().activeStage
    plate.uniforms.uFade.value = pr
    plate.uniforms.uTime.value = t
    hubGlass.uniforms.uFade.value = pr
    hubCore.uniforms.uFade.value = pr
    for (let i = 0; i < STAGES; i++) {
      const on = i === active
      const g = groups.current[i]
      const m = mats[i]
      m.uniforms.uTime.value = t
      m.uniforms.uGlow.value = THREE.MathUtils.damp(m.uniforms.uGlow.value, on ? 1 : 0, 6, dt)
      const dim = THREE.MathUtils.damp(m.uniforms.uOpacity.value, on ? 1 : 0.42, 5, dt)
      m.uniforms.uOpacity.value = dim
      m.uniforms.uFade.value = pr
      cores[i].uniforms.uFade.value = pr * (on ? 1 : 0.35)
      if (g) {
        const target = on ? 1.3 : 0.92
        g.scale.setScalar(THREE.MathUtils.damp(g.scale.x, target, 6, dt))
        if (!reduced) {
          g.rotation.y += dt * (on ? 0.7 : 0.18)
          g.rotation.x = Math.sin(t * 0.4 + i) * 0.25
          g.position.y = Math.sin(t * 0.8 + i * 1.3) * 0.12 + (on ? 0.35 : 0)
        }
      }
      const arc = arcs[i]
      arc.mat.uniforms.uTime.value = reduced ? 0 : t
      const lit = i === active || (i + 1) % STAGES === active
      arc.mat.uniforms.uBoost.value = THREE.MathUtils.damp(arc.mat.uniforms.uBoost.value, lit ? 1 : 0, 5, dt)
      arc.mat.uniforms.uFade.value = pr * (arc.feedback ? 0.9 : 1)
      // anchor label slightly below each stage
      stagePosition(i, tmp).add(WORLDS[4].center)
      tmp.y -= 1.35
      projectAnchor(`stage-${i}`, tmp, camera, size.width, size.height, gate(pr) * (on ? 1 : 0.7))
    }
    if (hub.current && !reduced) {
      hub.current.rotation.y += dt * 0.25
      hub.current.children[0].rotation.x += dt * 0.3
      hub.current.children[1].rotation.z += dt * 0.2
    }
  })

  return (
    <group>
      <mesh material={plate} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.9, 0.6]}>
        <planeGeometry args={[15, 15]} />
      </mesh>
      {Array.from({ length: STAGES }, (_, i) => {
        const p = stagePosition(i, new THREE.Vector3())
        return (
          <group key={i} position={p}>
            <group ref={(el) => (groups.current[i] = el)}>
              <Holo mat={mats[i]} geo={() => stageGeo(i)} count={i === 3 ? 1100 : 950} edges={i === 0 || i === 3 ? 0 : 20} seed={i + 1} />
              <mesh material={cores[i]} scale={0.085}><icosahedronGeometry args={[1, 2]} /></mesh>
            </group>
          </group>
        )
      })}
      {arcs.map((a, i) => <mesh key={i} geometry={a.geo} material={a.mat} />)}
      <group ref={hub} position={[0, 0.2, 0.6]}>
        <Holo mat={hubGlass} geo={() => new THREE.TorusGeometry(1.25, 0.015, 4, 128)} count={340} edges={0} seed={41} />
        <Holo mat={hubGlass} rotation={[Math.PI / 2, 0, 0]} geo={() => new THREE.TorusGeometry(1.0, 0.015, 4, 128)} count={280} edges={0} seed={42} />
        <mesh material={hubCore} scale={0.13}><icosahedronGeometry args={[1, 2]} /></mesh>
      </group>
    </group>
  )
}
