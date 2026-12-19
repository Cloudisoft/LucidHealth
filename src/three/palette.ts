import * as THREE from 'three'

export const C = {
  midnight: new THREE.Color('#071426'),
  deep: new THREE.Color('#12294A'),
  teal: new THREE.Color('#12A3A0'),
  tealLight: new THREE.Color('#3FD6CF'),
  cyan: new THREE.Color('#8AF3FF'),
  white: new THREE.Color('#EEF4F8'),
  coral: new THREE.Color('#F26A4B'),
  steel: new THREE.Color('#5B7290'),
}

/** Distance fog shared by every custom shader: keep in sync with Experience <fog>. */
export const FOG_NEAR = 26
export const FOG_FAR = 78
