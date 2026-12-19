/**
 * Lucid Health — 30 second motion film.
 *
 * A deterministic scene: `window.renderFrame(t)` draws the exact frame for time t (seconds),
 * so scripts/render-film.mjs can capture it frame by frame and encode an MP4.
 * Open /film/ in a browser (vite dev) to preview it playing in real time.
 *
 * One particle system morphs between seven formations, one per chapter of the revenue cycle,
 * with typography and glass UI cards animated over it. All copy is taken from verified site
 * content (src/content/site.ts) — no numbers, outcomes or unconfirmed services.
 */
import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import './film.css'

const W = 1920, H = 1080, DURATION = 30
const N = 16000

/* ───────────────────────── helpers ───────────────────────── */
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x)
const smooth = (x: number) => { x = clamp01(x); return x * x * (3 - 2 * x) }
const easeOut = (x: number) => 1 - Math.pow(1 - clamp01(x), 3)
const easeInOut = (x: number) => { x = clamp01(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2 }
const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a))
const lerp = (a: number, b: number, k: number) => a + (b - a) * k

function mulberry32(a: number) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
const rand = mulberry32(20261219)
const R = Array.from({ length: 6 }, () => { const a = new Float32Array(N); for (let i = 0; i < N; i++) a[i] = rand(); return a })
const [R1, R2, R3, R4, R5, R6] = R

function ecg(x: number) {
  const p = x - Math.floor(x)
  const g = (c: number, w: number, a: number) => a * Math.exp(-((p - c) * (p - c)) / (w * w))
  return g(0.2, 0.035, 0.12) + g(0.42, 0.012, -0.18) + g(0.46, 0.014, 1.0) + g(0.5, 0.014, -0.35) + g(0.72, 0.06, 0.22)
}

/* ───────────────────────── scenes ───────────────────────── */
interface Scene { key: string; a: number; b: number }
const SCENES: Scene[] = [
  { key: 'visit', a: 0, b: 4.3 },
  { key: 'access', a: 4.3, b: 8.5 },
  { key: 'coding', a: 8.5, b: 12.7 },
  { key: 'claims', a: 12.7, b: 16.9 },
  { key: 'recovery', a: 16.9, b: 21.1 },
  { key: 'reporting', a: 21.1, b: 25.3 },
  { key: 'finale', a: 25.3, b: 30 },
]

/* ───────────────────────── formations ───────────────────────── */
// Each formation writes one particle's position, color, alpha and size for time t (local lt).
interface Out { x: number; y: number; z: number; r: number; g: number; b: number; a: number; s: number }
const TEAL = [0.07, 0.64, 0.63], TEAL_L = [0.25, 0.84, 0.81], CYAN = [0.54, 0.95, 1.0], WHITE = [0.93, 0.97, 1.0], CORAL = [0.95, 0.42, 0.29]
function col(o: Out, c: number[], k = 1) { o.r = c[0] * k; o.g = c[1] * k; o.b = c[2] * k }
function mixc(o: Out, c1: number[], c2: number[], m: number, k = 1) { o.r = lerp(c1[0], c2[0], m) * k; o.g = lerp(c1[1], c2[1], m) * k; o.b = lerp(c1[2], c2[2], m) * k }

const tmpV = new THREE.Vector3(), tmpE = new THREE.Euler()
function rotate(o: Out, cx: number, cy: number, cz: number, rx: number, ry: number, rz = 0) {
  tmpV.set(o.x, o.y, o.z).applyEuler(tmpE.set(rx, ry, rz))
  o.x = tmpV.x + cx; o.y = tmpV.y + cy; o.z = tmpV.z + cz
}

// 0 — the visit: a heartbeat trace drawn across the frame
function fVisit(i: number, lt: number, o: Out) {
  const u = R1[i]
  const head = easeInOut(lt / 2.4)
  const halo = R4[i] < 0.22
  o.x = -10.8 + u * 21.6
  o.y = -3.35 + ecg(u * 3.2 + 0.1) * 1.9 + (R2[i] - 0.5) * (halo ? 0.55 : 0.05)
  o.z = (R3[i] - 0.5) * (halo ? 0.9 : 0.3)
  const drawn = u < head ? 1 : 0
  const atHead = Math.exp(-Math.pow((head - u) * 26, 2))
  const pulse = lt > 2.4 ? Math.exp(-Math.pow((((lt - 2.4) * 0.42) % 1 - u) * 22, 2)) : 0
  if (!drawn) { o.x = -10.8 + head * 21.6; o.y = -3.35 }
  mixc(o, TEAL_L, CYAN, clamp01(atHead + pulse), 1 + atHead * 1.8 + pulse * 1.2)
  o.a = drawn * (halo ? 0.28 : 0.9)
  o.s = (halo ? 0.9 : 1.5) * (1 + atHead * 1.4 + pulse)
}

// 1 — access: a verification aperture
function fAccess(i: number, lt: number, t: number, o: Out) {
  const k = R4[i]
  const flash = Math.exp(-Math.pow((lt - 2.3) * 3.2, 2))
  if (k < 0.55) {
    const a = R1[i] * Math.PI * 2 + t * 0.22, b = R2[i] * Math.PI * 2, Rr = 2.55, r = 0.13 * Math.sqrt(R3[i])
    o.x = (Rr + r * Math.cos(b)) * Math.cos(a); o.y = (Rr + r * Math.cos(b)) * Math.sin(a); o.z = r * Math.sin(b)
    mixc(o, TEAL_L, WHITE, flash * 0.7 + R5[i] * 0.2, 1 + flash * 0.8)
    o.a = 0.9; o.s = 1.25
  } else if (k < 0.8) {
    const ring = Math.floor(R2[i] * 3), dir = ring % 2 ? -1 : 1
    const a = R1[i] * Math.PI * 2 + t * (0.45 - ring * 0.12) * dir
    const rad = 1.0 + ring * 0.45 + (R3[i] - 0.5) * 0.03
    o.x = Math.cos(a) * rad; o.y = Math.sin(a) * rad; o.z = (R3[i] - 0.5) * 0.06
    const dash = ((a / (Math.PI * 2)) * (14 + ring * 6)) % 1
    col(o, CYAN, 1 + flash)
    o.a = (dash < 0.55 ? 0.85 : 0.08); o.s = 1.0
  } else {
    const ang = t * 1.5 - R1[i] * 1.1, rad = Math.sqrt(R2[i]) * 2.35
    o.x = Math.cos(ang) * rad; o.y = Math.sin(ang) * rad; o.z = 0
    col(o, TEAL, 1.2); o.a = (1 - R1[i]) * 0.55; o.s = 0.9
  }
  rotate(o, 4.7, 0.25, 0, 0.28, -0.5)
}

// 2 — coding: the claim document, with three code chips flying in
const DOC_W = 3.2, DOC_H = 4.3
const CHIP_T = [0.6, 1.05, 1.5]
function chipTarget(j: number) { return { x: -0.98 + j * 1.0, y: 1.72 } }
function fCoding(i: number, lt: number, t: number, o: Out) {
  const k = R4[i]
  const ry = -0.38 + Math.sin(t * 0.5) * 0.05
  if (k < 0.34) {
    // rounded outline
    const per = 2 * (DOC_W + DOC_H), s = R1[i] * per
    let x: number, y: number
    if (s < DOC_W) { x = -DOC_W / 2 + s; y = DOC_H / 2 }
    else if (s < DOC_W + DOC_H) { x = DOC_W / 2; y = DOC_H / 2 - (s - DOC_W) }
    else if (s < 2 * DOC_W + DOC_H) { x = DOC_W / 2 - (s - DOC_W - DOC_H); y = -DOC_H / 2 }
    else { x = -DOC_W / 2; y = -DOC_H / 2 + (s - 2 * DOC_W - DOC_H) }
    o.x = x + (R2[i] - 0.5) * 0.03; o.y = y + (R3[i] - 0.5) * 0.03; o.z = (R5[i] - 0.5) * 0.05
    col(o, TEAL_L, 1.1); o.a = 0.85; o.s = 1.05
  } else if (k < 0.8) {
    const row = Math.floor(R1[i] * 10)
    const len = 0.45 + 0.5 * Math.abs(Math.sin(row * 12.9898))
    const on = smooth(seg(lt, 1.9 + row * 0.11, 2.3 + row * 0.11))
    o.x = -1.25 + R2[i] * len * 2.5 * on; o.y = 1.05 - row * 0.3 + (R3[i] - 0.5) * 0.05; o.z = 0
    col(o, row === 0 ? CYAN : WHITE, row === 0 ? 1.1 : 0.75); o.a = 0.75 * on; o.s = 0.95
  } else {
    const j = Math.floor(R1[i] * 3), tg = chipTarget(j)
    const p = easeOut(seg(lt, CHIP_T[j], CHIP_T[j] + 0.9))
    const sx = tg.x + (-6 + j * 2.6), sy = tg.y + (2.8 - j * 2.2), sz = 5
    const edge = R2[i] < 0.6
    let lx = (R3[i] - 0.5) * 0.92, ly = (R5[i] - 0.5) * 0.34
    if (edge) { if (R6[i] < 0.5) ly = R6[i] < 0.25 ? 0.17 : -0.17; else lx = R6[i] < 0.75 ? 0.46 : -0.46 }
    o.x = lerp(sx, tg.x, p) + lx; o.y = lerp(sy, tg.y, p) + ly; o.z = lerp(sz, 0.08, p)
    const land = Math.exp(-Math.pow((lt - CHIP_T[j] - 0.9) * 5, 2))
    mixc(o, CYAN, WHITE, land, 1.2 + land); o.a = edge ? 1 : 0.45; o.s = edge ? 1.1 : 0.8
  }
  rotate(o, 4.6, 0.1, 0, 0.06, ry)
}
const chipWorld = (j: number, lt: number, t: number) => {
  const tg = chipTarget(j), p = easeOut(seg(lt, CHIP_T[j], CHIP_T[j] + 0.9))
  const o = { x: lerp(tg.x - 6 + j * 2.6, tg.x, p), y: lerp(tg.y + 2.8 - j * 2.2, tg.y, p) + 0.5, z: lerp(5, 0.08, p), r: 0, g: 0, b: 0, a: 0, s: 0 }
  rotate(o, 4.6, 0.1, 0, 0.06, -0.38 + Math.sin(t * 0.5) * 0.05)
  return o
}

// 3 — claims: the claim travels to the payers
const SRC = new THREE.Vector3(1.6, -0.1, 0)
const PAYERS = [new THREE.Vector3(8.0, 2.7, -0.6), new THREE.Vector3(8.3, 0, -0.4), new THREE.Vector3(8.0, -2.7, -0.6)]
const bez = (a: number, b: number, c: number, u: number) => (1 - u) * (1 - u) * a + 2 * (1 - u) * u * b + u * u * c
function fClaims(i: number, lt: number, t: number, o: Out) {
  const k = R4[i]
  if (k < 0.12) {
    const edge = R2[i] < 0.55
    let lx = (R1[i] - 0.5) * 0.95, ly = (R3[i] - 0.5) * 1.25
    if (edge) { if (R5[i] < 0.5) ly = R5[i] < 0.25 ? 0.62 : -0.62; else lx = R5[i] < 0.75 ? 0.47 : -0.47 }
    o.x = SRC.x + lx; o.y = SRC.y + ly; o.z = 0
    col(o, edge ? TEAL_L : WHITE, edge ? 1.1 : 0.6); o.a = edge ? 0.9 : 0.4; o.s = 1
  } else if (k < 0.33) {
    const j = Math.floor(R3[i] * 3), P = PAYERS[j]
    const th = R1[i] * Math.PI * 2 + t * 0.4, ph = Math.acos(2 * R2[i] - 1), rad = 0.5 + (R5[i] - 0.5) * 0.05
    o.x = P.x + rad * Math.sin(ph) * Math.cos(th); o.y = P.y + rad * Math.cos(ph); o.z = P.z + rad * Math.sin(ph) * Math.sin(th)
    const arrive = Math.exp(-Math.pow((((lt * 0.55 + j * 0.33) % 1) - 0.5) * 6, 2))
    mixc(o, TEAL_L, CYAN, arrive, 1 + arrive * 0.6); o.a = 0.85; o.s = 1.1
  } else {
    const j = Math.floor(R3[i] * 3), P = PAYERS[j]
    const launch = smooth(seg(lt, 0.4, 1.6))
    const u = (R1[i] + lt * 0.3 + j * 0.13) % 1
    const cx = 4.8, cy = P.y * 0.3, cz = 1.7
    const sp = Math.sin(Math.PI * u)
    o.x = bez(SRC.x + 0.5, cx, P.x - 0.5, u); o.y = bez(SRC.y, cy, P.y, u) + (R2[i] - 0.5) * 0.14 * sp; o.z = bez(0, cz, P.z, u) + (R5[i] - 0.5) * 0.14 * sp
    const packet = R6[i] < 0.05
    mixc(o, TEAL, CYAN, packet ? 1 : 0.35, packet ? 2.0 : 0.95)
    o.a = (u < launch ? 1 : 0) * (packet ? 1 : 0.55); o.s = packet ? 2.0 : 0.9
  }
}

// 4 — payments, AR & denials: a living network, one denied claim repaired
const NET_C = new THREE.Vector3(4.9, 0, 0)
const NODES: THREE.Vector3[] = []
{
  const r = mulberry32(42)
  while (NODES.length < 34) {
    const p = new THREE.Vector3((r() - 0.5) * 2, (r() - 0.5) * 2, (r() - 0.5) * 2)
    if (p.length() > 1) continue
    p.multiply(new THREE.Vector3(3.3, 2.6, 1.6))
    if (NODES.every((q) => q.distanceTo(p) > 0.95)) NODES.push(p)
  }
}
const EDGES: [number, number][] = []
NODES.forEach((p, a) => {
  NODES.map((q, b) => ({ b, d: p.distanceTo(q) })).filter((e) => e.b !== a).sort((x, y) => x.d - y.d).slice(0, 2)
    .forEach(({ b }) => { if (!EDGES.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) EDGES.push([a, b]) })
})
const DENIED = NODES.reduce((best, p, i) => (p.distanceTo(new THREE.Vector3(-0.6, 0.9, 1)) < NODES[best].distanceTo(new THREE.Vector3(-0.6, 0.9, 1)) ? i : best), 0)
const FIX = 2.5
function netNode(n: number, lt: number) { return tmpN.copy(NODES[n]).applyAxisAngle(Y, lt * 0.14).add(NET_C) }
const tmpN = new THREE.Vector3(), tmpM = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0)
function fRecovery(i: number, lt: number, _t: number, o: Out) {
  const fixed = smooth(seg(lt, FIX, FIX + 0.6))
  if (R4[i] < 0.3) {
    const n = Math.floor(R1[i] * NODES.length), isD = n === DENIED
    const c = netNode(n, lt)
    const burst = isD && R5[i] < 0.45 && lt > FIX
    const rad = burst ? 0.22 + (lt - FIX) * 1.6 : (isD ? 0.26 : 0.1) * Math.cbrt(R2[i])
    const th = R2[i] * 6.283, ph = Math.acos(2 * R3[i] - 1)
    o.x = c.x + rad * Math.sin(ph) * Math.cos(th); o.y = c.y + rad * Math.cos(ph); o.z = c.z + rad * Math.sin(ph) * Math.sin(th)
    if (isD) mixc(o, CORAL, CYAN, fixed, 1.4 + fixed * 0.6); else col(o, R5[i] < 0.5 ? TEAL_L : CYAN, 1.1)
    o.a = burst ? Math.max(0, 1 - (lt - FIX) * 1.1) * 0.8 : 0.95; o.s = isD ? 1.5 : 1.3
  } else {
    const e = Math.floor(R1[i] * EDGES.length), [a, b] = EDGES[e]
    const touch = a === DENIED || b === DENIED
    const u = (R2[i] + lt * (0.18 + R3[i] * 0.12)) % 1
    const pa = netNode(a, lt), ax = pa.x, ay = pa.y, az = pa.z
    const pb = netNode(b, lt)
    tmpM.set(lerp(ax, pb.x, u), lerp(ay, pb.y, u), lerp(az, pb.z, u))
    o.x = tmpM.x + (R5[i] - 0.5) * 0.03; o.y = tmpM.y + (R6[i] - 0.5) * 0.03; o.z = tmpM.z
    const packet = R6[i] < 0.06
    if (touch) {
      const gap = u > 0.3 && u < 0.7 ? 1 - fixed : 0
      mixc(o, CORAL, CYAN, fixed, 1 + fixed * 0.8)
      o.a = (packet ? 1 : 0.5) * (1 - gap)
    } else {
      mixc(o, TEAL, CYAN, packet ? 1 : 0.2, packet ? 1.8 : 0.8); o.a = packet ? 1 : 0.42
    }
    o.s = packet ? 1.9 : 0.85
  }
}

// 5 — reporting: a data landscape with three trend lines being drawn
const LINE_C = [CYAN, TEAL_L, WHITE]
function fReport(i: number, lt: number, t: number, o: Out) {
  if (R4[i] < 0.58) {
    const gx = Math.floor(R1[i] * 52), gz = Math.floor(R2[i] * 22)
    const x = -3.9 + gx * 0.15, z = -1.6 + gz * 0.15
    const y = 0.42 * Math.sin(x * 0.9 + t * 0.7) * Math.cos(z * 1.2 + t * 0.25) + 0.18 * Math.sin(x * 2.3 - t * 0.9)
    o.x = x; o.y = y; o.z = z
    rotate(o, 4.8, -2.0, 0, 0.55, 0)
    col(o, y > 0.25 ? TEAL_L : TEAL, 0.8 + y * 0.8); o.a = 0.6; o.s = 0.95
  } else {
    const j = Math.floor(R3[i] * 3), u = R1[i]
    const reveal = easeInOut(seg(lt, 0.5 + j * 0.25, 2.9 + j * 0.25))
    const x = -3.8 + u * 7.6
    o.x = x + 4.8; o.y = 0.2 + j * 0.75 + 0.38 * Math.sin(u * 6.5 + j * 2.1) + 0.14 * Math.sin(u * 17 + j) + (R2[i] - 0.5) * 0.03
    o.z = 0.4 + (R5[i] - 0.5) * 0.04
    const head = Math.exp(-Math.pow((reveal - u) * 40, 2))
    col(o, LINE_C[j], 1.1 + head * 2); o.a = u < reveal ? 1 : 0; o.s = 1.15 + head * 1.5
    if (u >= reveal) { o.x = -3.8 + reveal * 7.6 + 4.8 }
  }
}

// 6 — finale: the endless revenue cycle (torus knot) with a heartbeat ring
function knot(u: number, out: THREE.Vector3) {
  const a = u * Math.PI * 2, cr = 3.1 + 1.25 * Math.cos(3 * a)
  return out.set(cr * Math.cos(2 * a), 1.25 * Math.sin(3 * a) * 1.15, cr * Math.sin(2 * a))
}
const kA = new THREE.Vector3(), kB = new THREE.Vector3(), kN = new THREE.Vector3()
function fFinale(i: number, lt: number, t: number, o: Out) {
  const sc = 0.66
  if (R4[i] < 0.74) {
    const u = R1[i]
    knot(u, kA); knot(u + 0.001, kB)
    const tan = kB.sub(kA).normalize()
    kN.set(R2[i] - 0.5, R3[i] - 0.5, R5[i] - 0.5).cross(tan).normalize()
    kA.addScaledVector(kN, 0.24 * Math.pow(R6[i], 0.9))
    o.x = kA.x * sc; o.y = kA.y * sc; o.z = kA.z * sc
    const sig = Math.exp(-Math.pow((((u * 2 - t * 0.12) % 1 + 1) % 1 - 0.5) * 30, 2))
    mixc(o, TEAL, TEAL_L, R5[i], 1); mixc(o, [o.r, o.g, o.b], CYAN, sig, 1 + sig * 1.5)
    o.a = 0.95; o.s = 1.15 + sig
  } else {
    const a = R1[i] * Math.PI * 2, rad = (4.9 + ecg(R1[i] * 3) * 0.95 + (R2[i] - 0.5) * 0.06) * sc
    o.x = Math.cos(a) * rad; o.y = Math.sin(a) * rad; o.z = (R3[i] - 0.5) * 0.06
    tmpV.set(o.x, o.y, o.z).applyEuler(tmpE.set(1.15, 0.1, 0.3)); o.x = tmpV.x; o.y = tmpV.y; o.z = tmpV.z
    mixc(o, TEAL_L, CYAN, 0.4, 1.1); o.a = 0.8; o.s = 1.0
  }
  rotate(o, 4.7, 0.2, -0.5, 0.35, 0.6 + lt * 0.22)
}

function formation(k: number, i: number, t: number, o: Out) {
  const lt = t - SCENES[k].a
  switch (k) {
    case 0: return fVisit(i, lt, o)
    case 1: return fAccess(i, lt, t, o)
    case 2: return fCoding(i, lt, t, o)
    case 3: return fClaims(i, lt, t, o)
    case 4: return fRecovery(i, lt, t, o)
    case 5: return fReport(i, lt, t, o)
    default: return fFinale(i, lt, t, o)
  }
}

/* ───────────────────────── three.js ───────────────────────── */
const canvas = document.getElementById('gl') as HTMLCanvasElement
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' })
renderer.setPixelRatio(1)
renderer.setSize(W, H, false)
renderer.setClearColor(new THREE.Color('#050f1e').convertSRGBToLinear()) // composer chain encodes the clear colour once more
const scene = new THREE.Scene()
const camera = new THREE.PerspectiveCamera(35, W / H, 0.1, 200)

const pointMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: { uFocus: { value: 17 }, uCoc: { value: 0.11 } },
  vertexShader: /* glsl */ `
    attribute vec3 aColor; attribute float aAlpha; attribute float aSize; uniform float uFocus; uniform float uCoc;
    varying vec3 vC; varying float vA;
    void main(){
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      float depth = -mv.z;
      float coc = abs(depth - uFocus) * uCoc;
      vC = aColor; vA = aAlpha / (1.0 + coc * coc * 1.6);
      gl_PointSize = clamp(aSize * 40.0 * (1.0 + coc) / depth, 0.0, 70.0);
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: /* glsl */ `
    varying vec3 vC; varying float vA;
    void main(){
      float d = length(gl_PointCoord - 0.5);
      float a = smoothstep(0.5, 0.0, d);
      a = a * a * (0.55 + 0.45 * smoothstep(0.22, 0.0, d));
      gl_FragColor = vec4(vC * a * vA, 1.0);
    }`,
})
const geo = new THREE.BufferGeometry()
const pos = new Float32Array(N * 3), colr = new Float32Array(N * 3), alpha = new Float32Array(N), size = new Float32Array(N)
geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
geo.setAttribute('aColor', new THREE.BufferAttribute(colr, 3))
geo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1))
geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1))
const points = new THREE.Points(geo, pointMat)
points.frustumCulled = false
scene.add(points)

// starfield
const STARS = 2200
const sGeo = new THREE.BufferGeometry()
{
  const r = mulberry32(7), p = new Float32Array(STARS * 3), c = new Float32Array(STARS * 3), a = new Float32Array(STARS), s = new Float32Array(STARS)
  for (let i = 0; i < STARS; i++) {
    p.set([(r() - 0.5) * 80, (r() - 0.5) * 46, -6 - r() * 40], i * 3)
    const k = r(); c.set(k < 0.8 ? [0.55, 0.75, 0.85] : [0.54, 0.95, 1.0], i * 3)
    a[i] = 0.15 + r() * 0.45; s[i] = 0.35 + r() * 0.5
  }
  sGeo.setAttribute('position', new THREE.BufferAttribute(p, 3))
  sGeo.setAttribute('aColor', new THREE.BufferAttribute(c, 3))
  sGeo.setAttribute('aAlpha', new THREE.BufferAttribute(a, 1))
  sGeo.setAttribute('aSize', new THREE.BufferAttribute(s, 1))
}
const starMat = pointMat.clone()
starMat.uniforms = { uFocus: { value: 20 }, uCoc: { value: 0.0 } }
const stars = new THREE.Points(sGeo, starMat)
stars.frustumCulled = false
scene.add(stars)

const composer = new EffectComposer(renderer)
composer.setPixelRatio(1)
composer.setSize(W, H)
composer.addPass(new RenderPass(scene, camera))
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), Number(new URLSearchParams(location.search).get("bloom") ?? 0.85), 0.55, 0.12))
composer.addPass(new OutputPass())

const A: Out = { x: 0, y: 0, z: 0, r: 0, g: 0, b: 0, a: 0, s: 0 }
const B: Out = { x: 0, y: 0, z: 0, r: 0, g: 0, b: 0, a: 0, s: 0 }

function sceneIndex(t: number) { let k = 0; for (let i = 0; i < SCENES.length; i++) if (t >= SCENES[i].a) k = i; return k }

function updateParticles(t: number) {
  const k = sceneIndex(t)
  // morph from the previous formation during the first ~1.4s of each chapter
  const m = k > 0 ? seg(t, SCENES[k].a - 0.3, SCENES[k].a + 1.3) : 1
  const morphing = m < 1
  for (let i = 0; i < N; i++) {
    formation(k, i, t, B)
    let x = B.x, y = B.y, z = B.z, r = B.r, g = B.g, b = B.b, a = B.a, s = B.s
    if (morphing) {
      formation(k - 1, i, t, A)
      const d = R5[i] * 0.4
      const e = easeInOut((m - d) / (1 - 0.4))
      const sw = Math.sin(Math.PI * e) * 1.1
      x = lerp(A.x, B.x, e) + (R1[i] - 0.5) * sw * 1.6
      y = lerp(A.y, B.y, e) + (R2[i] - 0.5) * sw * 1.6
      z = lerp(A.z, B.z, e) + (R3[i] - 0.5) * sw * 1.6
      r = lerp(A.r, B.r, e); g = lerp(A.g, B.g, e); b = lerp(A.b, B.b, e)
      // particles hidden in one formation travel invisibly
      a = lerp(A.a, B.a, e) * (A.a > 0.02 || B.a > 0.02 ? 1 : 0)
      s = lerp(A.s, B.s, e)
    }
    // living shimmer
    x += Math.sin(t * 1.1 + R1[i] * 40) * 0.012; y += Math.cos(t * 0.9 + R2[i] * 40) * 0.012
    pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z
    colr[i * 3] = r; colr[i * 3 + 1] = g; colr[i * 3 + 2] = b
    alpha[i] = a; size[i] = s
  }
  for (const n of ['position', 'aColor', 'aAlpha', 'aSize']) (geo.getAttribute(n) as THREE.BufferAttribute).needsUpdate = true
}

function updateCamera(t: number) {
  const k = sceneIndex(t), lt = t - SCENES[k].a, len = SCENES[k].b - SCENES[k].a
  const push = smooth(lt / len) * 0.9
  camera.position.set(Math.sin(t * 0.07) * 0.7, 0.25 + Math.sin(t * 0.11) * 0.3, 17.4 - push)
  camera.lookAt(0.2, 0, 0)
  pointMat.uniforms.uFocus.value = camera.position.z
  stars.rotation.z = t * 0.004
}

/* ───────────────────────── DOM ───────────────────────── */
const ui = document.getElementById('ui')!
const el = (tag: string, cls: string, html = '', parent: HTMLElement = ui) => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; parent.appendChild(e); return e }

const top = el('div', 'bar top')
el('div', 'lockup', '<img src="/favicon.svg" alt="">Lucid Health', top)
el('div', 'mono', 'Medical billing <b>·</b> Coding <b>·</b> AR recovery <b>·</b> RCM', top)

const bottom = el('div', 'bar bottom')
const chapterWrap = el('div', 'chapters', '', bottom)
const CH = ['Access', 'Coding', 'Claims', 'Payments', 'AR & Denials', 'Reporting']
const CH_SCENE = [1, 2, 3, 4, 4, 5]
const chapterEls = CH.map((c, i) => el('div', 'chapter mono', `<i><s></s></i>0${i + 1} ${c}`, chapterWrap))
el('div', 'mono', 'Illustrative', bottom)

interface Block { root: HTMLElement; words: HTMLElement[]; parts: HTMLElement[]; scene: number }
function block(scene: number, eyebrow: string, lines: string[], body: string): Block {
  const root = el('section', 'sc')
  el('div', 'eyebrow', eyebrow, root)
  const h = el('h2', 'h', '', root)
  const words: HTMLElement[] = []
  lines.forEach((line) => {
    const ln = el('span', 'ln', '', h)
    // split on spaces but keep <em> groups intact
    const tokens = line.match(/<em>.*?<\/em>|\S+/g) || []
    tokens.forEach((tok, i) => {
      const w = el('span', 'w', tok + (i < tokens.length - 1 ? ' ' : ''), ln)
      words.push(w)
    })
  })
  const p = el('p', 'p', body, root)
  return { root, words, parts: [root.firstElementChild as HTMLElement, p], scene }
}

const blocks: Block[] = [
  block(0, 'Lucid Health', ['Every patient visit', 'starts a <em>journey.</em>'], 'Behind each appointment: coverage checks, coding, claims, payments, denials and follow-up.'),
  block(1, '01 — Access', ['Coverage checked', '<em>before the visit.</em>'], 'Eligibility and benefits verified. Prior authorizations submitted, tracked and followed up.'),
  block(2, '02 — Coding', ['Coded accurately,', 'to <em>payer requirements.</em>'], 'Accurate CPT, ICD-10 and HCPCS coding for every visit.'),
  block(3, '03 — Claims', ['Prepared, submitted', '<em>and tracked.</em>'], 'Coverage, coding and claim details checked before submission, then tracked through payer processing.'),
  block(4, '04 — Payments · 05 — AR & Denials', ['Every open balance,', '<em>followed up.</em>'], 'Payments posted and reconciled. Denials worked back to the root cause, corrected and appealed.'),
  block(5, '06 — Reporting', ['See where revenue', '<em>is getting stuck.</em>'], 'KPI reports on collections, AR and denials, and what we learn feeds back into the front end.'),
  block(6, 'Lucid Health', ['Get paid for the care', '<em>you deliver.</em>'], 'Medical billing, coding and revenue cycle management for independent practices, clinics and specialty groups across the U.S.'),
]
const cta = el('div', 'cta', 'Request a billing audit &nbsp;→', blocks[6].root)
blocks[6].parts.push(cta)
;(blocks[6].root.querySelector('.h') as HTMLElement).style.fontSize = '96px'
blocks[6].root.style.width = '1000px'

// opening photo
const photo = el('div', 'photo', '<img src="/img/physician-review-1600.webp" alt=""><div class="tag"><span class="chip-tag">The visit</span><span class="chip-tag">Documented</span></div>')

// cards
type Status = [number, string, string?]
interface RowDef { t: number; label: string; status?: Status[]; html?: string }
interface CardEl { root: HTMLElement; rows: { el: HTMLElement; pill?: HTMLElement; def: RowDef }[]; scene: number }
function card(scene: number, title: string, rows: RowDef[], top = 676): CardEl {
  const root = el('div', 'card')
  root.style.top = top + 'px'
  el('div', 'card-h mono', `<span>${title}</span><span class="live">Live</span>`, root)
  return {
    root, scene,
    rows: rows.map((def) => {
      const r = el('div', 'row', `<span>${def.label}</span>${def.html ?? ''}`, root)
      const pill = def.status ? el('span', 'pill', '', r) : undefined
      return { el: r, pill, def }
    }),
  }
}
const cards: CardEl[] = [
  card(1, 'Stage 01 · Access', [
    { t: 0.7, label: 'Eligibility & benefits', status: [[0.7, 'Checking'], [1.9, 'Verified', 'ok']] },
    { t: 1.0, label: 'Copays & deductibles', status: [[1.0, 'Checking'], [2.2, 'Confirmed', 'ok']] },
    { t: 1.3, label: 'Prior authorization', status: [[1.3, 'Submitted'], [2.4, 'Tracked'], [3.1, 'Followed up', 'ok']] },
  ]),
  card(2, 'Stage 02 · Coding', [
    { t: 1.3, label: 'Procedures', status: [[1.3, 'CPT', 'ok']] },
    { t: 1.75, label: 'Diagnoses', status: [[1.75, 'ICD-10', 'ok']] },
    { t: 2.2, label: 'Supplies & services', status: [[2.2, 'HCPCS', 'ok']] },
  ]),
  card(3, 'Stage 03 · Claims', [
    { t: 0.5, label: 'Claim details checked', status: [[0.5, 'Checking'], [1.3, 'Done', 'ok']] },
    { t: 1.3, label: 'Submitted to payer', status: [[1.3, 'Sending'], [1.9, 'Sent', 'ok']] },
    { t: 1.9, label: 'Payer processing', html: '<span class="track"><s></s></span>' },
  ]),
  card(4, 'Stages 04–05 · Payments, AR & denials', [
    { t: 0.5, label: 'Payment posted (ERA / EOB)', status: [[0.5, 'Posting'], [1.2, 'Reconciled', 'ok']] },
    { t: 1.1, label: 'Denied claim', status: [[1.1, 'Root cause', 'warn'], [FIX, 'Corrected & appealed', 'ok']] },
    { t: 1.7, label: 'Open & aged AR', status: [[1.7, 'Following up'], [3.2, 'On schedule', 'ok']] },
  ]),
  card(5, 'Stage 06 · Reporting', [
    { t: 0.6, label: '<span class="swatch" style="background:#8af3ff"></span>Collections', status: [[0.6, 'KPI']] },
    { t: 0.85, label: '<span class="swatch" style="background:#3fd6cf"></span>Accounts receivable', status: [[0.85, 'KPI']] },
    { t: 1.1, label: '<span class="swatch" style="background:#eef4f8"></span>Denials', status: [[1.1, 'KPI']] },
  ]),
]

// 3D-anchored labels
const chipLabels = ['CPT', 'ICD-10', 'HCPCS'].map((c) => el('div', 'label3d code', c))
const payerLabels = ['Commercial plans', 'Medicare · Medicaid', 'Auto · Workers’ comp'].map((c) => el('div', 'label3d', c))
const denialLabel = el('div', 'label3d bad', 'Denied')
const fade = el('div', '', '')
fade.id = 'fade'

const proj = new THREE.Vector3()
function place(e: HTMLElement, x: number, y: number, z: number, o: number, dy = 0) {
  proj.set(x, y, z).project(camera)
  const sx = (proj.x * 0.5 + 0.5) * W, sy = (-proj.y * 0.5 + 0.5) * H + dy
  e.style.transform = `translate(-50%, -50%) translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px)`
  e.style.opacity = o.toFixed(3)
}

function show(e: HTMLElement, t: number, a: number, b: number, dy = 26, blur = true) {
  const i = easeOut(seg(t, a, a + 0.7)), o = smooth(seg(t, b - 0.55, b - 0.05))
  const v = i * (1 - o)
  e.style.opacity = v.toFixed(3)
  e.style.transform = `translateY(${((1 - i) * dy - o * 18).toFixed(1)}px)`
  if (blur) e.style.filter = v < 0.999 ? `blur(${((1 - v) * 8).toFixed(1)}px)` : 'none'
  return v
}

function updateDom(t: number) {
  const k = sceneIndex(t)
  blocks.forEach((bk) => {
    const S = SCENES[bk.scene]
    const visible = t >= S.a - 0.1 && t <= S.b
    bk.root.style.display = visible ? 'block' : 'none'
    if (!visible) return
    const start = S.a + (bk.scene === 0 ? 0.5 : 0.45)
    const end = bk.scene === 6 ? 99 : S.b
    const out = smooth(seg(t, end - 0.6, end - 0.1))
    bk.root.style.opacity = (1 - out).toFixed(3)
    bk.root.style.filter = out > 0.001 ? `blur(${(out * 10).toFixed(1)}px)` : 'none'
    bk.root.style.transform = `translateY(${(-out * 24).toFixed(1)}px)`
    bk.words.forEach((w, i) => {
      const p = easeOut(seg(t, start + 0.18 + i * 0.07, start + 0.18 + i * 0.07 + 0.8))
      w.style.transform = `translateY(${((1 - p) * 110).toFixed(1)}%)`
    })
    show(bk.parts[0], t, start, 99, 14)
    show(bk.parts[1], t, start + 0.55, 99, 18)
    if (bk.parts[2]) show(bk.parts[2], t, start + 1.0, 99, 18)
  })

  // photo (visit)
  const pv = show(photo, t, 0.35, SCENES[0].b + 0.15, 40)
  photo.style.transform += ` scale(${(1.03 - 0.03 * easeOut(seg(t, 0.35, 4))).toFixed(4)})`
  photo.style.display = pv > 0.001 ? 'block' : 'none'

  cards.forEach((c) => {
    const S = SCENES[c.scene], lt = t - S.a
    const v = show(c.root, t, S.a + 0.55, S.b, 30)
    c.root.style.display = v > 0.001 ? 'block' : 'none'
    if (v <= 0.001) return
    c.rows.forEach(({ el: r, pill, def }) => {
      const p = easeOut(seg(lt, def.t, def.t + 0.5))
      r.style.opacity = p.toFixed(3)
      r.style.transform = `translateX(${((1 - p) * 14).toFixed(1)}px)`
      if (pill && def.status) {
        let cur = def.status[0]
        for (const s of def.status) if (lt >= s[0]) cur = s
        if (pill.textContent !== cur[1]) pill.textContent = cur[1]
        pill.className = 'pill' + (cur[2] ? ' ' + cur[2] : '')
      }
      const track = r.querySelector('.track s') as HTMLElement | null
      if (track) track.style.transform = `scaleX(${(0.08 + 0.92 * easeInOut(seg(lt, def.t, def.t + 2.1))).toFixed(3)})`
    })
  })

  // anchored labels
  const lt2 = t - SCENES[2].a
  chipLabels.forEach((e, j) => {
    const c = chipWorld(j, lt2, t)
    const o = k === 2 ? smooth(seg(lt2, CHIP_T[j] + 0.2, CHIP_T[j] + 0.6)) * (1 - smooth(seg(t, SCENES[2].b - 0.6, SCENES[2].b - 0.1))) : 0
    place(e, c.x, c.y, c.z, o, -26)
  })
  const lt3 = t - SCENES[3].a
  payerLabels.forEach((e, j) => {
    const P = PAYERS[j]
    const o = k === 3 ? smooth(seg(lt3, 0.9 + j * 0.2, 1.4 + j * 0.2)) * (1 - smooth(seg(t, SCENES[3].b - 0.6, SCENES[3].b - 0.1))) : 0
    place(e, P.x - 0.1, P.y - 0.95, P.z, o)
  })
  const lt4 = t - SCENES[4].a
  {
    const c = netNode(DENIED, lt4)
    const o = k === 4 ? smooth(seg(lt4, 1.0, 1.5)) * (1 - smooth(seg(t, SCENES[4].b - 0.6, SCENES[4].b - 0.1))) : 0
    const fixed = lt4 >= FIX
    const txt = fixed ? 'Appealed' : 'Denied'
    if (denialLabel.textContent !== txt) denialLabel.textContent = txt
    denialLabel.className = 'label3d' + (fixed ? '' : ' bad')
    place(denialLabel, c.x, c.y + 0.75, c.z, o)
  }

  // chapter progress
  chapterEls.forEach((c, i) => {
    const S = SCENES[CH_SCENE[i]]
    const p = seg(t, S.a, S.b)
    const active = k === CH_SCENE[i]
    ;(c.querySelector('s') as HTMLElement).style.transform = `scaleX(${p.toFixed(3)})`
    c.style.color = active ? '#bff8fb' : t > S.b ? 'rgba(238,244,248,0.55)' : 'rgba(238,244,248,0.32)'
  })
  bottom.style.opacity = (smooth(seg(t, 4.0, 4.8)) * (1 - smooth(seg(t, 25.2, 25.9)))).toFixed(3)
  top.style.opacity = smooth(seg(t, 0.2, 1.0)).toFixed(3)

  // fade in / out so the film loops cleanly
  fade.style.opacity = Math.max(1 - smooth(seg(t, 0, 0.5)), smooth(seg(t, DURATION - 0.6, DURATION))).toFixed(3)
}

const HIDE = new URLSearchParams(location.search).get('hide') || ''
function renderFrame(t: number) {
  points.visible = !HIDE.includes('points'); stars.visible = !HIDE.includes('stars')
  updateParticles(t)
  updateCamera(t)
  updateDom(t)
  composer.render()
}

declare global { interface Window { renderFrame: (t: number) => void; filmReady: Promise<void>; FILM_DURATION: number } }
window.renderFrame = renderFrame
window.FILM_DURATION = DURATION
window.filmReady = (async () => {
  await document.fonts.ready
  await Promise.all([...document.images].map((im) => (im.complete ? Promise.resolve() : new Promise((r) => { im.onload = im.onerror = () => r(null) }))))
})()

// real-time preview when opened directly (not when captured)
if (!new URLSearchParams(location.search).has('capture')) {
  const t0 = performance.now()
  const loop = () => { renderFrame(((performance.now() - t0) / 1000) % DURATION); requestAnimationFrame(loop) }
  window.filmReady.then(loop)
} else {
  window.filmReady.then(() => renderFrame(0))
}
