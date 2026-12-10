import * as THREE from 'three'
import { gsap } from 'gsap'
import { noise } from './noise.glsl.js'

const vertex = /* glsl */ `
${noise}
uniform float uTime;
uniform float uScroll;
uniform float uEnergy;
varying vec3 vNormal;
varying vec3 vView;
varying float vNoise;

float field(vec3 p) {
  float f = 1.3 + uScroll * 1.8;
  float n = snoise(p * f + vec3(uTime * 0.22, uTime * 0.16, 0.0));
  n += 0.35 * snoise(p * f * 2.4 - uTime * 0.35);
  return n * (0.26 + uEnergy * 0.3 + uScroll * 0.2);
}
vec3 displace(vec3 p) { return p + normalize(p) * field(p); }
vec3 orth(vec3 n) { return abs(n.x) > abs(n.z) ? vec3(-n.y, n.x, 0.0) : vec3(0.0, -n.z, n.y); }

void main() {
  vec3 p = displace(position);
  // Recompute the normal from two nearby displaced points so lighting follows the deformation.
  vec3 t = normalize(orth(normal));
  vec3 b = normalize(cross(normal, t));
  vec3 n = normalize(cross(displace(position + t * 0.01) - p, displace(position + b * 0.01) - p));
  vNoise = field(position);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vNormal = normalize(normalMatrix * n);
  vView = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}`

const fragment = /* glsl */ `
uniform float uTime;
uniform vec3 uAcid;
uniform vec3 uViolet;
uniform vec3 uNight;
varying vec3 vNormal;
varying vec3 vView;
varying float vNoise;

void main() {
  float fres = pow(1.0 - max(dot(vNormal, vView), 0.0), 2.2);
  float band = 0.5 + 0.5 * sin(vNoise * 10.0 + uTime * 0.7);
  vec3 col = mix(uNight, uViolet * 0.6, smoothstep(-0.35, 0.45, vNoise));
  col += uAcid * fres * (0.45 + band * 0.75);
  col += uViolet * pow(fres, 0.7) * 0.3;
  col += max(dot(vNormal, normalize(vec3(0.4, 0.8, 0.6))), 0.0) * 0.07;
  gl_FragColor = vec4(col, 1.0);
}`

const isMobile = () => innerWidth < 760

function layout(mesh, camera, w, h) {
  camera.aspect = w / h
  camera.updateProjectionMatrix()
  const m = isMobile()
  mesh.userData.baseX = m ? 0.2 : 1.25
  mesh.userData.baseY = m ? 0.75 : 0.1
  mesh.userData.baseScale = m ? 0.7 : 0.9
}

// Mounts the hero blob in `el`. Returns a cleanup function. Must run inside a gsap.context.
export function mountBlob(el, { reduced = false } = {}) {
  let renderer
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
  } catch {
    el.classList.add('no-gl')
    return () => el.classList.remove('no-gl')
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  el.appendChild(renderer.domElement)

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 50)
  camera.position.z = 5

  const uniforms = {
    uTime: { value: 0 },
    uScroll: { value: 0 },
    uEnergy: { value: 0 },
    uAcid: { value: new THREE.Color('#c6ff1a') },
    uViolet: { value: new THREE.Color('#7a5cff') },
    uNight: { value: new THREE.Color('#0d0d0f') },
  }
  const geometry = new THREE.IcosahedronGeometry(1, isMobile() ? 32 : 48)
  const material = new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms })
  const mesh = new THREE.Mesh(geometry, material)
  scene.add(mesh)

  const resize = () => {
    const { width, height } = el.getBoundingClientRect()
    renderer.setSize(width, height, false)
    layout(mesh, camera, width, height)
    if (reduced) queueMicrotask(() => render(0)) // static frame, re-drawn on resize
  }
  resize()
  const ro = new ResizeObserver(resize)
  ro.observe(el)

  // Pointer: rotation target + "energy" from pointer speed.
  const pointer = { x: 0, y: 0, rx: 0, ry: 0, energy: 0 }
  const onMove = (e) => {
    const nx = (e.clientX / innerWidth) * 2 - 1
    const ny = (e.clientY / innerHeight) * 2 - 1
    pointer.energy = Math.min(pointer.energy + Math.hypot(nx - pointer.x, ny - pointer.y) * 2, 1.5)
    pointer.x = nx
    pointer.y = ny
  }
  if (!reduced) addEventListener('pointermove', onMove, { passive: true })

  // Scroll: blob grows, rises and gets more agitated as the hero leaves.
  const scroll = { v: 0 }
  gsap.to(scroll, {
    v: 1,
    ease: 'none',
    scrollTrigger: { trigger: el.parentElement, start: 'top top', end: 'bottom top', scrub: true },
  })

  let visible = true
  const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting })
  io.observe(el)

  const render = (time) => {
    if (!visible) return
    const u = mesh.userData
    pointer.rx += (pointer.y * 0.35 - pointer.rx) * 0.05
    pointer.ry += (pointer.x * 0.5 - pointer.ry) * 0.05
    pointer.energy *= 0.95
    uniforms.uTime.value = reduced ? 2 : time
    uniforms.uEnergy.value += (pointer.energy - uniforms.uEnergy.value) * 0.08
    uniforms.uScroll.value = scroll.v
    mesh.rotation.set(pointer.rx + scroll.v * 0.6, pointer.ry + time * 0.05, 0)
    mesh.position.set(u.baseX + pointer.x * 0.08, u.baseY - pointer.y * 0.06 + scroll.v * 0.6, 0)
    mesh.scale.setScalar(u.baseScale * (1 + scroll.v * 0.35))
    renderer.render(scene, camera)
  }

  if (!reduced) gsap.ticker.add(render)

  return () => {
    gsap.ticker.remove(render)
    removeEventListener('pointermove', onMove)
    ro.disconnect()
    io.disconnect()
    geometry.dispose()
    material.dispose()
    renderer.dispose()
    renderer.domElement.remove()
  }
}
