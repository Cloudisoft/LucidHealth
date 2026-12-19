import { useFrame, useThree } from '@react-three/fiber'
import { useMemo } from 'react'
import * as THREE from 'three'
import { frame, ui } from '../lib/store'
import { WORLDS } from './layout'
import { stagePosition } from './worlds/CycleWorld'
import { specialtyPosition } from './worlds/SpecialtiesWorld'

const smooth = (t: number) => t * t * (3 - 2 * t)

/**
 * Flies the camera between world poses following the (smoothed) scroll
 * coordinate, with inertia, a gentle arc between worlds, pointer parallax and
 * interaction-driven focus inside the revenue-cycle and specialty worlds.
 */
export function CameraRig({ reduced }: { reduced: boolean }) {
  const { camera, size } = useThree()
  const tmp = useMemo(
    () => ({ pos: new THREE.Vector3(), look: new THREE.Vector3(), lookNow: new THREE.Vector3(0, 0, 0), a: new THREE.Vector3(), b: new THREE.Vector3(), la: new THREE.Vector3(), lb: new THREE.Vector3(), focus: new THREE.Vector3() }),
    [],
  )

  const pose = (i: number, outPos: THREE.Vector3, outLook: THREE.Vector3) => {
    const w = WORLDS[Math.max(0, Math.min(WORLDS.length - 1, i))]
    const aspect = size.width / size.height
    const portrait = aspect < 0.9
    const wide = size.width >= 1024
    const dolly = portrait ? w.mobileDolly : aspect < 1.3 ? 1.18 : 1
    outLook.copy(w.center)
    outPos.copy(w.center).addScaledVector(w.cam, dolly)
    if (wide) {
      const s = w.shiftX * 1.3 * Math.min(1.2, aspect / 1.6)
      outLook.x += s
      outPos.x += s
    } else if (portrait) {
      outLook.y += w.mobileShiftY
      outPos.y += w.mobileShiftY
    }
  }

  useFrame((state, dt) => {
    const d = Math.min(dt, 1 / 20)
    const ws = (frame.worldSmooth = reduced || frame.snap ? frame.world : THREE.MathUtils.damp(frame.worldSmooth, frame.world, 3.2, d))
    frame.pointerSmooth.x = THREE.MathUtils.damp(frame.pointerSmooth.x, frame.pointer.x, 2.5, d)
    frame.pointerSmooth.y = THREE.MathUtils.damp(frame.pointerSmooth.y, frame.pointer.y, 2.5, d)

    const i = Math.floor(ws)
    const f = smooth(THREE.MathUtils.clamp(ws - i, 0, 1))
    pose(i, tmp.a, tmp.la)
    pose(i + 1, tmp.b, tmp.lb)
    tmp.pos.lerpVectors(tmp.a, tmp.b, f)
    tmp.look.lerpVectors(tmp.la, tmp.lb, f)
    // cinematic arc between worlds
    const arc = Math.sin(Math.PI * f)
    tmp.pos.y += arc * 2.2
    tmp.pos.x += arc * (i % 2 === 0 ? 1.6 : -1.6)

    // interaction focus
    const s = ui.get()
    const cycleW = 1 - Math.min(1, Math.abs(ws - 4))
    if (cycleW > 0) {
      stagePosition(s.activeStage, tmp.focus).add(WORLDS[4].center)
      tmp.look.lerp(tmp.focus, 0.16 * cycleW)
    }
    const specW = s.mode.kind === 'specialty' ? 1 : 1 - Math.min(1, Math.abs(ws - 6))
    if (specW > 0) {
      specialtyPosition(s.activeSpecialty, tmp.focus).add(WORLDS[6].center)
      const k = s.mode.kind === 'specialty' ? 0.75 : size.width < 1024 ? 0.85 : 0.18
      // follow the focus sideways only, so each layout's vertical framing is kept
      tmp.look.x += (tmp.focus.x - tmp.look.x) * k * specW
      tmp.pos.x += (tmp.focus.x - tmp.pos.x) * (size.width < 1024 ? k * specW : 0)
      if (s.mode.kind === 'specialty') {
        tmp.a.copy(tmp.focus).add(tmp.b.set(size.width >= 1024 ? -4.5 : 0, 1, 9))
        tmp.pos.x += (tmp.a.x - tmp.pos.x) * 0.75
        tmp.pos.z += (tmp.a.z - tmp.pos.z) * 0.75
        if (size.width >= 1024) tmp.look.x -= 4.5 * 0.75
      }
      if (s.mode.kind === 'specialty' && size.width < 1024) {
        // phones: the specialty's form sits centered in the upper part of the screen
        tmp.look.set(tmp.focus.x, tmp.focus.y - 2.6, tmp.focus.z)
        tmp.pos.set(tmp.focus.x, tmp.focus.y - 0.4, tmp.focus.z + 13)
      }
    }

    // pointer parallax
    if (!reduced) {
      tmp.pos.x += frame.pointerSmooth.x * 0.9
      tmp.pos.y += frame.pointerSmooth.y * 0.55
      tmp.pos.y += Math.sin(state.clock.elapsedTime * 0.25) * 0.12
    }

    const lambda = reduced || frame.snap ? 1e4 : 5
    camera.position.x = THREE.MathUtils.damp(camera.position.x, tmp.pos.x, lambda, d)
    camera.position.y = THREE.MathUtils.damp(camera.position.y, tmp.pos.y, lambda, d)
    camera.position.z = THREE.MathUtils.damp(camera.position.z, tmp.pos.z, lambda, d)
    tmp.lookNow.x = THREE.MathUtils.damp(tmp.lookNow.x, tmp.look.x, lambda, d)
    tmp.lookNow.y = THREE.MathUtils.damp(tmp.lookNow.y, tmp.look.y, lambda, d)
    tmp.lookNow.z = THREE.MathUtils.damp(tmp.lookNow.z, tmp.look.z, lambda, d)
    camera.lookAt(tmp.lookNow)
    frame.snap = false
  })
  return null
}
