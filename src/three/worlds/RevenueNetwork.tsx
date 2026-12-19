import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { frame } from '../../lib/store'
import { useWorld } from '../World'
import { createGlass, createInstancedGlow, createLineMat } from '../materials/glass'
import { projectAnchor, hideAnchor, gate } from '../Anchors'
import { WORLDS } from '../layout'
import { C } from '../palette'
import { ISSUE_LABELS } from '../../content/labels'


interface Net {
  n: number
  ring: Int8Array
  orderBase: Float32Array // ring-local angle, radius, tilt
  chaos: Float32Array // random position + phase
  edges: [number, number][]
  broken: boolean[]
  adj: number[][]
}

function build(n: number): Net {
  const ring = new Int8Array(n)
  const orderBase = new Float32Array(n * 3)
  const chaos = new Float32Array(n * 4)
  const counts = [1, 8, 18, n - 27]
  const radii = [0, 3.2, 5.8, 8.6]
  let k = 0
  for (let r = 0; r < counts.length; r++) {
    for (let j = 0; j < counts[r]; j++, k++) {
      ring[k] = r
      orderBase.set([(j / counts[r]) * Math.PI * 2 + r * 0.4, radii[r], r], k * 3)
    }
  }
  for (let i = 0; i < n; i++) {
    const u = Math.random(), v = Math.random(), w = Math.pow(Math.random(), 0.5)
    const th = u * Math.PI * 2, ph = Math.acos(2 * v - 1)
    chaos.set([Math.sin(ph) * Math.cos(th) * 10 * w, Math.cos(ph) * 6 * w, Math.sin(ph) * Math.sin(th) * 8 * w, Math.random() * 100], i * 4)
  }
  const edges: [number, number][] = []
  const start = [0, 1, 9, 27]
  for (let r = 1; r < 4; r++) {
    for (let j = 0; j < counts[r]; j++) edges.push([start[r] + j, start[r] + ((j + 1) % counts[r])])
  }
  for (let j = 0; j < counts[1]; j++) edges.push([0, 1 + j])
  for (let r = 2; r < 4; r++) {
    for (let j = 0; j < counts[r]; j += r === 2 ? 2 : 3) {
      const inner = start[r - 1] + Math.round((j / counts[r]) * counts[r - 1]) % counts[r - 1]
      edges.push([inner, start[r] + j])
    }
  }
  const broken = edges.map((_, i) => i % 3 === 1 || Math.random() < 0.12)
  const adj: number[][] = Array.from({ length: n }, () => [])
  edges.forEach(([a, b], i) => { adj[a].push(i); adj[b].push(i) })
  return { n, ring, orderBase, chaos, edges, broken, adj }
}

const PACKETS = 140

export function RevenueNetwork({ nodes, reduced }: { nodes: number; reduced: boolean }) {
  const { presence } = useWorld()
  const { camera, size } = useThree()
  const net = useMemo(() => build(Math.max(40, nodes)), [nodes])
  const nodeMesh = useRef<THREE.InstancedMesh>(null)
  const packetMesh = useRef<THREE.InstancedMesh>(null)
  const shock = useRef<THREE.Mesh>(null)
  const root = useRef<THREE.Group>(null)

  const nodeMat = useMemo(() => createInstancedGlow(1.25), [])
  const packetMat = useMemo(() => createInstancedGlow(2.2), [])
  const shellMat = useMemo(() => createGlass({ color: '#3FD6CF', rim: 0.9, body: 0.0, power: 3, additive: true }), [])
  const lineMat = useMemo(() => createLineMat(true), [])

  const lines = useMemo(() => {
    const e = net.edges.length
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(e * 4 * 3), 3).setUsage(THREE.DynamicDrawUsage))
    geo.setAttribute('aColor', new THREE.BufferAttribute(new Float32Array(e * 4 * 4), 4).setUsage(THREE.DynamicDrawUsage))
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 20)
    return geo
  }, [net])

  const packets = useMemo(
    () => Array.from({ length: PACKETS }, () => ({ edge: Math.floor(Math.random() * net.edges.length), s: Math.random(), dir: Math.random() < 0.5 ? 1 : -1, speed: 0.18 + Math.random() * 0.3 })),
    [net],
  )

  useEffect(() => () => { lines.dispose(); lineMat.dispose(); nodeMat.dispose(); packetMat.dispose(); shellMat.dispose() }, [lines, lineMat, nodeMat, packetMat, shellMat])

  const scratch = useMemo(() => ({ pos: new Float32Array(net.n * 3), m: new THREE.Matrix4(), q: new THREE.Quaternion(), s: new THREE.Vector3(), p: new THREE.Vector3(), a: new THREE.Vector3(), b: new THREE.Vector3(), col: new THREE.Color(), e: new THREE.Euler() }), [net])

  useFrame((state, dt) => {
    const pr = presence()
    if (pr <= 0) { ISSUE_LABELS.forEach((_, i) => hideAnchor(`issue-${i}`)); return }
    const t = reduced ? 0 : state.clock.elapsedTime
    const d = Math.min(dt, 1 / 30)
    // order: 0 in "the challenge", 1 in "clarity"
    const w = frame.worldSmooth
    const order = THREE.MathUtils.smoothstep(w, 2.25, 2.95)
    const chaos = 1 - order
    nodeMat.uniforms.uFade.value = pr
    packetMat.uniforms.uFade.value = pr
    lineMat.uniforms.uFade.value = pr
    shellMat.uniforms.uFade.value = pr * (0.25 + order * 0.75)

    const { pos, m, q, s, p, a, b, col, e } = scratch
    const ringSpeeds = [0, 0.12, -0.07, 0.045]
    const tilts = [0, 0.45, -0.25, 0.12]
    for (let i = 0; i < net.n; i++) {
      const r = net.ring[i]
      const ang = net.orderBase[i * 3] + t * ringSpeeds[r]
      const rad = net.orderBase[i * 3 + 1]
      // ordered: three precisely rotating orbits
      a.set(Math.cos(ang) * rad, 0, Math.sin(ang) * rad)
      e.set(tilts[r], r * 0.6, 0)
      a.applyEuler(e)
      // chaotic: drifting, jittering cloud
      const ph = net.chaos[i * 4 + 3]
      b.set(
        net.chaos[i * 4] + Math.sin(t * 0.4 + ph) * 0.8,
        net.chaos[i * 4 + 1] + Math.cos(t * 0.33 + ph) * 0.7,
        net.chaos[i * 4 + 2] + Math.sin(t * 0.27 + ph * 1.3) * 0.8,
      )
      p.lerpVectors(b, a, order)
      pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z
      const base = r === 0 ? 0.22 : r === 1 ? 0.11 : 0.08
      s.setScalar(base * (1 + 0.15 * Math.sin(t * 2 + ph)))
      q.setFromEuler(e.set(t * 0.3 + ph, t * 0.2, 0))
      m.compose(p, q, s)
      nodeMesh.current?.setMatrixAt(i, m)
      // problem nodes glow coral in chaos
      const problem = i % 7 === 3
      col.copy(C.steel).multiplyScalar(0.9).lerp(C.coral, problem ? chaos * (0.7 + 0.3 * Math.sin(t * 5 + ph)) : 0)
      col.lerp(r === 0 ? C.cyan : C.tealLight, order)
      nodeMesh.current?.setColorAt(i, col)
    }
    if (nodeMesh.current) {
      nodeMesh.current.instanceMatrix.needsUpdate = true
      if (nodeMesh.current.instanceColor) nodeMesh.current.instanceColor.needsUpdate = true
    }

    // edges: broken links leave a gap that closes as order returns
    const lp = lines.attributes.position.array as Float32Array
    const lc = lines.attributes.aColor.array as Float32Array
    net.edges.forEach(([ia, ib], k) => {
      const broken = net.broken[k]
      const gap = broken ? THREE.MathUtils.lerp(0.34, 0.5, order) : 0.5
      const flick = broken ? chaos * (0.45 + 0.55 * Math.abs(Math.sin(t * 7 + k))) : 0
      for (let c = 0; c < 3; c++) {
        const A = pos[ia * 3 + c], B = pos[ib * 3 + c]
        lp[k * 12 + c] = A
        lp[k * 12 + 3 + c] = A + (B - A) * gap
        lp[k * 12 + 6 + c] = B
        lp[k * 12 + 9 + c] = B + (A - B) * gap
      }
      col.copy(C.steel).multiplyScalar(0.6)
      if (broken) col.lerp(C.coral, Math.min(1, flick + 0.2 * chaos))
      col.lerp(C.teal, order)
      const alpha = (broken ? 0.35 + flick * 0.5 : 0.28) * (1 - order) + order * 0.55
      for (let v = 0; v < 4; v++) lc.set([col.r, col.g, col.b, v % 2 === 1 && broken ? alpha * (0.3 + 0.7 * order) : alpha], k * 16 + v * 4)
    })
    lines.attributes.position.needsUpdate = true
    lines.attributes.aColor.needsUpdate = true

    // packets: flow freely in order, stall at broken gaps in chaos
    packets.forEach((pk, i) => {
      const [ia, ib] = net.edges[pk.edge]
      const broken = net.broken[pk.edge]
      const speed = pk.speed * THREE.MathUtils.lerp(broken ? 0.25 : 0.55, 1.6, order)
      pk.s += speed * d * (reduced ? 0 : 1)
      const limit = broken ? THREE.MathUtils.lerp(0.32, 1, order) : 1
      if (pk.s >= limit) {
        if (broken && order < 0.5) {
          pk.s = limit - Math.random() * 0.04
        } else {
          const end = pk.dir > 0 ? ib : ia
          const nexts = net.adj[end]
          pk.edge = nexts[Math.floor(Math.random() * nexts.length)]
          pk.dir = net.edges[pk.edge][0] === end ? 1 : -1
          pk.s = 0
        }
      }
      const [na, nb] = net.edges[pk.edge]
      const from = pk.dir > 0 ? na : nb, to = pk.dir > 0 ? nb : na
      const u = Math.min(pk.s, 1)
      p.set(
        pos[from * 3] + (pos[to * 3] - pos[from * 3]) * u,
        pos[from * 3 + 1] + (pos[to * 3 + 1] - pos[from * 3 + 1]) * u,
        pos[from * 3 + 2] + (pos[to * 3 + 2] - pos[from * 3 + 2]) * u,
      )
      const stalled = broken && order < 0.5 && pk.s > 0.28
      s.setScalar(stalled ? 0.1 : 0.075)
      q.setFromEuler(e.set(t + i, t * 0.7, 0))
      m.compose(p, q, s)
      packetMesh.current?.setMatrixAt(i, m)
      col.copy(stalled ? C.coral : C.white).lerp(C.cyan, order)
      packetMesh.current?.setColorAt(i, col)
    })
    if (packetMesh.current) {
      packetMesh.current.instanceMatrix.needsUpdate = true
      if (packetMesh.current.instanceColor) packetMesh.current.instanceColor.needsUpdate = true
    }

    // transformation shockwave
    if (shock.current) {
      const k = THREE.MathUtils.smoothstep(w, 2.35, 3.0)
      shock.current.scale.setScalar(0.5 + k * 22)
      ;(shock.current.material as THREE.ShaderMaterial).uniforms.uFade.value = pr * Math.sin(Math.PI * k) * 0.9
    }
    if (root.current && !reduced) root.current.rotation.y = Math.sin(t * 0.05) * 0.15 + chaos * 0.1

    // issue labels anchored to problem nodes in the fragmented state
    const labelAlpha = gate(pr) * chaos * THREE.MathUtils.smoothstep(w, 1.5, 1.95)
    const center = WORLDS[2].center
    ISSUE_LABELS.forEach((_, i) => {
      const ni = 3 + i * 7 * 2
      if (ni >= net.n) return hideAnchor(`issue-${i}`)
      p.set(pos[ni * 3], pos[ni * 3 + 1], pos[ni * 3 + 2])
      if (root.current) p.applyEuler(root.current.rotation)
      p.add(center)
      projectAnchor(`issue-${i}`, p, camera, size.width, size.height, labelAlpha)
    })
  })

  const shockMat = useMemo(() => createGlass({ color: '#8AF3FF', rim: 1.6, body: 0, power: 1.2, additive: true }), [])

  return (
    <group ref={root}>
      <instancedMesh ref={nodeMesh} args={[undefined, undefined, net.n]} material={nodeMat} frustumCulled={false}>
        <icosahedronGeometry args={[1, 1]} />
        <instancedBufferAttribute attach="instanceColor" args={[new Float32Array(net.n * 3).fill(1), 3]} />
      </instancedMesh>
      <instancedMesh ref={packetMesh} args={[undefined, undefined, PACKETS]} material={packetMat} frustumCulled={false}>
        <boxGeometry args={[1, 0.6, 1.4]} />
        <instancedBufferAttribute attach="instanceColor" args={[new Float32Array(PACKETS * 3).fill(1), 3]} />
      </instancedMesh>
      <lineSegments geometry={lines} material={lineMat} frustumCulled={false} />
      <mesh material={shellMat} scale={1.6}>
        <icosahedronGeometry args={[1, 3]} />
      </mesh>
      <mesh ref={shock} material={shockMat} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1, 0.004, 6, 160]} />
      </mesh>
    </group>
  )
}
