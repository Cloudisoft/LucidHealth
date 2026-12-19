import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/**
 * Recognisable 3D icons, built from simple solids so they can be drawn as light
 * by <Holo> (surface particles + hairline edges). Each icon is centred on the
 * origin and about 2 units tall, so worlds can place and scale them uniformly.
 */

type Part = THREE.BufferGeometry
const m4 = new THREE.Matrix4()
const q = new THREE.Quaternion()
const e = new THREE.Euler()

/** position-only copy, moved / rotated / scaled */
function put(g: Part, p: [number, number, number] = [0, 0, 0], r: [number, number, number] = [0, 0, 0], s: number | [number, number, number] = 1): Part {
  const src = g.index ? g.toNonIndexed() : g
  const out = new THREE.BufferGeometry()
  out.setAttribute('position', (src.getAttribute('position') as THREE.BufferAttribute).clone())
  const sc = typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s)
  out.applyMatrix4(m4.compose(new THREE.Vector3(...p), q.setFromEuler(e.set(...r)), sc))
  if (src !== g) src.dispose()
  g.dispose()
  return out
}
const merge = (parts: Part[]) => {
  const g = mergeGeometries(parts, false)!
  parts.forEach((p) => p.dispose())
  return g
}
const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d)
const cyl = (rt: number, rb: number, h: number, seg = 32) => new THREE.CylinderGeometry(rt, rb, h, seg)
const tube = (pts: THREE.Vector3[], r: number, seg = 64, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), seg, r, 8, closed)
const v = (x: number, y: number, z = 0) => new THREE.Vector3(x, y, z)
const extrude = (s: THREE.Shape, depth = 0.18, bevel = 0.04) =>
  new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 24 }).translate(0, 0, -depth / 2)

/** DNA double helix with base-pair rungs */
export function dna(height = 3.4, turns = 2.2, radius = 0.62) {
  const parts: Part[] = []
  const n = 120
  for (const phase of [0, Math.PI]) {
    const pts = Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n, a = t * turns * Math.PI * 2 + phase
      return v(Math.cos(a) * radius, (t - 0.5) * height, Math.sin(a) * radius)
    })
    parts.push(put(tube(pts, 0.055, 220)))
  }
  const rungs = Math.round(turns * 10)
  for (let i = 0; i <= rungs; i++) {
    const t = i / rungs, a = t * turns * Math.PI * 2, y = (t - 0.5) * height
    parts.push(put(cyl(0.022, 0.022, radius * 2, 8), [0, y, 0], [0, -a, Math.PI / 2]))
    parts.push(put(new THREE.SphereGeometry(0.07, 10, 8), [Math.cos(a) * radius, y, Math.sin(a) * radius]))
    parts.push(put(new THREE.SphereGeometry(0.07, 10, 8), [-Math.cos(a) * radius, y, -Math.sin(a) * radius]))
  }
  return merge(parts)
}

/** Syringe pointing down: plunger, flange, graduated barrel, hub and needle */
export function syringe() {
  const parts: Part[] = [
    put(cyl(0.26, 0.26, 1.5, 40), [0, 0.1, 0]),
    put(cyl(0.29, 0.29, 0.05, 40), [0, 0.62, 0]),
    put(box(0.95, 0.06, 0.3), [0, 0.86, 0]),
    put(cyl(0.05, 0.05, 0.8, 12), [0, 1.18, 0]),
    put(cyl(0.24, 0.24, 0.06, 32), [0, 1.6, 0]),
    put(cyl(0.2, 0.2, 0.08, 32), [0, 0.46, 0]),
    put(cyl(0.06, 0.24, 0.24, 24), [0, -0.77, 0]),
    put(cyl(0.012, 0.012, 0.9, 8), [0, -1.33, 0]),
  ]
  for (let i = 0; i < 6; i++) parts.push(put(box(0.16, 0.012, 0.02), [0.2, -0.45 + i * 0.18, 0.2], [0, Math.PI / 4, 0]))
  return merge(parts)
}

/** Stethoscope: ear tubes, binaural, tubing and chest piece */
export function stethoscope() {
  const parts: Part[] = [
    put(tube([v(-0.55, 1.45), v(-0.6, 1.0), v(-0.35, 0.45), v(0, 0.2)], 0.04)),
    put(tube([v(0.55, 1.45), v(0.6, 1.0), v(0.35, 0.45), v(0, 0.2)], 0.04)),
    put(new THREE.SphereGeometry(0.08, 12, 8), [-0.55, 1.5, 0]),
    put(new THREE.SphereGeometry(0.08, 12, 8), [0.55, 1.5, 0]),
    put(tube([v(0, 0.2), v(0.1, -0.4, 0.1), v(0.7, -0.9, 0.2), v(0.95, -0.4, 0.1), v(0.8, -0.05)], 0.045, 80)),
    put(cyl(0.34, 0.34, 0.12, 40), [0.8, -0.1, 0], [Math.PI / 2, 0, 0]),
    put(new THREE.TorusGeometry(0.34, 0.03, 8, 40), [0.8, -0.1, 0.07]),
  ]
  return merge(parts)
}

/** Clipboard with a checked list */
export function clipboard() {
  const parts: Part[] = [put(box(1.4, 1.85, 0.06)), put(box(0.6, 0.22, 0.12), [0, 0.95, 0.04])]
  for (let i = 0; i < 4; i++) {
    const y = 0.45 - i * 0.36
    parts.push(put(box(0.7, 0.05, 0.03), [0.12, y, 0.05]))
    parts.push(put(box(0.14, 0.04, 0.03), [-0.42, y - 0.02, 0.05], [0, 0, -0.8]))
    parts.push(put(box(0.24, 0.04, 0.03), [-0.33, y + 0.03, 0.05], [0, 0, 0.9]))
  }
  return merge(parts)
}

/** Patient ID / insurance card */
export function idCard() {
  const s = new THREE.Shape()
  const W = 1.9, H = 1.2, R = 0.14
  s.moveTo(-W / 2 + R, -H / 2); s.lineTo(W / 2 - R, -H / 2); s.quadraticCurveTo(W / 2, -H / 2, W / 2, -H / 2 + R)
  s.lineTo(W / 2, H / 2 - R); s.quadraticCurveTo(W / 2, H / 2, W / 2 - R, H / 2); s.lineTo(-W / 2 + R, H / 2)
  s.quadraticCurveTo(-W / 2, H / 2, -W / 2, H / 2 - R); s.lineTo(-W / 2, -H / 2 + R); s.quadraticCurveTo(-W / 2, -H / 2, -W / 2 + R, -H / 2)
  const parts: Part[] = [
    put(extrude(s, 0.04, 0.02)),
    put(new THREE.SphereGeometry(0.2, 16, 12), [-0.5, 0.14, 0.06], [0, 0, 0], [1, 1, 0.3]),
    put(new THREE.SphereGeometry(0.3, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), [-0.5, -0.33, 0.06], [0, 0, 0], [1, 0.8, 0.3]),
  ]
  for (let i = 0; i < 3; i++) parts.push(put(box(i === 0 ? 0.8 : 0.62, 0.06, 0.03), [0.32 - (i === 0 ? 0 : 0.09), 0.25 - i * 0.24, 0.06]))
  return merge(parts)
}

/** </> coding brackets */
export function codeBrackets() {
  const bar = (p: [number, number, number], r: number, len = 0.8) => put(box(len, 0.13, 0.13), p, [0, 0, r])
  return merge([
    bar([-0.75, 0.25, 0], 0.62), bar([-0.75, -0.25, 0], -0.62),
    bar([0.75, 0.25, 0], -0.62), bar([0.75, -0.25, 0], 0.62),
    bar([0, 0, 0], 1.25, 1.5),
  ])
}

/** Paper plane: a claim on its way */
export function paperPlane() {
  const g = new THREE.BufferGeometry()
  const nose = [1.2, 0, 0], tail = [-1, 0, 0], wl = [-1.1, 0.05, 0.95], wr = [-1.1, 0.05, -0.95], keel = [-1, -0.42, 0]
  const tri = [...nose, ...wl, ...tail, ...nose, ...tail, ...wr, ...nose, ...keel, ...tail, ...nose, ...tail, ...keel]
  g.setAttribute('position', new THREE.Float32BufferAttribute(tri, 3))
  return merge([put(g, [0, 0, 0], [0.35, 0, 0.12])])
}

/** Stack of coins with an embossed dollar sign on top */
export function coins() {
  const parts: Part[] = []
  for (let i = 0; i < 3; i++) {
    parts.push(put(cyl(0.8, 0.8, 0.16, 48), [i * 0.06, -0.45 + i * 0.2, 0]))
    parts.push(put(new THREE.TorusGeometry(0.8, 0.02, 6, 48), [i * 0.06, -0.37 + i * 0.2, 0], [Math.PI / 2, 0, 0]))
  }
  const S = [v(0.22, 0.28), v(0, 0.36), v(-0.2, 0.22), v(-0.08, 0.04), v(0.12, -0.06), v(0.2, -0.24), v(0, -0.36), v(-0.22, -0.28)]
  parts.push(put(tube(S, 0.045, 60), [0.12, 0.08, 0], [-Math.PI / 2, 0, 0]))
  parts.push(put(cyl(0.035, 0.035, 0.08, 8), [0.12, 0.1, -0.46]))
  parts.push(put(cyl(0.035, 0.035, 0.08, 8), [0.12, 0.1, 0.46]))
  // tilt towards the viewer so the face and its $ read
  return merge(parts).rotateX(0.75)
}

/** Two chasing arrows: receivables recovered, denials reworked */
export function cycleArrows() {
  const parts: Part[] = []
  for (const k of [0, 1]) {
    const start = k * Math.PI
    const arc = new THREE.TorusGeometry(0.9, 0.09, 10, 64, Math.PI * 0.8)
    parts.push(put(arc, [0, 0, 0], [0, 0, start + 0.15]))
    const a = start + 0.15 + Math.PI * 0.8
    parts.push(put(new THREE.ConeGeometry(0.24, 0.42, 20), [Math.cos(a) * 0.9, Math.sin(a) * 0.9, 0], [0, 0, a]))
  }
  return merge(parts)
}

/** Rising bar chart with a trend line */
export function barChart() {
  const hs = [0.6, 1.0, 0.8, 1.5]
  const parts: Part[] = [put(box(2.2, 0.06, 0.6), [0, -0.8, 0])]
  hs.forEach((h, i) => parts.push(put(box(0.34, h, 0.34), [-0.75 + i * 0.5, -0.77 + h / 2, 0])))
  parts.push(put(tube([v(-0.75, 0.0, 0.3), v(-0.25, 0.45, 0.3), v(0.25, 0.25, 0.3), v(0.75, 0.95, 0.3)], 0.03)))
  return merge(parts)
}

/** Dumbbell: physical therapy and rehab */
export function dumbbell() {
  const parts: Part[] = [put(cyl(0.07, 0.07, 2.1, 16), [0, 0, 0], [0, 0, Math.PI / 2])]
  for (const s of [-1, 1]) {
    parts.push(put(cyl(0.42, 0.42, 0.16, 40), [s * 0.62, 0, 0], [0, 0, Math.PI / 2]))
    parts.push(put(cyl(0.34, 0.34, 0.14, 40), [s * 0.8, 0, 0], [0, 0, Math.PI / 2]))
    parts.push(put(cyl(0.1, 0.1, 0.06, 16), [s * 0.95, 0, 0], [0, 0, Math.PI / 2]))
  }
  return merge(parts)
}

/** Spine: stacked vertebrae with discs, a gentle S curve */
export function spine(n = 11) {
  const parts: Part[] = []
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), y = (t - 0.5) * 3.2, x = Math.sin(t * Math.PI * 1.6) * 0.18
    const s = 0.85 + (1 - t) * 0.3
    parts.push(put(cyl(0.3 * s, 0.32 * s, 0.17, 24), [x, y, 0]))
    parts.push(put(box(0.12, 0.08, 0.34 * s), [x, y, -0.36 * s]))
    parts.push(put(box(0.5 * s, 0.06, 0.08), [x, y + 0.02, -0.22 * s]))
    if (i < n - 1) parts.push(put(cyl(0.24 * s, 0.24 * s, 0.07, 20), [x, y + 0.15, 0]))
  }
  return merge(parts)
}

/** Capsules and a tablet: pain management */
export function capsules() {
  return merge([
    put(new THREE.CapsuleGeometry(0.28, 0.9, 8, 24), [-0.25, 0.15, 0], [0, 0, 0.9]),
    put(cyl(0.29, 0.29, 0.03, 24), [-0.25, 0.15, 0], [0, 0, 0.9]),
    put(new THREE.CapsuleGeometry(0.24, 0.7, 8, 24), [0.45, -0.3, 0.2], [0.4, 0, -0.5]),
    put(cyl(0.36, 0.36, 0.14, 32), [-0.3, -0.75, 0.1], [1.2, 0, 0.2]),
    put(box(0.5, 0.02, 0.04), [-0.3, -0.72, 0.17], [1.2, 0, 0.2]),
  ])
}

/** Medical cross: multi-specialty care */
export function medicalCross() {
  const a = 0.42, b = 1.2
  const s = new THREE.Shape()
  s.moveTo(-a, b); s.lineTo(a, b); s.lineTo(a, a); s.lineTo(b, a); s.lineTo(b, -a); s.lineTo(a, -a)
  s.lineTo(a, -b); s.lineTo(-a, -b); s.lineTo(-a, -a); s.lineTo(-b, -a); s.lineTo(-b, a); s.lineTo(-a, a); s.lineTo(-a, b)
  return merge([put(extrude(s, 0.32, 0.08), [0, 0, 0], [0, 0, 0], 0.9)])
}

function shieldShape(w = 1.5, h = 1.9) {
  const s = new THREE.Shape()
  s.moveTo(0, h / 2)
  s.quadraticCurveTo(w * 0.32, h / 2 - 0.02, w / 2, h / 2 - 0.22)
  s.lineTo(w / 2, 0.05)
  s.quadraticCurveTo(w / 2, -h * 0.32, 0, -h / 2)
  s.quadraticCurveTo(-w / 2, -h * 0.32, -w / 2, 0.05)
  s.lineTo(-w / 2, h / 2 - 0.22)
  s.quadraticCurveTo(-w * 0.32, h / 2 - 0.02, 0, h / 2)
  return s
}

/** Shield with a padlock: data protection */
export function shieldLock() {
  return merge([
    put(extrude(shieldShape(1.9, 2.4), 0.2, 0.05)),
    put(box(0.72, 0.56, 0.18), [0, -0.2, 0.2]),
    put(new THREE.TorusGeometry(0.24, 0.06, 10, 32, Math.PI), [0, 0.08, 0.2]),
    put(cyl(0.06, 0.06, 0.16, 12), [0, -0.16, 0.3], [Math.PI / 2, 0, 0]),
  ])
}

/** Shield with a check: coverage / no-fault plan */
export function shieldCheck() {
  return merge([
    put(extrude(shieldShape(1.5, 1.9), 0.16, 0.04)),
    put(box(0.36, 0.12, 0.1), [-0.18, -0.08, 0.16], [0, 0, -0.8]),
    put(box(0.7, 0.12, 0.1), [0.14, 0.06, 0.16], [0, 0, 0.9]),
  ])
}

/** Low-poly car: auto carrier */
export function car() {
  const parts: Part[] = [
    put(box(2.2, 0.42, 0.95), [0, -0.1, 0]),
    put(cyl(0.36, 0.52, 0.42, 4), [-0.1, 0.32, 0], [0, Math.PI / 4, 0], [1.6, 1, 1.1]),
  ]
  for (const x of [-0.7, 0.7]) for (const z of [-0.48, 0.48]) {
    parts.push(put(cyl(0.26, 0.26, 0.16, 28), [x, -0.32, z], [Math.PI / 2, 0, 0]))
  }
  return merge(parts)
}

/** Hard hat: workers' compensation */
export function hardHat() {
  return merge([
    put(new THREE.SphereGeometry(0.85, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), [0, -0.2, 0], [0, 0, 0], [1, 1.15, 1]),
    put(cyl(1.0, 1.0, 0.06, 48), [0.12, -0.2, 0], [0, 0, 0], [1.05, 1, 0.92]),
    put(new THREE.TorusGeometry(0.86, 0.06, 8, 48, Math.PI), [0, -0.2, 0], [0, Math.PI / 2, 0], [1, 1.15, 1]),
      ])
}

/** Folder of case documents */
export function caseFolder() {
  const parts: Part[] = [
    put(box(1.8, 1.3, 0.05), [0, -0.05, -0.08]),
    put(box(0.6, 0.16, 0.05), [-0.55, 0.66, -0.08]),
  ]
  for (let i = 0; i < 3; i++) parts.push(put(box(1.55 - i * 0.08, 1.1, 0.02), [0.04 * i, 0.06 * i, 0.02 + i * 0.05], [0, 0, (i - 1) * 0.04]))
  parts.push(put(box(1.85, 1.0, 0.05), [0, -0.2, 0.2], [-0.12, 0, 0]))
  return merge(parts)
}

/** Magnifier: audit and review */
export function magnifier() {
  return merge([
    put(new THREE.TorusGeometry(0.62, 0.1, 12, 48), [-0.2, 0.25, 0]),
    put(cyl(0.11, 0.13, 1.0, 16), [0.45, -0.48, 0], [0, 0, 0.75]),
  ])
}

/** Handshake stand-in: two linked rings (partnership) */
export function linkedRings() {
  return merge([
    put(new THREE.TorusGeometry(0.75, 0.1, 12, 56), [-0.45, 0, 0]),
    put(new THREE.TorusGeometry(0.75, 0.1, 12, 56), [0.45, 0, 0], [Math.PI / 2, 0, 0]),
  ])
}

/** Heart with a pulse line: the patient at the centre of the work */
export function heartPulse() {
  const s = new THREE.Shape()
  s.moveTo(0, -0.95)
  s.bezierCurveTo(-0.15, -0.75, -1.1, -0.2, -1.05, 0.35)
  s.bezierCurveTo(-1.0, 0.95, -0.25, 1.0, 0, 0.5)
  s.bezierCurveTo(0.25, 1.0, 1.0, 0.95, 1.05, 0.35)
  s.bezierCurveTo(1.1, -0.2, 0.15, -0.75, 0, -0.95)
  return merge([
    put(extrude(s, 0.32, 0.08)),
    put(tube([v(-1.6, 0, 0.3), v(-0.6, 0, 0.3), v(-0.35, 0.45, 0.3), v(-0.1, -0.5, 0.3), v(0.15, 0.3, 0.3), v(0.35, 0, 0.3), v(1.6, 0, 0.3)], 0.035, 120)),
  ])
}
