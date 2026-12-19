import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { frame } from '../lib/store'
import { noise } from './materials/glsl'
import { WORLDS } from './layout'

/**
 * Mood per world: x = coldness (fragmented, world 2), y = clarity/brightness.
 * The sky, fog and light beams read this so lighting shifts from cold darkness
 * into a clear teal-and-navy environment as the story resolves.
 */
const MOODS = [
  [0.1, 0.35], [0.15, 0.3], [1.0, 0.05], [0.0, 0.65], [0.0, 0.5], [0.0, 0.45], [0.0, 0.5], [0.25, 0.35], [0.0, 0.6], [0.0, 0.7], [0.0, 0.85],
]
export function moodAt(w: number, out: THREE.Vector2) {
  const i = Math.max(0, Math.min(MOODS.length - 2, Math.floor(w)))
  const f = THREE.MathUtils.clamp(w - i, 0, 1)
  return out.set(THREE.MathUtils.lerp(MOODS[i][0], MOODS[i + 1][0], f), THREE.MathUtils.lerp(MOODS[i][1], MOODS[i + 1][1], f))
}

export function Sky() {
  const mesh = useRef<THREE.Mesh>(null)
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: { uTime: { value: 0 }, uMood: { value: new THREE.Vector2() }, uLin: { value: 0 } },
        vertexShader: /* glsl */ `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: /* glsl */ `
          uniform float uTime; uniform vec2 uMood; uniform float uLin; varying vec3 vP;
          ${noise}
          void main(){
            vec3 p = normalize(vP);
            float h = p.y * 0.5 + 0.5;
            vec3 midnight = vec3(0.027,0.078,0.149);
            vec3 deep = vec3(0.07,0.16,0.29);
            vec3 cold = vec3(0.05,0.07,0.11);
            vec3 base = mix(midnight * 0.7, deep * 0.9, smoothstep(0.25, 0.95, h));
            float n = vnoise(p * 2.2 + vec3(0.0, uTime * 0.01, 0.0)) * 0.5 + vnoise(p * 5.0 - uTime * 0.015) * 0.25;
            vec3 neb = vec3(0.07, 0.64, 0.63) * smoothstep(0.05, 0.6, n) * (0.10 + uMood.y * 0.22);
            vec3 col = base + neb * smoothstep(0.1, 0.7, h);
            col = mix(col, cold + neb * 0.2, uMood.x * 0.7);
            col += vec3(0.07,0.64,0.63) * pow(1.0 - abs(p.y), 6.0) * (0.05 + uMood.y * 0.08);
            // the post-processing chain encodes to sRGB once more; convert so brand midnight stays midnight
            col = mix(col, pow(col, vec3(2.0)) * 1.25, uLin);
            gl_FragColor = vec4(col, 1.0);
          }`,
      }),
    [],
  )
  useFrame((state) => {
    mat.uniforms.uLin.value = frame.postfx ? 1 : 0
    mat.uniforms.uTime.value = state.clock.elapsedTime
    moodAt(frame.worldSmooth, mat.uniforms.uMood.value)
    mesh.current?.position.copy(state.camera.position)
    const fog = state.scene.fog as THREE.Fog | null
    if (fog) {
      const m = mat.uniforms.uMood.value as THREE.Vector2
      fog.color.setRGB(0.027 + m.y * 0.02, 0.078 + m.y * 0.05, 0.149 + m.y * 0.06).lerp(new THREE.Color(0.04, 0.05, 0.08), m.x * 0.6)
    }
  })
  return (
    <mesh ref={mesh} material={mat} frustumCulled={false} renderOrder={-10}>
      <sphereGeometry args={[400, 32, 16]} />
    </mesh>
  )
}

/** Ambient dust along the whole camera path: depth, parallax and a sense of travel. */
export function Dust({ count }: { count: number }) {
  const { geo, mat } = useMemo(() => {
    const zStart = 30
    const zEnd = WORLDS[WORLDS.length - 1].center.z - 40
    const pos = new Float32Array(count * 3)
    const seed = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      const r = 4 + Math.pow(Math.random(), 0.7) * 30
      const a = Math.random() * Math.PI * 2
      pos[i * 3] = Math.cos(a) * r
      pos[i * 3 + 1] = Math.sin(a) * r * 0.6
      pos[i * 3 + 2] = THREE.MathUtils.lerp(zStart, zEnd, Math.random())
      seed[i] = Math.random()
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1))
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uPixel: { value: 1 }, uMood: { value: new THREE.Vector2() } },
      vertexShader: /* glsl */ `
        attribute float aSeed; uniform float uTime; uniform float uPixel; varying float vA; varying float vS;
        void main(){
          vec3 p = position;
          p.x += sin(uTime * 0.07 + aSeed * 40.0) * 0.8;
          p.y += cos(uTime * 0.05 + aSeed * 23.0) * 0.6;
          vec4 mv = modelViewMatrix * vec4(p,1.0);
          float d = -mv.z;
          vA = smoothstep(0.5, 3.0, d) * (1.0 - smoothstep(30.0, 60.0, d)) * (0.35 + 0.65 * aSeed);
          vS = aSeed;
          gl_PointSize = clamp((1.0 + aSeed * 2.2) * uPixel * 18.0 / d, 0.0, 14.0);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec2 uMood; varying float vA; varying float vS;
        void main(){
          float d = length(gl_PointCoord - 0.5);
          float a = smoothstep(0.5, 0.0, d); a *= a;
          vec3 c = mix(vec3(0.55,0.95,1.0), vec3(0.24,0.84,0.81), vS);
          c = mix(c, vec3(0.6,0.65,0.75), uMood.x * 0.8);
          gl_FragColor = vec4(c * a * vA * 0.55, 1.0);
        }`,
    })
    return { geo, mat }
  }, [count])
  useFrame((state) => {
    mat.uniforms.uTime.value = state.clock.elapsedTime
    mat.uniforms.uPixel.value = state.gl.getPixelRatio()
    moodAt(frame.worldSmooth, mat.uniforms.uMood.value)
  })
  return <points geometry={geo} material={mat} frustumCulled={false} />
}

/** Fake volumetric light: soft additive cone with dust shimmer. */
export function LightBeam({ position = [0, 8, 0], rotation = [0, 0, 0], height = 16, radius = 4, color = '#3FD6CF', intensity = 0.22, fade }: {
  position?: [number, number, number]; rotation?: [number, number, number]; height?: number; radius?: number; color?: string; intensity?: number; fade?: () => number
}) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: { uColor: { value: new THREE.Color(color) }, uI: { value: intensity }, uTime: { value: 0 }, uFade: { value: 1 } },
        vertexShader: /* glsl */ `varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vec4 mv = modelViewMatrix*vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = -mv.xyz; gl_Position = projectionMatrix*mv; }`,
        fragmentShader: /* glsl */ `
          uniform vec3 uColor; uniform float uI; uniform float uTime; uniform float uFade; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
          void main(){
            float edge = pow(abs(dot(normalize(vN), normalize(vV))), 2.0);
            float along = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.55, vUv.y);
            float streak = 0.75 + 0.25 * sin(vUv.x * 40.0 + uTime * 0.4) * sin(vUv.x * 13.0 - uTime * 0.2);
            gl_FragColor = vec4(uColor * edge * along * streak * uI * uFade, 1.0);
          }`,
      }),
    [color, intensity],
  )
  useFrame((s) => {
    mat.uniforms.uTime.value = s.clock.elapsedTime
    mat.uniforms.uFade.value = fade ? fade() : 1
  })
  return (
    <mesh position={position} rotation={rotation} material={mat} renderOrder={5}>
      <cylinderGeometry args={[radius * 0.08, radius, height, 48, 1, true]} />
    </mesh>
  )
}
