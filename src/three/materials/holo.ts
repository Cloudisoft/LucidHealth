import * as THREE from 'three'
import { fogFade } from './glsl'

/**
 * "Holo" — forms drawn as fields of light instead of solid glass.
 *
 * Every shape is sampled into soft particles on its surface plus hairline edges.
 * Particles twinkle, breathe along their normals and open into bokeh when they are
 * out of the camera's focal distance, which gives the scene depth without a costly
 * depth-of-field pass.
 *
 * The material keeps the uniform names of the old glass material (uFade, uGlow,
 * uOpacity, uTime, uColor) so worlds drive it the same way. Its hairline material
 * (userData.lines) shares those uniform objects, so both follow automatically.
 */

/** Uniforms shared by every holo material; updated once per frame by <HoloClock/>. */
export const holoShared = {
  uTime: { value: 0 },
  uPixel: { value: 1 },
  uFocus: { value: 15 },
}

export interface HoloOpts {
  color?: THREE.ColorRepresentation
  /** particle size multiplier */
  size?: number
  /** hairline opacity (0 = none) */
  lines?: number
  opacity?: number
}

export function createHolo(o: HoloOpts = {}) {
  const own = {
    uColor: { value: new THREE.Color(o.color ?? '#8AF3FF') },
    uFade: { value: 1 },
    uGlow: { value: 0 },
    uOpacity: { value: o.opacity ?? 1 },
    uSize: { value: o.size ?? 1 },
    uLines: { value: o.lines ?? 0.32 },
  }
  const uniforms = { ...own, ...holoShared }

  const points = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms,
    vertexShader: /* glsl */ `
      attribute vec3 aNormal; attribute vec2 aSeed;
      uniform float uTime; uniform float uPixel; uniform float uFocus; uniform float uSize; uniform float uGlow;
      uniform float uFade; uniform float uOpacity; uniform vec3 uColor;
      varying vec3 vC; varying float vA;
      ${fogFade}
      void main(){
        vec3 p = position + aNormal * sin(uTime * 1.3 + aSeed.x * 31.0) * 0.018;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float depth = -mv.z;
        float coc = abs(depth - uFocus) * 0.055;
        float tw = 0.72 + 0.28 * sin(uTime * 2.1 + aSeed.x * 57.0);
        // about one particle in five burns white: brand teal with clean white light through it
        float spark = step(0.94, aSeed.y);
        float white = step(0.78, fract(aSeed.x * 7.13));
        vC = mix(uColor, vec3(0.93, 0.97, 0.99), max(white * 0.85, spark * 0.7) + uGlow * 0.15) * (0.85 + uGlow * 1.1 + spark * 0.6);
        vA = uFade * uOpacity * lhFog(depth) * tw / (1.0 + coc * coc * 1.4);
        float s = uSize * (0.75 + aSeed.y * 0.5 + spark * 0.6) * (1.0 + coc) * (1.0 + uGlow * 0.25);
        gl_PointSize = clamp(s * uPixel * 38.0 / depth, 0.0, 42.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vC; varying float vA;
      void main(){
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d);
        a = a * a * (0.55 + 0.45 * smoothstep(0.2, 0.0, d));
        gl_FragColor = vec4(vC * a * vA, 1.0);
      }`,
  })

  const lines = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms,
    vertexShader: /* glsl */ `
      varying float vDepth;
      void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vDepth = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uFade; uniform float uOpacity; uniform float uGlow; uniform float uLines; varying float vDepth;
      ${fogFade}
      void main(){ gl_FragColor = vec4(mix(uColor, vec3(0.93, 0.97, 0.99), 0.3) * uLines * (0.6 + uGlow * 0.9) * uFade * uOpacity * lhFog(vDepth), 1.0); }`,
  })

  points.userData.lines = lines
  return points
}

export type HoloMaterial = ReturnType<typeof createHolo>

/**
 * Area-weighted random points on a mesh surface, with their normals and two random seeds.
 * Deterministic for a given seed so forms look the same on every visit.
 */
export function sampleSurface(source: THREE.BufferGeometry, count: number, seed = 1) {
  const geo = source.index ? source.toNonIndexed() : source
  const pos = geo.getAttribute('position') as THREE.BufferAttribute
  const tris = pos.count / 3
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3()
  const cum = new Float32Array(tris)
  let total = 0
  for (let t = 0; t < tris; t++) {
    a.fromBufferAttribute(pos, t * 3); b.fromBufferAttribute(pos, t * 3 + 1); c.fromBufferAttribute(pos, t * 3 + 2)
    total += e1.subVectors(b, a).cross(e2.subVectors(c, a)).length() * 0.5
    cum[t] = total
  }
  let s = seed * 9973 + 17
  const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646 }
  const P = new Float32Array(count * 3), N = new Float32Array(count * 3), S = new Float32Array(count * 2)
  for (let i = 0; i < count; i++) {
    const r = rnd() * total
    let lo = 0, hi = tris - 1
    while (lo < hi) { const mid = (lo + hi) >> 1; if (cum[mid] < r) lo = mid + 1; else hi = mid }
    a.fromBufferAttribute(pos, lo * 3); b.fromBufferAttribute(pos, lo * 3 + 1); c.fromBufferAttribute(pos, lo * 3 + 2)
    let u = rnd(), v = rnd()
    if (u + v > 1) { u = 1 - u; v = 1 - v }
    const p = a.clone().addScaledVector(e1.subVectors(b, a), u).addScaledVector(e2.subVectors(c, a), v)
    n.subVectors(b, a).cross(e2.subVectors(c, a)).normalize()
    P.set([p.x, p.y, p.z], i * 3); N.set([n.x, n.y, n.z], i * 3); S.set([rnd(), rnd()], i * 2)
  }
  if (geo !== source) geo.dispose()
  const out = new THREE.BufferGeometry()
  out.setAttribute('position', new THREE.BufferAttribute(P, 3))
  out.setAttribute('aNormal', new THREE.BufferAttribute(N, 3))
  out.setAttribute('aSeed', new THREE.BufferAttribute(S, 2))
  out.computeBoundingSphere()
  return out
}
