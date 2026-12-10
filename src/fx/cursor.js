import { gsap } from 'gsap'

// Custom cursor: a dot that grows on links and shows "Voir" over project cards.
// Skipped on touch screens and with reduced motion; the native cursor only hides once this one is live.
export function initCursor() {
  if (matchMedia('(pointer: coarse)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const el = document.createElement('div')
  el.className = 'cursor'
  el.setAttribute('aria-hidden', 'true')
  el.innerHTML = '<span class="cursor__label"></span>'
  document.body.appendChild(el)
  const label = el.querySelector('.cursor__label')

  gsap.set(el, { xPercent: -50, yPercent: -50 })
  const xTo = gsap.quickTo(el, 'x', { duration: 0.35, ease: 'power3.out' })
  const yTo = gsap.quickTo(el, 'y', { duration: 0.35, ease: 'power3.out' })
  const html = document.documentElement

  addEventListener('pointermove', (e) => {
    xTo(e.clientX)
    yTo(e.clientY)
    el.classList.add('is-on')
    html.classList.add('has-cursor')
  }, { passive: true })
  html.addEventListener('mouseleave', () => el.classList.remove('is-on'))

  document.addEventListener('pointerover', (e) => {
    const card = e.target.closest('.card')
    const link = e.target.closest('a, button, .row')
    el.classList.toggle('is-card', Boolean(card))
    el.classList.toggle('is-link', Boolean(link) && !card)
    label.textContent = card ? 'Voir' : ''
  })
}
