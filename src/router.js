// Tiny hash router: #/ · #/projet/:slug · #/a-propos
export function parseRoute(hash = location.hash) {
  const path = hash.replace(/^#/, '') || '/'
  const project = path.match(/^\/projet\/([\w-]+)\/?$/)
  if (project) return { name: 'project', slug: project[1] }
  if (/^\/a-propos\/?$/.test(path)) return { name: 'about' }
  return { name: 'home' }
}
