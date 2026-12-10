import '@fontsource-variable/unbounded'
import '@fontsource-variable/mona-sans'
import './style.css'
import Lenis from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { loadContent, esc } from './content.js'
import { parseRoute } from './router.js'
import { home, project, about } from './views.js'
import { initEffects, hoverChars } from './fx/effects.js'
import { createStage } from './fx/stage.js'
import { initCursor } from './fx/cursor.js'

gsap.registerPlugin(ScrollTrigger, SplitText)
history.scrollRestoration = 'manual'

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const app = document.getElementById('app')
const nav = document.querySelector('.nav')
const curtain = document.querySelector('.curtain')
const curtainLabel = curtain.querySelector('.curtain__label')
const discoBtn = nav.querySelector('[data-disco]')

let content
let ctx
let cleanups = []
let lenis
let stage
let busy = false
let queued = false

function setupLenis() {
  if (reduced) return null
  const l = new Lenis({ autoRaf: false, lerp: 0.1 })
  l.on('scroll', ScrollTrigger.update)
  gsap.ticker.add((t) => l.raf(t * 1000))
  gsap.ticker.lagSmoothing(0)
  return l
}

// The nav slides away when scrolling down and comes back when scrolling up.
function setupNavHide() {
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate: (s) => nav.classList.toggle('is-hidden', s.direction === 1 && s.scroll() > 140),
  })
}

// Disco mode: tiled blob, faster marquees, accent colors cycling through the hue wheel.
let discoOn = false
let frame = 0
const cycleHue = (t) => {
  if (frame++ % 3) return
  const root = document.documentElement.style
  const h = (t * 70) % 360
  root.setProperty('--acid', `hsl(${h} 100% 58%)`)
  root.setProperty('--violet', `hsl(${(h + 140) % 360} 90% 64%)`)
}
function toggleDisco() {
  discoOn = !discoOn
  document.documentElement.classList.toggle('disco', discoOn)
  discoBtn.setAttribute('aria-pressed', String(discoOn))
  stage.setDisco(discoOn)
  if (discoOn) gsap.ticker.add(cycleHue)
  else {
    gsap.ticker.remove(cycleHue)
    document.documentElement.style.removeProperty('--acid')
    document.documentElement.style.removeProperty('--violet')
  }
}

function setupNav() {
  nav.querySelector('.nav__logo').textContent = content.site.short
  nav.querySelector('.nav__links').innerHTML = content.nav
    .map((n) => `<a href="${esc(n.href)}"><span data-hover-chars>${esc(n.label)}</span></a>`)
    .join('')
  if (!reduced) nav.querySelectorAll('[data-hover-chars]').forEach(hoverChars)
  nav.querySelector('[data-scroll-to]').addEventListener('click', (e) => {
    const target = document.querySelector(e.currentTarget.dataset.scrollTo)
    if (!target) return
    lenis ? lenis.scrollTo(target, { duration: 1.6 }) : target.scrollIntoView()
  })
  discoBtn.addEventListener('click', toggleDisco)
}

function titleFor(route) {
  if (route.name === 'project') return content.projects.find((p) => p.slug === route.slug)?.title
  if (route.name === 'about') return 'À propos'
  return content.site.short
}

function render(route) {
  const html = (route.name === 'project' && project(content, route.slug)) || (route.name === 'about' ? about(content) : null) || home(content)
  app.innerHTML = html
  const title = titleFor(route)
  document.title = route.name === 'home' ? `${content.site.name} · ${content.site.role}` : `${title} · ${content.site.name}`
  nav.dataset.theme = 'dark'
  nav.classList.remove('is-hidden')
  nav.querySelectorAll('.nav__links a').forEach((a) => {
    const current = parseRoute(a.getAttribute('href')).name === route.name
    current ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')
  })
}

function mount(introDelay) {
  ctx = gsap.context(() => {
    cleanups = [initEffects(app, { reduced, introDelay }), stage.bind(app)]
  }, app)
  ScrollTrigger.refresh()
}

function unmount() {
  cleanups.forEach((stop) => stop())
  cleanups = []
  ctx?.revert()
}

const curtainIn = (label) => gsap.timeline()
  .set(curtain, { transformOrigin: 'bottom' })
  .call(() => { curtainLabel.textContent = label || '' })
  .to(curtain, { scaleY: 1, duration: reduced ? 0 : 0.75, ease: 'expo.inOut' })
  .fromTo(curtainLabel, { yPercent: 110 }, { yPercent: 0, duration: reduced ? 0 : 0.5, ease: 'expo.out' }, '-=0.25')

const curtainOut = () => gsap.timeline()
  .set(curtain, { transformOrigin: 'top' })
  .to(curtainLabel, { yPercent: -110, duration: reduced ? 0 : 0.4, ease: 'expo.in' })
  .to(curtain, { scaleY: 0, duration: reduced ? 0 : 0.75, ease: 'expo.inOut' }, '-=0.15')

async function navigate() {
  if (busy) { queued = true; return }
  busy = true
  const route = parseRoute()
  await curtainIn(titleFor(route))
  unmount()
  render(route)
  lenis ? lenis.scrollTo(0, { immediate: true, force: true }) : scrollTo(0, 0)
  mount(0.45)
  await curtainOut()
  app.focus({ preventScroll: true })
  busy = false
  if (queued) { queued = false; navigate() }
}

async function boot() {
  try {
    content = await loadContent()
  } catch (err) {
    app.innerHTML = `<section class="error" data-theme="dark"><p class="display">Contenu introuvable</p><code>${esc(err.message)}</code></section>`
    gsap.set(curtain, { scaleY: 0 })
    return
  }
  lenis = setupLenis()
  stage = createStage({ reduced })
  setupNav()
  setupNavHide()
  initCursor()
  render(parseRoute())
  await document.fonts.ready
  gsap.set(curtain, { scaleY: 1 })
  curtainLabel.textContent = content.site.short
  mount(0.5)
  await curtainOut()
  addEventListener('hashchange', navigate)
}

boot()
