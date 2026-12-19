import * as THREE from 'three'
import { anchors } from '../lib/store'

const v = new THREE.Vector3()

/**
 * Project a world-space point to the screen and move the matching DOM label
 * (registered in `anchors`) there. Labels are real HTML, so they stay crisp,
 * readable and accessible; the scene only positions them.
 */
export function projectAnchor(id: string, world: THREE.Vector3, camera: THREE.Camera, w: number, h: number, opacity: number) {
  const el = anchors.get(id)
  if (!el) return
  v.copy(world).project(camera)
  const behind = v.z > 1
  const x = (v.x * 0.5 + 0.5) * w
  const y = (-v.y * 0.5 + 0.5) * h
  // keep labels clear of the reading column: left side on wide screens, lower half on phones
  const zone = w >= 1024 ? THREE.MathUtils.smoothstep(x, w * 0.47, w * 0.53) : 1 - THREE.MathUtils.smoothstep(y, h * 0.36, h * 0.44)
  const o = behind ? 0 : opacity * zone
  el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`
  el.style.opacity = o.toFixed(3)
  el.style.visibility = o < 0.02 ? 'hidden' : 'visible'
}

/** Labels appear only once the camera has really arrived in their world. */
export const gate = (presence: number) => THREE.MathUtils.smoothstep(presence, 0.62, 0.95)

export function hideAnchor(id: string) {
  const el = anchors.get(id)
  if (el) {
    el.style.opacity = '0'
    el.style.visibility = 'hidden'
  }
}

