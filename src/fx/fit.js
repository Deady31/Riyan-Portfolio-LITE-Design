import { esc } from '../content.js'

// Fit-to-width titles: the font size is computed so the text fills its box.
// A long title is split into two balanced lines when that gives a clearly bigger size.
let probe
const widthAt100 = (txt) => {
  if (!probe) {
    probe = document.createElement('span')
    probe.className = 'display'
    probe.setAttribute('aria-hidden', 'true')
    probe.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden;white-space:nowrap;font-size:100px'
    document.body.appendChild(probe)
  }
  probe.textContent = txt
  return probe.getBoundingClientRect().width
}

function bestSplit(words) {
  let best = null
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' ')
    const b = words.slice(i).join(' ')
    const w = Math.max(widthAt100(a), widthAt100(b))
    if (!best || w < best.w) best = { lines: [a, b], w }
  }
  return best
}

export function fitText(el) {
  const text = (el.dataset.fitText ??= el.textContent.trim().replace(/\s+/g, ' '))
  const avail = el.clientWidth
  if (!avail || !text) return
  const max = Number(el.dataset.fitMax) || 200
  const min = Number(el.dataset.fitMin) || 18
  const words = text.split(' ')

  let lines = [text]
  let size = (100 * avail) / widthAt100(text)
  if (words.length > 1 && size < max * 0.6) {
    const two = bestSplit(words)
    const size2 = (100 * avail) / two.w
    if (size2 > size * 1.25) { lines = two.lines; size = size2 }
  }
  size = Math.max(min, Math.min(size * 0.985, max))

  const html = lines.map((l) => `<span class="line">${esc(l)}</span>`).join('')
  if (el.dataset.fitHtml !== html) { el.innerHTML = html; el.dataset.fitHtml = html }
  el.style.fontSize = `${size.toFixed(2)}px`
}

// Fits every [data-fit] in root, and again whenever its width changes. Returns a cleanup.
export function initFit(root) {
  const items = [...root.querySelectorAll('[data-fit]')]
  const widths = new Map()
  const ro = new ResizeObserver((entries) => {
    entries.forEach(({ target }) => {
      const w = Math.round(target.clientWidth)
      if (widths.get(target) !== w) { widths.set(target, w); fitText(target) }
    })
  })
  items.forEach((el) => { fitText(el); widths.set(el, Math.round(el.clientWidth)); ro.observe(el) })
  return () => ro.disconnect()
}
