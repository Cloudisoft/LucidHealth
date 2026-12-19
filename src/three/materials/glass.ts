import * as THREE from 'three'
import { fogFade } from './glsl'

/**
 * Lightweight "glass" — fresnel rim, faint body, a fake environment reflection
 * band and an inner sheen. Far cheaper than transmission and reads as premium
 * translucent material against the dark atmosphere.
 */
export interface GlassOpts {
  color?: THREE.ColorRepresentation
  rim?: number
  body?: number
  power?: number
  opacity?: number
  additive?: boolean
}

export function createGlass(o: GlassOpts = {}) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    blending: o.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: {
      uColor: { value: new THREE.Color(o.color ?? '#3FD6CF') },
      uRim: { value: o.rim ?? 1.2 },
      uBody: { value: o.body ?? 0.08 },
      uPower: { value: o.power ?? 2.4 },
      uOpacity: { value: o.opacity ?? 1 },
      uFade: { value: 1 },
      uGlow: { value: 0 },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vN; varying vec3 vV; varying float vDepth; varying vec3 vWN; varying vec3 vObj;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position,1.0);
        vN = normalize(normalMatrix * normal);
        vV = -mv.xyz; vDepth = -mv.z; vObj = position;
        vWN = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uRim; uniform float uBody; uniform float uPower; uniform float uOpacity; uniform float uFade; uniform float uGlow; uniform float uTime;
      varying vec3 vN; varying vec3 vV; varying float vDepth; varying vec3 vWN; varying vec3 vObj;
      ${fogFade}
      void main(){
        vec3 n = normalize(vN); vec3 v = normalize(vV);
        float f = pow(1.0 - abs(dot(n, v)), uPower);
        vec3 r = reflect(-v, n);
        float band = smoothstep(0.55, 0.95, r.y) * 0.55 + smoothstep(0.92, 1.0, abs(r.x)) * 0.25;
        float sheen = 0.5 + 0.5 * sin(vObj.y * 3.0 + uTime * 0.6);
        vec3 col = uColor * (uBody * (1.0 + uGlow * 4.0) + f * uRim * (1.0 + uGlow)) + vec3(0.85, 0.97, 1.0) * band * (0.35 + 0.65 * f);
        col += uColor * sheen * 0.04;
        float a = clamp(uBody * 1.6 + f * 0.9 + band * 0.25 + uGlow * 0.25, 0.0, 1.0);
        float fade = uFade * uOpacity * lhFog(vDepth);
        gl_FragColor = vec4(col, a * fade);
      }`,
  })
}

/** Unlit emissive color with fog + fade, for cores, lines and small glowing parts. */
export function createGlow(color: THREE.ColorRepresentation, intensity = 1.6, additive = true) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uIntensity: { value: intensity },
      uFade: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying float vDepth;
      #ifdef USE_INSTANCING_COLOR
      #endif
      void main(){
        vec4 mv = modelViewMatrix * vec4(position,1.0);
        #ifdef USE_INSTANCING
        mv = modelViewMatrix * instanceMatrix * vec4(position,1.0);
        #endif
        vDepth = -mv.z; gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uIntensity; uniform float uFade; varying float vDepth;
      ${fogFade}
      void main(){ gl_FragColor = vec4(uColor * uIntensity, uFade * lhFog(vDepth)); }`,
  })
}

/** Line material with per-vertex color and alpha (vec4 color attribute). */
export function createLineMat(additive = true) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: { uFade: { value: 1 } },
    vertexShader: /* glsl */ `
      attribute vec4 aColor; varying vec4 vC; varying float vDepth;
      void main(){ vC = aColor; vec4 mv = modelViewMatrix * vec4(position,1.0); vDepth = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */ `
      uniform float uFade; varying vec4 vC; varying float vDepth;
      ${fogFade}
      void main(){ gl_FragColor = vec4(vC.rgb, vC.a * uFade * lhFog(vDepth)); }`,
  })
}

/** Instanced glowing sprites/meshes with per-instance color via instanceColor. */
export function createInstancedGlow(intensity = 1.4) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uFade: { value: 1 }, uIntensity: { value: intensity } },
    vertexShader: /* glsl */ `
      varying vec3 vC; varying float vDepth; varying vec3 vN; varying vec3 vV;
      void main(){
        vC = vec3(1.0);
        #ifdef USE_INSTANCING_COLOR
        vC = instanceColor;
        #endif
        vec4 mv = modelViewMatrix * instanceMatrix * vec4(position,1.0);
        vN = normalize(normalMatrix * mat3(instanceMatrix) * normal); vV = -mv.xyz;
        vDepth = -mv.z; gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uFade; uniform float uIntensity; varying vec3 vC; varying float vDepth; varying vec3 vN; varying vec3 vV;
      ${fogFade}
      void main(){
        float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.6);
        vec3 col = vC * uIntensity * (0.55 + f * 0.9);
        gl_FragColor = vec4(col, uFade * lhFog(vDepth));
      }`,
  })
}
