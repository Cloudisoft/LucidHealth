import { useFrame, useThree } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useWorld } from '../World'
import { createHolo, holoShared } from '../materials/holo'
import { Holo } from '../Holo'
import { fogFade } from '../materials/glsl'
import { projectAnchor, hideAnchor, gate } from '../Anchors'
import { WORLDS } from '../layout'
import { INJURY_LABELS } from '../../content/labels'
import { car, shieldCheck, hardHat } from '../icons'

/** carrier icons, in label order: auto, no-fault, workers' comp */
const CARRIER_ICONS = [car, shieldCheck, hardHat]

/**
 * Accident & injury: one case, routed to the right carrier.
 *
 * A case dossier assembles on the left, then three streams of light fan out to
 * three carrier gates (auto, no-fault, workers' comp) stacked in depth, and
 * converge again into a follow-up orbit that settles on a resolved core.
 * Everything is drawn as light — soft particles and hairlines — to match the
 * rest of the site, and the whole scene stays inside a compact frame so labels
 * never clip on wide or narrow screens.
 */

const DOSSIER = new THREE.Vector3(-3.3, 0, 0)
const FOLLOW = new THREE.Vector3(3.2, 0, 0)
const GATES = [
  new THREE.Vector3(0, 1.9, -0.9),
  new THREE.Vector3(0.15, 0, 0),
  new THREE.Vector3(0.3, -1.9, 0.9),
]
const GATE_R = 0.5
const ORBIT_R = 0.95

/** stream k: dossier → gate k → follow-up orbit entry */
function streamCurve(k: number) {
  const g = GATES[k]
  return new THREE.CatmullRomCurve3([
    new THREE.Vector3(DOSSIER.x + 0.75, 0, 0),
    new THREE.Vector3(-1.9, g.y * 0.55, g.z * 0.5),
    new THREE.Vector3(g.x - 0.9, g.y, g.z),
    g.clone(),
    new THREE.Vector3(g.x + 0.9, g.y, g.z),
    new THREE.Vector3(2.0, g.y * 0.45, g.z * 0.4),
    new THREE.Vector3(FOLLOW.x - ORBIT_R, 0, 0),
  ], false, 'centripetal')
}

const PER_STREAM = 150
const ORBITERS = 90
const FLOW_N = PER_STREAM * 3 + ORBITERS

/** soft additive points with per-particle size and alpha */
function createFlowMat() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uFade: { value: 1 }, uPixel: holoShared.uPixel, uFocus: holoShared.uFocus },
    vertexShader: /* glsl */ `
      attribute float aSize; attribute float aAlpha; attribute vec3 aColor;
      uniform float uPixel; uniform float uFocus; uniform float uFade;
      varying vec3 vC; varying float vA;
      ${fogFade}
      void main(){
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float depth = -mv.z;
        float coc = abs(depth - uFocus) * 0.05;
        vC = aColor;
        vA = aAlpha * uFade * lhFog(depth) / (1.0 + coc * coc * 1.4);
        gl_PointSize = clamp(aSize * (1.0 + coc) * uPixel * 38.0 / depth, 0.0, 36.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vC; varying float vA;
      void main(){
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d); a *= a;
        gl_FragColor = vec4(vC * a * vA, 1.0);
      }`,
  })
}

/** faint hairline paths, brightest in the middle of each stream */
function createPathMat() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uFade: { value: 1 } },
    vertexShader: /* glsl */ `
      attribute float aU; varying float vU; varying float vDepth;
      void main(){ vU = aU; vec4 mv = modelViewMatrix * vec4(position, 1.0); vDepth = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */ `
      uniform float uFade; varying float vU; varying float vDepth;
      ${fogFade}
      void main(){ float a = smoothstep(0.0, 0.12, vU) * smoothstep(1.0, 0.88, vU) * 0.22;
        gl_FragColor = vec4(vec3(0.38, 0.9, 0.88) * a * uFade * lhFog(vDepth), 1.0); }`,
  })
}

/** sparse dot floor that fades out radially — a sense of ground without a slab of colour */
function dotFloor() {
  const pts: number[] = [], seeds: number[] = []
  for (let x = -7; x <= 7; x += 0.5) for (let z = -5; z <= 5; z += 0.5) { pts.push(x, -2.9, z); seeds.push(Math.random()) }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3))
  g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seeds, 1))
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uFade: { value: 1 }, uPixel: holoShared.uPixel, uTime: holoShared.uTime },
    vertexShader: /* glsl */ `
      attribute float aSeed; uniform float uPixel; uniform float uFade; uniform float uTime; varying float vA;
      ${fogFade}
      void main(){
        vec4 mv = modelViewMatrix * vec4(position, 1.0); float depth = -mv.z;
        float r = length(position.xz / vec2(7.0, 5.0));
        float wave = 0.5 + 0.5 * sin(position.x * 0.9 - uTime * 1.1);
        vA = smoothstep(1.0, 0.25, r) * (0.18 + 0.22 * wave) * uFade * lhFog(depth) * (0.6 + 0.4 * aSeed);
        gl_PointSize = clamp(uPixel * 2.4 * 14.0 / depth, 0.0, 4.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      varying float vA;
      void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(0.4, 0.85, 0.85) * smoothstep(0.5, 0.1, d) * vA, 1.0); }`,
  })
  return { g, m }
}

const WHITE = new THREE.Color('#EAF8FA')
const TEAL = new THREE.Color('#5FE3DB')
const DEEP = new THREE.Color('#2A9FB0')

export function InjuryWorld({ reduced }: { reduced: boolean }) {
  const { presence } = useWorld()
  const { camera, size } = useThree()
  const sheets = useRef<(THREE.Group | null)[]>([])
  const gates = useRef<(THREE.Group | null)[]>([])
  const core = useRef<THREE.Group>(null)
  const icons = useRef<(THREE.Group | null)[]>([])

  const docMat = useMemo(() => createHolo({ color: '#EEF4F8', size: 0.75, lines: 0.42 }), [])
  const gateMat = useMemo(() => createHolo({ color: '#EEF4F8', size: 0.8, lines: 0.5 }), [])
  const iconMat = useMemo(() => createHolo({ color: '#5FE3DB', size: 0.75, lines: 0.6 }), [])
  const orbitMat = useMemo(() => createHolo({ color: '#5FE3DB', size: 0.7, lines: 0.3 }), [])
  const coreMat = useMemo(() => createHolo({ color: '#EAF8FA', size: 0.9, lines: 0.55 }), [])
  const flowMat = useMemo(createFlowMat, [])
  const pathMat = useMemo(createPathMat, [])
  const floor = useMemo(dotFloor, [])

  const curves = useMemo(() => GATES.map((_, k) => streamCurve(k)), [])

  const pathGeo = useMemo(() => {
    const pos: number[] = [], us: number[] = []
    curves.forEach((c) => {
      const pts = c.getSpacedPoints(120)
      for (let i = 0; i < pts.length - 1; i++) {
        pos.push(pts[i].x, pts[i].y, pts[i].z, pts[i + 1].x, pts[i + 1].y, pts[i + 1].z)
        us.push(i / 120, (i + 1) / 120)
      }
    })
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('aU', new THREE.Float32BufferAttribute(us, 1))
    return g
  }, [curves])

  // the flow: particles travel a stream, then circle the follow-up orbit once and fade into the core
  const flow = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const pos = new Float32Array(FLOW_N * 3), size = new Float32Array(FLOW_N), alpha = new Float32Array(FLOW_N), col = new Float32Array(FLOW_N * 3)
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage))
    g.setAttribute('aSize', new THREE.BufferAttribute(size, 1))
    g.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1).setUsage(THREE.DynamicDrawUsage))
    g.setAttribute('aColor', new THREE.BufferAttribute(col, 3))
    let s = 4242
    const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646 }
    const parts = Array.from({ length: FLOW_N }, (_, i) => {
      const orbit = i >= PER_STREAM * 3
      const lead = rnd() > 0.93
      const r = rnd(), c = lead || r > 0.62 ? WHITE : r > 0.25 ? TEAL : DEEP
      col.set([c.r, c.g, c.b], i * 3)
      size[i] = lead ? 2.4 : 0.9 + rnd() * 0.8
      return {
        k: orbit ? -1 : Math.floor(i / PER_STREAM),
        u: rnd(),
        speed: 0.055 + rnd() * 0.035,
        jx: (rnd() - 0.5) * 2, jy: (rnd() - 0.5) * 2, jz: (rnd() - 0.5) * 2,
        spread: 0.04 + rnd() * 0.1,
        lead,
        phase: rnd() * Math.PI * 2,
        r: ORBIT_R + (rnd() - 0.5) * 0.12,
        tilt: (rnd() - 0.5) * 0.08,
      }
    })
    return { g, pos, alpha, parts }
  }, [])

  const tmp = useMemo(() => ({ p: new THREE.Vector3(), a: new THREE.Vector3() }), [])
  const anchorPts = useMemo(() => [
    new THREE.Vector3(DOSSIER.x, -1.6, 0.2),
    new THREE.Vector3(DOSSIER.x, 1.3, 0),
    new THREE.Vector3(GATES[0].x, GATES[0].y + GATE_R + 0.32, GATES[0].z),
    new THREE.Vector3(GATES[1].x, GATES[1].y - GATE_R - 0.32, GATES[1].z),
    new THREE.Vector3(GATES[2].x, GATES[2].y - GATE_R - 0.32, GATES[2].z),
    new THREE.Vector3(FOLLOW.x - 0.35, -ORBIT_R - 0.5, 0),
  ], [])

  useFrame((state, dt) => {
    const pr = presence()
    if (pr <= 0) { INJURY_LABELS.forEach((_, i) => hideAnchor(`injury-${i}`)); return }
    const t = reduced ? 6 : state.clock.elapsedTime
    const step = reduced ? 0 : Math.min(dt, 1 / 30)
    for (const m of [docMat, gateMat, iconMat, orbitMat, coreMat, flowMat, pathMat, floor.m]) m.uniforms.uFade.value = pr

    // dossier: four sheets slide into a fanned stack, hold, then breathe
    const loop = t % 10
    sheets.current.forEach((sh, i) => {
      if (!sh) return
      const k = reduced ? 1 : THREE.MathUtils.smoothstep(loop, 0.3 + i * 0.35, 1.3 + i * 0.35)
      const out = reduced ? 0 : THREE.MathUtils.smoothstep(loop, 9.2, 10)
      const e = k * (1 - out)
      sh.position.set(DOSSIER.x - 0.18 * i + (1 - e) * -1.4, 0.04 * Math.sin(t * 0.8 + i), -0.32 * i + 0.48)
      sh.rotation.set(0, 0.55 + 0.05 * i, 0.03 * (i - 1.5))
      sh.scale.setScalar(Math.max(0.001, e))
    })

    // gates turn slowly and brighten as the stream passes through
    gates.current.forEach((g, k) => {
      if (!g) return
      g.rotation.z = t * 0.12 * (k % 2 ? -1 : 1)
      const ic = icons.current[k]
      if (ic) ic.rotation.y = Math.sin(t * 0.6 + k) * 0.6
    })
    gateMat.uniforms.uGlow.value = 0.25 + 0.2 * Math.sin(t * 1.6)
    coreMat.uniforms.uGlow.value = 0.3 + 0.3 * Math.sin(t * 2.2)
    if (core.current) { core.current.rotation.y = t * 0.35; core.current.rotation.x = t * 0.21 }

    const { pos, alpha, parts } = flow
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i]
      p.u += p.speed * step
      if (p.k >= 0) {
        if (p.u > 1) p.u -= 1
        curves[p.k].getPointAt(p.u, tmp.p)
        // streams are tight at the gates, looser in between
        const g = Math.abs(p.u - 0.5) * 2
        const sp = p.spread * (0.35 + g * 0.9)
        tmp.p.x += p.jx * sp * 0.3; tmp.p.y += p.jy * sp; tmp.p.z += p.jz * sp
        alpha[i] = THREE.MathUtils.smoothstep(p.u, 0, 0.08) * THREE.MathUtils.smoothstep(1 - p.u, 0, 0.06) * (p.lead ? 1 : 0.85)
      } else {
        // follow-up orbit: a slow tilted ring around the resolved core
        const a = p.phase + p.u * Math.PI * 2 * 1.6
        tmp.p.set(FOLLOW.x + Math.cos(a) * p.r, Math.sin(a) * p.r * 0.32 + p.tilt + p.jy * 0.03, Math.sin(a) * p.r * 0.95)
        alpha[i] = 0.55 + 0.35 * Math.sin(a * 3 + p.phase)
      }
      pos[i * 3] = tmp.p.x; pos[i * 3 + 1] = tmp.p.y; pos[i * 3 + 2] = tmp.p.z
    }
    flow.g.attributes.position.needsUpdate = true
    flow.g.attributes.aAlpha.needsUpdate = true

    const c = WORLDS[7].center
    // phones have room for the three carrier labels only; the copy below names the other steps
    const narrow = size.width < 768
    anchorPts.forEach((v, i) => {
      if (narrow && (i < 2 || i > 4)) hideAnchor(`injury-${i}`)
      else projectAnchor(`injury-${i}`, tmp.a.copy(v).add(c), camera, size.width, size.height, gate(pr))
    })
  })

  return (
    <group>
      <points geometry={floor.g} material={floor.m} frustumCulled={false} />
      <lineSegments geometry={pathGeo} material={pathMat} />

      {/* the case dossier */}
      {Array.from({ length: 4 }, (_, i) => (
        <Holo key={i} ref={(el) => (sheets.current[i] = el)} mat={docMat} geo={() => new THREE.BoxGeometry(1.0, 1.32, 0.012)} count={360} seed={92 + i} />
      ))}

      {/* carrier gates */}
      {GATES.map((g, k) => (
        <group key={k} position={g} rotation={[0, 0.35, 0]}>
          <group ref={(el) => (icons.current[k] = el)} scale={k === 0 ? 0.24 : 0.26}>
            <Holo mat={iconMat} geo={CARRIER_ICONS[k]} count={700} seed={130 + k} />
          </group>
          <group ref={(el) => (gates.current[k] = el)}>
            <Holo mat={gateMat} geo={() => new THREE.TorusGeometry(GATE_R, 0.012, 6, 96)} count={420} edges={0} seed={100 + k} />
            <Holo mat={orbitMat} geo={() => new THREE.RingGeometry(GATE_R * 0.78, GATE_R * 0.8, 64, 1, 0, Math.PI * 1.4)} count={140} edges={0} seed={103 + k} />
          </group>
        </group>
      ))}

      {/* follow-up orbit and the resolved core */}
      <group position={FOLLOW}>
        <Holo mat={orbitMat} rotation={[Math.PI / 2 - 0.32, 0, 0]} geo={() => new THREE.TorusGeometry(ORBIT_R, 0.01, 6, 128)} count={360} edges={0} seed={110} />
        <group ref={core}>
          <Holo mat={coreMat} geo={() => new THREE.IcosahedronGeometry(0.34, 1)} count={380} edges={10} seed={111} />
        </group>
      </group>

      <points geometry={flow.g} material={flowMat} frustumCulled={false} />
    </group>
  )
}
