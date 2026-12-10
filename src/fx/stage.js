import * as THREE from 'three'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { noise } from './noise.glsl.js'

// One persistent WebGL stage behind the whole site:
//  - a living background shader (domain-warped noise, pointer glow, disco hues)
//  - the blob, which travels from section to section ([data-stage] keyframes)

const hex = (h) => new THREE.Color().setStyle(h, THREE.LinearSRGBColorSpace) // keep raw sRGB values: no tone conversion

/* ---------------- shaders ---------------- */
const bgVertex = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`

const bgFragment = /* glsl */ `
${noise}
uniform float uTime;
uniform vec2 uRes;
uniform vec2 uMouse;
uniform float uScroll;
uniform float uDisco;
uniform vec3 uAcid;
uniform vec3 uViolet;
uniform vec3 uNight;
varying vec2 vUv;

void main() {
  float aspect = uRes.x / uRes.y;
  vec2 p = vec2(vUv.x * aspect, vUv.y);
  float t = uTime * (0.05 + uDisco * 0.22);
  vec3 q = vec3(p * 1.35, t);
  q.y -= uScroll * 0.00035;
  float warp = snoise(q * 1.7 + 3.0) * 0.5;
  float n1 = snoise(q + vec3(warp, 0.0, 0.0));
  float n2 = snoise(q * 2.3 - vec3(0.0, t * 1.6, 0.0));

  vec3 col = uNight;
  col = mix(col, uViolet * 0.5, smoothstep(-0.2, 0.85, n1) * 0.5);
  col += uAcid * smoothstep(0.55, 0.95, n2) * 0.09;

  vec2 m = vec2(uMouse.x * aspect, uMouse.y);
  col += uAcid * exp(-distance(p, m) * 5.0) * 0.1;

  vec3 hue = 0.5 + 0.5 * cos(6.2831 * (vec3(0.0, 0.33, 0.67) + n1 * 0.5 + uTime * 0.12));
  col = mix(col, col + hue * 0.32 * (0.35 + 0.65 * smoothstep(-0.3, 0.7, n1)), uDisco);

  col *= 1.0 - 0.5 * smoothstep(0.35, 1.05, distance(vUv, vec2(0.5)));
  gl_FragColor = vec4(col, 1.0);
}`

const blobVertex = /* glsl */ `
${noise}
uniform float uTime;
uniform float uAgit;
uniform float uEnergy;
uniform float uOffset;
varying vec3 vNormal;
varying vec3 vView;
varying float vNoise;

float field(vec3 p) {
  float f = 1.3 + uAgit * 2.2;
  float n = snoise(p * f + vec3(uTime * 0.22, uTime * 0.16, 0.0));
  n += 0.35 * snoise(p * f * 2.4 - uTime * 0.35);
  return n * (0.2 + uEnergy * 0.3 + uAgit * 0.45);
}
vec3 displace(vec3 p) { return p + normalize(p) * (field(p) + uOffset); }
vec3 orth(vec3 n) { return abs(n.x) > abs(n.z) ? vec3(-n.y, n.x, 0.0) : vec3(0.0, -n.z, n.y); }

void main() {
  vec3 p = displace(position);
  // Normal from two nearby displaced points, so lighting follows the deformation.
  vec3 t = normalize(orth(normal));
  vec3 b = normalize(cross(normal, t));
  vec3 n = normalize(cross(displace(position + t * 0.01) - p, displace(position + b * 0.01) - p));
  vNoise = field(position);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vNormal = normalize(normalMatrix * n);
  vView = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}`

const blobFragment = /* glsl */ `
uniform float uTime;
uniform vec3 uAcid;
uniform vec3 uViolet;
uniform vec3 uNight;
uniform float uAlpha;
uniform float uFilter;
uniform float uDisco;
varying vec3 vNormal;
varying vec3 vView;
varying float vNoise;

vec3 pal(float t) { return 0.5 + 0.5 * cos(6.2831 * (vec3(0.0, 0.33, 0.67) + t)); }

void main() {
  vec3 light = normalize(vec3(0.4, 0.8, 0.6));
  float fres = pow(1.0 - max(dot(vNormal, vView), 0.0), 2.2);
  float band = 0.5 + 0.5 * sin(vNoise * 10.0 + uTime * 0.7);
  vec3 col = mix(uNight, uViolet * 0.6, smoothstep(-0.35, 0.45, vNoise));
  col += uAcid * fres * (0.45 + band * 0.75);
  col += uViolet * pow(fres, 0.7) * 0.3;
  col += max(dot(vNormal, light), 0.0) * 0.07;

  // Disco ball: mosaic of tiles, each with its own sparkling hue.
  vec3 tile = floor(vNormal * 5.0 + 0.5);
  float id = fract(sin(dot(tile, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
  vec3 disco = pal(id + uTime * 0.2) * (0.3 + 0.7 * max(dot(normalize(tile + 0.001), light), 0.0));
  disco += pow(id, 14.0) * 1.2 + uAcid * fres * 0.4;
  col = mix(col, disco, uDisco);

  // Scroll filter: posterize + scanlines.
  col = mix(col, floor(col * 4.0 + 0.5) / 4.0, uFilter);
  col *= 1.0 - uFilter * 0.3 * step(0.5, fract(gl_FragCoord.y * 0.25));
  gl_FragColor = vec4(col, uAlpha);
}`

const wireFragment = /* glsl */ `
uniform vec3 uAcid;
uniform float uWire;
uniform float uAlpha;
uniform float uDisco;
void main() { gl_FragColor = vec4(mix(uAcid, vec3(1.0), uDisco * 0.5), uWire * uAlpha * 0.85); }`

/* ---------------- keyframes ---------------- */
// nx/ny: position as a fraction of the view half-size (ny > 0 = lower). s: radius as a fraction of the view half-height.
const STATES = {
  hero: { d: { nx: 0.56, ny: 0.02, s: 0.54, o: 1, filter: 0, agit: 0.1, cover: 0 }, m: { nx: 0.22, ny: -0.42, s: 0.4, o: 1, filter: 0, agit: 0.1, cover: 0 } },
  phero: { d: { nx: 0.55, ny: -0.12, s: 0.5, o: 0.8, filter: 0, agit: 0.15, cover: 0 }, m: { nx: 0.25, ny: -0.5, s: 0.36, o: 0.7, filter: 0, agit: 0.15, cover: 0 } },
  ghost: { d: { nx: 0.7, ny: -0.05, s: 0.5, o: 0.3, filter: 0.7, agit: 0.45, cover: 0 }, m: { nx: 0, ny: 0.05, s: 0.5, o: 0.25, filter: 0.7, agit: 0.45, cover: 0 } },
  low: { d: { nx: -0.6, ny: 0.1, s: 0.45, o: 0.22, filter: 0.4, agit: 0.3, cover: 0 }, m: { nx: 0, ny: 0.5, s: 0.45, o: 0.2, filter: 0.4, agit: 0.3, cover: 0 } },
  skills: { d: { nx: -0.55, ny: 0.62, s: 0.5, o: 0.32, filter: 0.3, agit: 0.35, cover: 0 }, m: { nx: 0, ny: 0.65, s: 0.5, o: 0.28, filter: 0.3, agit: 0.35, cover: 0 } },
  off: { d: { nx: 0.5, ny: 0, s: 0.5, o: 0, filter: 0, agit: 0.3, cover: 1 }, m: { nx: 0.5, ny: 0, s: 0.5, o: 0, filter: 0, agit: 0.3, cover: 1 } },
}
const FIELDS = ['nx', 'ny', 's', 'o', 'filter', 'agit', 'cover']
const isMobile = () => innerWidth < 760
const stateOf = (name) => STATES[name][isMobile() ? 'm' : 'd']
const ease = (t) => t * t * (3 - 2 * t)

export function createStage({ reduced = false } = {}) {
  const el = document.createElement('div')
  el.className = 'stage'
  el.setAttribute('aria-hidden', 'true')
  document.body.prepend(el)

  let renderer
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  } catch {
    el.classList.add('no-gl')
    return { bind: () => () => {}, setDisco: () => {}, hover: () => {} }
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))
  el.appendChild(renderer.domElement)

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 50)
  camera.position.z = 5
  const halfH = () => Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z

  const shared = {
    uTime: { value: 0 },
    uAcid: { value: hex('#c6ff1a') },
    uViolet: { value: hex('#7a5cff') },
    uNight: { value: hex('#0d0d0f') },
    uDisco: { value: 0 },
    uAlpha: { value: 1 },
  }

  const bgUniforms = { ...shared, uRes: { value: new THREE.Vector2(1, 1) }, uMouse: { value: new THREE.Vector2(0.7, 0.5) }, uScroll: { value: 0 } }
  const bg = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({ vertexShader: bgVertex, fragmentShader: bgFragment, uniforms: bgUniforms, depthTest: false, depthWrite: false }),
  )
  bg.renderOrder = -10
  bg.frustumCulled = false
  scene.add(bg)

  const blobUniforms = { ...shared, uAgit: { value: 0.1 }, uEnergy: { value: 0 }, uFilter: { value: 0 }, uOffset: { value: 0 }, uWire: { value: 0 } }
  const blob = new THREE.Group()
  const solid = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1, isMobile() ? 28 : 36),
    new THREE.ShaderMaterial({ vertexShader: blobVertex, fragmentShader: blobFragment, uniforms: blobUniforms, transparent: true }),
  )
  const wire = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1, 6),
    new THREE.ShaderMaterial({
      vertexShader: blobVertex, fragmentShader: wireFragment, wireframe: true, transparent: true, depthWrite: false,
      uniforms: { ...blobUniforms, uOffset: { value: 0.012 } },
    }),
  )
  blob.add(solid, wire)
  scene.add(blob)

  /* ---- state ---- */
  const cur = { ...stateOf('hero') }
  let tgt = { ...cur }
  const fx = { wire: 0, disco: 0 }
  const pointer = { x: 0, y: 0, rx: 0, ry: 0, energy: 0, mx: 0.7, my: 0.5 }
  let accent = hex('#c6ff1a')
  let keys = []
  let dirty = true

  const resize = () => {
    const w = innerWidth
    const h = innerHeight
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    bgUniforms.uRes.value.set(w, h)
  }
  resize()
  addEventListener('resize', resize)

  const onMove = (e) => {
    const nx = (e.clientX / innerWidth) * 2 - 1
    const ny = (e.clientY / innerHeight) * 2 - 1
    pointer.energy = Math.min(pointer.energy + Math.hypot(nx - pointer.x, ny - pointer.y) * 2, 1.5)
    pointer.x = nx
    pointer.y = ny
  }
  if (!reduced) addEventListener('pointermove', onMove, { passive: true })

  const compute = (y) => {
    if (!keys.length) return stateOf('hero')
    if (dirty) { keys.sort((a, b) => a.at - b.at); dirty = false }
    const vh = innerHeight
    let out = stateOf(keys[0].name)
    for (let j = 1; j < keys.length; j++) {
      const to = keys[j].at
      const from = Math.max(0, keys[j - 1].at, to - vh * 0.8) // never start before the top of the page
      if (y >= to) { out = stateOf(keys[j].name); continue }
      if (y > from) {
        const a = stateOf(keys[j - 1].name)
        const b = stateOf(keys[j].name)
        const k = ease((y - from) / (to - from))
        out = Object.fromEntries(FIELDS.map((f) => [f, a[f] + (b[f] - a[f]) * k]))
      }
      break
    }
    return out
  }

  const draw = (time, dt) => {
    const y = scrollY
    tgt = compute(y)
    const k = reduced ? 1 : 1 - Math.exp(-dt * 6)
    FIELDS.forEach((f) => { cur[f] += (tgt[f] - cur[f]) * k })
    cur.cover = tgt.cover // coverage must be exact, never smoothed
    if (cur.cover > 0.995) return // an opaque section hides the stage: skip the frame

    pointer.rx += (pointer.y * 0.35 - pointer.rx) * 0.05
    pointer.ry += (pointer.x * 0.5 - pointer.ry) * 0.05
    pointer.energy *= 0.95
    pointer.mx += ((pointer.x * 0.5 + 0.5) - pointer.mx) * 0.08
    pointer.my += ((1 - (pointer.y * 0.5 + 0.5)) - pointer.my) * 0.08

    shared.uAcid.value.lerp(accent, 0.06)
    shared.uTime.value = reduced ? 2 : time
    shared.uAlpha.value = cur.o
    shared.uDisco.value = fx.disco
    bgUniforms.uMouse.value.set(pointer.mx, pointer.my)
    bgUniforms.uScroll.value = y
    blobUniforms.uAgit.value = cur.agit
    blobUniforms.uFilter.value = cur.filter
    blobUniforms.uEnergy.value += (pointer.energy - blobUniforms.uEnergy.value) * 0.08
    blobUniforms.uWire.value = fx.wire

    const hh = halfH()
    const pulse = 1 + fx.disco * 0.04 * Math.sin(time * 8)
    blob.visible = cur.o > 0.01
    blob.position.set(cur.nx * hh * camera.aspect + pointer.x * 0.08, -cur.ny * hh - pointer.y * 0.06, 0)
    blob.scale.setScalar(cur.s * hh * pulse)
    blob.rotation.set(pointer.rx + y * 0.0007, pointer.ry + (reduced ? 0 : time * 0.05), 0)
    renderer.render(scene, camera)
  }

  let last = 0
  const tick = (time) => {
    if (document.hidden) return
    const dt = Math.min(time - last, 0.1)
    last = time
    draw(time, dt)
  }
  if (!reduced) gsap.ticker.add(tick)

  let queued = false
  const renderOnce = () => {
    if (queued) return
    queued = true
    requestAnimationFrame(() => { queued = false; draw(2, 1) })
  }
  if (reduced) {
    addEventListener('scroll', renderOnce, { passive: true })
    addEventListener('resize', renderOnce)
  }

  const onRefresh = () => { dirty = true }
  ScrollTrigger.addEventListener('refresh', onRefresh)

  return {
    // Reads the [data-stage] sections of the page and the accent color. Call inside a gsap.context. Returns a cleanup.
    bind(root) {
      keys = []
      const els = [...root.querySelectorAll('[data-stage]')]
      els.forEach((section) => {
        const key = { name: section.dataset.stage, at: 0 }
        keys.push(key)
        ScrollTrigger.create({ trigger: section, start: 'top 60%', onRefresh: (self) => { key.at = self.start } })
      })
      dirty = true
      const phero = root.querySelector('.phero')
      accent = hex((phero && getComputedStyle(phero).getPropertyValue('--card').trim()) || '#c6ff1a')
      Object.assign(cur, stateOf(keys[0]?.name || 'hero'))
      fx.wire = 0
      root.querySelectorAll('[data-stage-hover]').forEach((t) => {
        t.addEventListener('mouseenter', () => this.hover(true))
        t.addEventListener('mouseleave', () => this.hover(false))
      })
      if (reduced) renderOnce()
      return () => { keys = [] }
    },
    // Hover on the hero reveals the blob's wireframe.
    hover(on) { gsap.to(fx, { wire: on ? 1 : 0, duration: on ? 1.2 : 0.8, ease: 'expo.inOut', overwrite: 'auto' }) },
    setDisco(on) { gsap.to(fx, { disco: on ? 1 : 0, duration: 1.2, ease: 'power2.inOut', overwrite: 'auto' }) },
  }
}
