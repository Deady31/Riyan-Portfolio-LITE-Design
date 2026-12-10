import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'

// Letters roll up on hover, revealing an accent-colored copy (the copy is a text-shadow).
export function hoverChars(el) {
  const split = SplitText.create(el, { type: 'chars', charsClass: 'char' })
  const tl = gsap.timeline({ paused: true }).to(split.chars, {
    yPercent: -100, stagger: 0.012, duration: 0.45, ease: 'power3.inOut',
  })
  const target = el.closest('a, button') || el
  target.addEventListener('mouseenter', () => tl.play())
  target.addEventListener('mouseleave', () => tl.reverse())
}

// Masked line-by-line reveal; anything already on screen waits for the page curtain.
function splitReveals(root, introDelay) {
  root.querySelectorAll('[data-split]').forEach((el) => {
    const parts = el.querySelectorAll('.line')
    const targets = parts.length ? [...parts] : [el]
    const delay = ScrollTrigger.isInViewport(el) ? introDelay : 0
    targets.forEach((t, i) => {
      SplitText.create(t, {
        type: 'lines', mask: 'lines', autoSplit: true,
        onSplit: (s) => gsap.from(s.lines, {
          yPercent: 115, duration: 1.2, ease: 'expo.out', stagger: 0.08, delay: delay + i * 0.1,
          scrollTrigger: { trigger: el, start: 'top 88%', once: true },
        }),
      })
    })
  })
}

// Marquees drift on their own and speed up / flip direction with the scroll.
function marquees(root) {
  const items = root.querySelectorAll('[data-marquee]')
  if (!items.length) return () => {}
  let dir = 1
  let velocity = 0
  ScrollTrigger.create({
    onUpdate: (s) => { dir = s.direction; velocity = Math.abs(s.getVelocity()) },
  })
  const ticks = [...items].map((m) => {
    const setX = gsap.quickSetter(m.querySelector('.marquee__track'), 'xPercent')
    const wrap = gsap.utils.wrap(-50, 0)
    const base = (Number(m.dataset.dir) || -1) * (Number(m.dataset.speed) || 1)
    let x = 0
    let boost = 0
    return (_t, dt) => {
      boost += (Math.min(velocity / 500, 6) - boost) * 0.1
      x = wrap(x + base * dir * (0.035 + boost * 0.05) * (dt / 16.67))
      setX(x)
    }
  })
  const decay = () => { velocity *= 0.9 }
  ticks.forEach((t) => gsap.ticker.add(t))
  gsap.ticker.add(decay)
  return () => { ticks.forEach((t) => gsap.ticker.remove(t)); gsap.ticker.remove(decay) }
}

// Pinned section whose track slides horizontally while scrolling down.
function horizontal(root) {
  root.querySelectorAll('[data-horizontal]').forEach((sec) => {
    const track = sec.firstElementChild
    const dist = () => Math.max(0, track.scrollWidth - innerWidth)
    gsap.to(track, {
      x: () => -dist(), ease: 'none',
      scrollTrigger: { trigger: sec, start: 'top top', end: () => `+=${dist()}`, pin: true, scrub: 1, invalidateOnRefresh: true },
    })
  })
}

// Accent ellipse sweeps in from the bottom and leaves through the top.
function ellipseHovers(root) {
  root.querySelectorAll('.card, .row').forEach((el) => {
    const r = el.querySelector('.card__reveal, .row__reveal')
    if (!r) return
    const enter = () => gsap.fromTo(r,
      { clipPath: 'ellipse(120% 0% at 50% 100%)' },
      { clipPath: 'ellipse(120% 140% at 50% 100%)', duration: 0.7, ease: 'expo.out', overwrite: true })
    const leave = () => gsap.to(r, { clipPath: 'ellipse(120% 0% at 50% 0%)', duration: 0.6, ease: 'expo.inOut', overwrite: true })
    el.addEventListener('mouseenter', enter)
    el.addEventListener('mouseleave', leave)
    el.addEventListener('focus', enter)
    el.addEventListener('blur', leave)
  })
}

// Blocks wipe in from the bottom when they enter the viewport.
function blockReveals(root) {
  const cards = root.querySelectorAll('.card')
  if (cards.length) {
    gsap.from(cards, {
      clipPath: 'inset(100% 0% 0% 0% round 20px)', y: 80, duration: 1.1, ease: 'expo.out', stagger: 0.12,
      scrollTrigger: { trigger: cards[0].parentElement, start: 'top 80%', once: true },
    })
  }
  root.querySelectorAll('[data-reveal]').forEach((el) => {
    gsap.from(el, { clipPath: 'inset(30% 10% 30% 10% round 24px)', ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'center center', scrub: true } })
    gsap.fromTo(el.firstElementChild, { scale: 1.3 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } })
  })
}

// Nav takes the theme of whatever section sits under it.
function navTheme(root) {
  const nav = document.querySelector('.nav')
  root.querySelectorAll('[data-theme]').forEach((sec) => {
    ScrollTrigger.create({
      trigger: sec, start: 'top 32px', end: 'bottom 32px',
      onToggle: (s) => { if (s.isActive) nav.dataset.theme = sec.dataset.theme },
    })
  })
}

// Call inside a gsap.context scoped to `root`; returns the cleanup for non-GSAP bits.
export function initEffects(root, { reduced = false, introDelay = 0 } = {}) {
  // Pin first: triggers created after it account for the pin spacing.
  if (!reduced) horizontal(root)
  navTheme(root)
  if (reduced) return () => {}
  root.querySelectorAll('[data-hover-chars]').forEach(hoverChars)
  splitReveals(root, introDelay)
  ellipseHovers(root)
  blockReveals(root)
  return marquees(root)
}
