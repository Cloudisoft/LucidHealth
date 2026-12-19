import * as THREE from 'three'

/**
 * Where each world lives in space and how the camera frames it.
 * The camera flies continuously between these poses as the visitor scrolls,
 * so every section is one place in a single connected universe.
 *
 * `cam` is the camera offset from the world's center; `shift` moves the framing
 * on wide screens so 3D sits beside the text column (negative = object right).
 */
export interface WorldDef {
  key: string
  center: THREE.Vector3
  cam: THREE.Vector3
  shiftX: number
  /** mobile framing: push object toward top of the screen */
  mobileShiftY: number
  mobileDolly: number
}

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)

export const WORLDS: WorldDef[] = [
  { key: 'hero', center: v(0, 0, 0), cam: v(0, 0.4, 15), shiftX: -3.4, mobileShiftY: -3.1, mobileDolly: 1.55 },
  { key: 'visit', center: v(0, -1, -48), cam: v(2.5, 2.2, 13), shiftX: -4.2, mobileShiftY: -2.8, mobileDolly: 1.5 },
  { key: 'challenge', center: v(0, 0, -100), cam: v(-5, 3, 16), shiftX: -5.4, mobileShiftY: -3.5, mobileDolly: 1.5 },
  { key: 'clarity', center: v(0, 0, -100), cam: v(9, -1.5, 13), shiftX: -5.4, mobileShiftY: -3.5, mobileDolly: 1.5 },
  { key: 'cycle', center: v(0, 0, -152), cam: v(0, 5.4, 11.2), shiftX: -4.8, mobileShiftY: -3.2, mobileDolly: 1.55 },
  { key: 'services', center: v(0, 0, -204), cam: v(0, 1.4, 14), shiftX: -4.6, mobileShiftY: -3.0, mobileDolly: 1.5 },
  { key: 'specialties', center: v(0, 0, -256), cam: v(0, 1.6, 15), shiftX: -5.4, mobileShiftY: -3.0, mobileDolly: 1.25 },
  { key: 'injury', center: v(0, 0, -308), cam: v(-2.8, 2.2, 14.5), shiftX: -3.9, mobileShiftY: -5.0, mobileDolly: 2.15 },
  { key: 'trust', center: v(0, 0, -360), cam: v(0, 0.8, 14), shiftX: -4.0, mobileShiftY: -2.8, mobileDolly: 1.5 },
  { key: 'about', center: v(0, 0, -412), cam: v(-6, 2.5, 22), shiftX: -4.5, mobileShiftY: -3, mobileDolly: 1.3 },
  { key: 'contact', center: v(0, 0, -412), cam: v(0, 1.2, 15), shiftX: 4.8, mobileShiftY: -3.4, mobileDolly: 1.5 },
]

/** Index of the world each 3D group renders in (about + contact share one place). */
export const W = {
  hero: 0, visit: 1, challenge: 2, clarity: 3, cycle: 4, services: 5, specialties: 6, injury: 7, trust: 8, about: 9, contact: 10,
}
