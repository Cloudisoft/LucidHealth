import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { frame, ui } from '../../lib/store'
import { useWorld } from '../World'
import { fogFade } from '../materials/glsl'

/** Torus-knot (2,3): the endless revenue cycle. */
function knot(t: number, out: THREE.Vector3, R = 3.1, r = 1.25) {
  const p = 2, q = 3
  const a = t * Math.PI * 2
  const cr = R + r * Math.cos(q * a)
  return out.set(cr * Math.cos(p * a), r * Math.sin(q * a) * 1.15, cr * Math.sin(p * a))
}

/** Stylised heartbeat trace: flat line, P wave, sharp QRS spike, T wave. */
function ecg(x: number) {
  const p = x - Math.floor(x)
  const g = (c: number, w: number, a: number) => a * Math.exp(-((p - c) * (p - c)) / (w * w))
  return g(0.2, 0.035, 0.12) + g(0.42, 0.012, -0.18) + g(0.46, 0.014, 1.0) + g(0.5, 0.014, -0.35) + g(0.72, 0.06, 0.22)
}

const FORM_DELAY = 1.3 // seconds the lead particle travels before the structure forms
const FORM_TIME = 3.6

export function HeroCore({ count, reduced }: { count: number; reduced: boolean }) {
  const { presence } = useWorld()
  const group = useRef<THREE.Group>(null)
  const lead = useRef<THREE.Mesh>(null)
  const start = useRef<number | null>(null)
  const { gl, camera, size } = useThree()
  const ray = useMemo(() => ({ raycaster: new THREE.Raycaster(), plane: new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit: new THREE.Vector3(), inv: new THREE.Matrix4() }), [])

  const { geo, mat } = useMemo(() => {
    const target = new Float32Array(count * 3)
    const seed = new Float32Array(count * 4)
    const v = new THREE.Vector3(), w = new THREE.Vector3(), n = new THREE.Vector3()
    for (let i = 0; i < count; i++) {
      const r = Math.random()
      let type = 0
      if (r > 0.55) type = 1
      if (r > 0.8) type = 2
      if (r > 0.975) type = 3
      let t = Math.random()
      if (type === 0 || type === 3) {
        knot(t, v)
        knot(t + 0.001, w)
        const tangent = w.sub(v).normalize()
        n.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).cross(tangent).normalize()
        const rad = (type === 3 ? 0.5 : 0.22) * Math.pow(Math.random(), 0.9)
        v.addScaledVector(n, rad)
      } else if (type === 1) {
        // heartbeat ring, slightly tilted, three beats around
        const a = t * Math.PI * 2
        const rad = 4.9 + ecg(t * 3) * 0.95 + (Math.random() - 0.5) * 0.06
        v.set(Math.cos(a) * rad, Math.sin(a) * rad, (Math.random() - 0.5) * 0.08)
        v.applyEuler(new THREE.Euler(1.15, 0.1, 0.3))
      } else {
        // neural filaments: arcs bridging two points of the cycle
        const t1 = Math.floor(Math.random() * 48) / 48
        const t2 = t1 + 0.18 + (Math.floor(Math.random() * 7) / 48)
        const s = Math.random()
        knot(t1, v)
        knot(t2, w)
        const mid = v.clone().add(w).multiplyScalar(0.5)
        mid.multiplyScalar(1.0 + 0.55 * Math.sin(t1 * 40))
        const a = v.clone().lerp(mid, s), b = mid.clone().lerp(w, s)
        v.copy(a.lerp(b, s)).addScaledVector(n.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5), 0.05)
        t = t1 + (t2 - t1) * s
      }
      target.set([v.x, v.y, v.z], i * 3)
      // delay: a few particles start first, most follow
      seed.set([Math.pow(Math.random(), 0.55), Math.random(), t, type], i * 4)
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(target, 3))
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4))
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 8)

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uForm: { value: 0 },
        uOrigin: { value: new THREE.Vector3() },
        uMouse: { value: new THREE.Vector3(99, 99, 99) },
        uMouseAmt: { value: 0 },
        uPixel: { value: 1 },
        uFade: { value: 1 },
        uCalm: { value: 0 },
      },
      vertexShader: /* glsl */ `
        attribute vec4 aSeed;
        uniform float uTime; uniform float uForm; uniform vec3 uOrigin; uniform vec3 uMouse; uniform float uMouseAmt; uniform float uPixel; uniform float uCalm;
        varying vec3 vColor; varying float vAlpha;
        mat2 rot(float a){ float c=cos(a), s=sin(a); return mat2(c,-s,s,c); }
        void main(){
          float delay = aSeed.x * 0.62;
          float p = clamp((uForm - delay) / 0.38, 0.0, 1.0);
          float e = p * p * (3.0 - 2.0 * p);
          vec3 target = position;
          float t = uTime;

          // heartbeat: a sharp beat about every 1.25s gently expands the whole structure
          float bp = fract(t * 0.8);
          float beat = exp(-pow((bp - 0.08) * 22.0, 2.0)) + 0.5 * exp(-pow((bp - 0.22) * 22.0, 2.0));
          beat *= (1.0 - uCalm * 0.7);
          target *= 1.0 + beat * 0.022;

          // living flow
          vec3 flow = vec3(
            sin(t * 0.55 + aSeed.y * 6.283 + target.y * 0.9),
            cos(t * 0.45 + aSeed.y * 4.0 + target.x * 0.8),
            sin(t * 0.35 + target.z * 0.7 + aSeed.y * 3.0)) * (0.05 + aSeed.w * 0.01);
          target += flow;

          // formation: spiral out of the lead particle
          vec3 from = uOrigin + vec3(sin(aSeed.y * 40.0), cos(aSeed.y * 31.0), sin(aSeed.y * 17.0)) * 0.05;
          vec3 pos = mix(from, target, e);
          float swirl = (1.0 - e) * (3.0 + aSeed.y * 4.0);
          pos.xz = rot(swirl) * (pos.xz - uOrigin.xz * (1.0 - e)) + uOrigin.xz * (1.0 - e);

          // pointer: particles part around the cursor and brighten
          vec3 toM = pos - uMouse;
          float md = length(toM);
          float infl = exp(-md * md * 0.45) * uMouseAmt * e;
          pos += normalize(toM + 1e-4) * infl * 0.85;

          vec4 mv = modelViewMatrix * vec4(pos, 1.0);
          float depth = -mv.z;

          // travelling signal along the cycle
          float phase = fract(aSeed.z * 2.0 - t * 0.09);
          float signal = smoothstep(0.035, 0.0, phase) + smoothstep(0.012, 0.0, abs(fract(aSeed.z - t * 0.05 + 0.5) - 0.5)) * 0.6;
          float bright = 0.5 + aSeed.y * 0.5 + signal * 1.6 + infl * 1.5 + beat * 0.35 * step(0.5, aSeed.w) * step(aSeed.w, 1.5);

          vec3 teal = vec3(0.07, 0.64, 0.63);
          vec3 tealL = vec3(0.25, 0.84, 0.81);
          vec3 cyan = vec3(0.6, 0.97, 1.0);
          vec3 col = mix(teal, tealL, aSeed.y);
          col = mix(col, cyan, clamp(signal + infl, 0.0, 1.0));
          if (aSeed.w > 2.5) col = vec3(0.95, 0.42, 0.29);
          if (aSeed.w > 0.5 && aSeed.w < 1.5) col = mix(col, cyan, 0.35);
          vColor = col * bright;

          float appear = smoothstep(0.0, 0.08, p);
          vAlpha = appear * smoothstep(0.4, 3.5, depth) * (aSeed.w > 1.5 && aSeed.w < 2.5 ? 0.55 : 1.0);
          float sz = (aSeed.w > 2.5 ? 2.8 : 1.7 + aSeed.y * 1.8) * (1.0 + signal * 0.8);
          gl_PointSize = clamp(sz * uPixel * 14.0 / depth, 0.0, 36.0);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uFade; varying vec3 vColor; varying float vAlpha;
        void main(){
          float d = length(gl_PointCoord - 0.5);
          float a = smoothstep(0.5, 0.0, d);
          a = a * a * (0.6 + 0.4 * smoothstep(0.2, 0.0, d));
          gl_FragColor = vec4(vColor * a * vAlpha * uFade * 0.95, 1.0);
        }`,
    })
    return { geo, mat }
  }, [count])

  useEffect(() => () => { geo.dispose(); mat.dispose() }, [geo, mat])

  const leadMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        uniforms: { uA: { value: 1 } },
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `uniform float uA; varying vec2 vUv; ${fogFade} void main(){ float d = length(vUv-0.5); float a = (exp(-d*d*60.0) + exp(-d*d*9.0)*0.35) * smoothstep(0.5, 0.3, d); gl_FragColor = vec4(vec3(0.55,0.98,1.0)*a*uA, 1.0); }`,
      }),
    [],
  )

  const leadPath = useMemo(() => new THREE.CatmullRomCurve3([new THREE.Vector3(-9, -3.5, 3), new THREE.Vector3(-5, 1.5, 1), new THREE.Vector3(-1.5, -0.6, 0.5), new THREE.Vector3(0, 0, 0)]), [])

  useFrame((state, dt) => {
    if (start.current === null) start.current = state.clock.elapsedTime
    const el = state.clock.elapsedTime - start.current
    const u = mat.uniforms
    u.uTime.value = state.clock.elapsedTime
    u.uPixel.value = gl.getPixelRatio() * Math.min(1.4, size.height / 800)
    u.uFade.value = presence()
    u.uCalm.value = reduced ? 1 : 0

    // opening: lead particle travels, then the structure forms from it
    const lt = reduced ? 1 : THREE.MathUtils.clamp(el / FORM_DELAY, 0, 1)
    const le = 1 - Math.pow(1 - lt, 3)
    leadPath.getPoint(le, u.uOrigin.value)
    const form = reduced ? 1 : THREE.MathUtils.clamp((el - FORM_DELAY) / FORM_TIME, 0, 1)
    u.uForm.value = form
    if (form >= 1 && !ui.get().formed) ui.set({ formed: true })
    if (lead.current) {
      lead.current.position.copy(u.uOrigin.value)
      lead.current.lookAt(camera.position)
      ;(lead.current.material as THREE.ShaderMaterial).uniforms.uA.value = (1 - THREE.MathUtils.smoothstep(form, 0.15, 0.6)) * presence()
      lead.current.visible = form < 0.7
      lead.current.quaternion.copy(camera.quaternion)
    }

    // pointer → world point on the structure's plane
    if (group.current) {
      const g = group.current
      if (!reduced) {
        g.rotation.y += dt * 0.06
        g.rotation.x = THREE.MathUtils.damp(g.rotation.x, 0.35 + frame.pointerSmooth.y * 0.18, 2, dt)
        g.rotation.z = THREE.MathUtils.damp(g.rotation.z, -frame.pointerSmooth.x * 0.12, 2, dt)
      } else {
        g.rotation.set(0.35, 0.6, 0)
      }
      ray.raycaster.setFromCamera(new THREE.Vector2(frame.pointer.x, frame.pointer.y), camera)
      g.updateMatrixWorld()
      ray.plane.set(new THREE.Vector3(0, 0, 1), -g.getWorldPosition(ray.hit).z)
      if (ray.raycaster.ray.intersectPlane(ray.plane, ray.hit)) {
        ray.inv.copy(g.matrixWorld).invert()
        u.uMouse.value.copy(ray.hit).applyMatrix4(ray.inv)
      }
      const active = frame.worldSmooth < 0.6 && !reduced ? 1 : 0
      u.uMouseAmt.value = THREE.MathUtils.damp(u.uMouseAmt.value, active, 3, dt)
    }
  })

  return (
    <group>
      <group ref={group} rotation={[0.35, 0.6, 0]} scale={0.88}>
        <points geometry={geo} material={mat} frustumCulled={false} />
      </group>
      <mesh ref={lead} material={leadMat}>
        <planeGeometry args={[2.4, 2.4]} />
      </mesh>
    </group>
  )
}
