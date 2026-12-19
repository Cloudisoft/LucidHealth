import { Canvas, useThree } from '@react-three/fiber'
import { PerformanceMonitor, AdaptiveDpr } from '@react-three/drei'
import { EffectComposer, Bloom, Vignette, Noise } from '@react-three/postprocessing'
import { useEffect, useMemo, useState } from 'react'
import * as THREE from 'three'
import { detectQuality } from '../lib/quality'
import { frame, ui } from '../lib/store'
import { CameraRig } from './CameraRig'
import { Dust, Sky } from './Atmosphere'
import { World } from './World'
import { HoloClock } from './Holo'
import { W, WORLDS } from './layout'
import { FOG_FAR, FOG_NEAR } from './palette'
import { HeroCore } from './worlds/HeroCore'
import { VisitWorld } from './worlds/VisitWorld'
import { RevenueNetwork } from './worlds/RevenueNetwork'
import { CycleWorld } from './worlds/CycleWorld'
import { ServicesWorld } from './worlds/ServicesWorld'
import { SpecialtiesWorld } from './worlds/SpecialtiesWorld'
import { InjuryWorld } from './worlds/InjuryWorld'
import { TrustWorld } from './worlds/TrustWorld'
import { FinaleWorld } from './worlds/FinaleWorld'

function Effects({ enabled }: { enabled: boolean }) {
  useEffect(() => { frame.postfx = enabled; frame.invalidate?.() }, [enabled])
  if (!enabled) return null
  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      <Bloom mipmapBlur intensity={1.1} luminanceThreshold={0.5} luminanceSmoothing={0.25} radius={0.7} />
      <Noise opacity={0.035} premultiply />
      <Vignette eskil={false} offset={0.22} darkness={0.78} />
    </EffectComposer>
  )
}

function Invalidator() {
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => {
    frame.invalidate = () => { let n = 0; const tick = () => { invalidate(); if (++n < 6) requestAnimationFrame(tick) }; tick() }
    frame.invalidate()
    return () => { frame.invalidate = null }
  }, [invalidate])
  return null
}

/** Frees GPU resources when the canvas unmounts (route changes, WebGL off). */
function Disposer() {
  const { gl, scene } = useThree()
  useEffect(
    () => () => {
      scene.traverse((o) => {
        const m = o as THREE.Mesh
        m.geometry?.dispose?.()
        const mat = m.material as THREE.Material | THREE.Material[] | undefined
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose())
        else mat?.dispose?.()
      })
      gl.dispose()
    },
    [gl, scene],
  )
  return null
}

/**
 * With "reduce motion" on, the camera snaps between sections instead of flying
 * (CameraRig gets `reduced`), but the scenes keep their gentle idle animation so
 * the page never looks frozen — on phones especially, where that setting is
 * often switched on by battery saver.
 */
export default function Experience({ reduced }: { reduced: boolean }) {
  const idle = false
  const q = useMemo(detectQuality, [])
  const [postfx, setPostfx] = useState(q.postfx)
  const [dpr, setDpr] = useState(q.dpr[1])
  const start = WORLDS[0]

  return (
    <Canvas
      className="!fixed inset-0"
      dpr={dpr}
      gl={{ antialias: q.tier !== 'high', alpha: false, powerPreference: 'high-performance', stencil: false, depth: true }}
      camera={{ fov: 42, near: 0.1, far: 900, position: [start.center.x + start.cam.x, start.cam.y, start.center.z + start.cam.z] }}
      frameloop="always"
      onCreated={({ gl, scene }) => {
        gl.setClearColor('#071426')
        gl.toneMapping = THREE.ACESFilmicToneMapping
        gl.toneMappingExposure = 1.05
        scene.fog = new THREE.Fog('#071426', FOG_NEAR, FOG_FAR + 40)
        ui.set({ webgl: 'ok' })
        gl.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); ui.set({ webgl: 'failed' }) })
      }}
      aria-hidden="true"
      tabIndex={-1}
    >
      <PerformanceMonitor
        flipflops={3}
        onDecline={() => { setDpr((d) => Math.max(q.dpr[0], d - 0.25)); setPostfx(false) }}
        onIncline={() => { setDpr((d) => Math.min(q.dpr[1], d + 0.25)) }}
      />
      <AdaptiveDpr pixelated={false} />
      <Sky />
      <Dust count={q.dust} />
      <CameraRig reduced={reduced} />
      <HoloClock />

      <World index={W.hero} reach={1.2}><HeroCore count={q.particles} reduced={idle} /></World>
      <World index={W.visit}><VisitWorld /></World>
      <World index={W.challenge} span={[W.challenge, W.clarity]}><RevenueNetwork nodes={q.nodes} reduced={idle} /></World>
      <World index={W.cycle}><CycleWorld reduced={idle} /></World>
      <World index={W.services}><ServicesWorld reduced={idle} /></World>
      <World index={W.specialties}><SpecialtiesWorld /></World>
      <World index={W.injury}><InjuryWorld reduced={idle} /></World>
      <World index={W.trust}><TrustWorld reduced={idle} /></World>
      <World index={W.about} span={[W.about, W.contact]} reach={1.6}><FinaleWorld reduced={idle} /></World>

      <Effects enabled={postfx} />
      <Disposer />
      <Invalidator />
    </Canvas>
  )
}
