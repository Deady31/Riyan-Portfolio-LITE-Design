// Content lives in public/content.json so it can be edited without touching code.
const REQUIRED = ['site', 'nav', 'hero', 'marquee', 'manifesto', 'projects', 'skills', 'about', 'contact']

export async function loadContent(url = '/content.json') {
  const res = await fetch(url, { cache: 'no-cache' })
  if (!res.ok) throw new Error(`content.json introuvable (HTTP ${res.status})`)
  const data = await res.json()
  const missing = REQUIRED.filter((k) => !(k in data))
  if (missing.length) throw new Error(`content.json : clés manquantes → ${missing.join(', ')}`)
  if (!Array.isArray(data.projects) || data.projects.some((p) => !p.slug || !p.title)) {
    throw new Error('content.json : chaque projet doit avoir un "slug" et un "title"')
  }
  return data
}

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ESC[c])

// Only allow http(s), hash routes and mailto in hrefs coming from JSON.
export const safeUrl = (u) => (/^(https?:|mailto:|#)/i.test(String(u ?? '')) ? esc(u) : '#')

// Image sources: site-relative paths or https only.
export const safeSrc = (u) => (/^(\/(?!\/)|https:)/i.test(String(u ?? '')) ? esc(u) : '')
