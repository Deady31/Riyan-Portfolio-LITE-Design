import { esc, safeUrl, safeSrc } from './content.js'

const pad = (n) => String(n + 1).padStart(2, '0')
const lines = (arr, cls = 'line') => arr.map((l) => `<span class="${cls}">${esc(l)}</span>`).join(' ')

function link(l, cls = 'btn') {
  if (!l) return ''
  const external = /^https?:/i.test(l.url)
  const todo = l.todo ? ` <em class="todo">${esc(l.todo)}</em>` : ''
  return `<a class="${cls}" href="${safeUrl(l.url)}"${external ? ' target="_blank" rel="noopener"' : ''}><span data-hover-chars>${esc(l.label)}</span>${todo}</a>`
}

export function marquee(words, { theme = 'acid', dir = -1, speed = 1 } = {}) {
  const row = words.map((w) => `<span class="marquee__item">${esc(w)}</span><span class="marquee__sep" aria-hidden="true">✦</span>`).join('')
  return `
  <section class="marquee" data-theme="${theme}" data-marquee data-dir="${dir}" data-speed="${speed}" aria-label="${esc(words.join(', '))}">
    <div class="marquee__track" aria-hidden="true"><div class="marquee__row">${row}</div><div class="marquee__row">${row}</div></div>
  </section>`
}

function footer(c) {
  return `
  <footer id="contact" class="footer" data-theme="acid">
    <h2 class="footer__title display">${lines(c.contact.title)}</h2>
    <div class="footer__row">
      <p class="footer__text">${esc(c.contact.text)}</p>
      ${link(c.contact.cta, 'btn btn--dark')}
    </div>
    <div class="footer__bottom">
      <span>${esc(c.site.name)} · ${esc(c.site.location)}</span>
      <span class="footer__links">${c.site.links.map((l) => link(l, 'footer__link')).join('')}</span>
    </div>
  </footer>`
}

function card(p, i) {
  return `
  <a class="card" href="#/projet/${esc(p.slug)}" style="--card:${esc(p.color || '#C6FF1A')}">
    <span class="card__index">${pad(i)}</span>
    <span class="card__tag">${esc(p.tag)}</span>
    <h3 class="card__title display">${esc(p.title)}</h3>
    <p class="card__summary">${esc(p.summary)}</p>
    <span class="card__meta">${esc(p.year)} · ${esc(p.role)}</span>
    <span class="card__reveal" aria-hidden="true">
      ${p.cover ? `<img class="card__reveal-img" src="${safeSrc(p.cover)}" alt="" loading="lazy" decoding="async">` : ''}
      <span class="card__reveal-index display">${pad(i)}</span>
      <span class="card__reveal-cta">Voir le projet →</span>
    </span>
  </a>`
}

export function home(c) {
  return `
  <section class="hero" data-theme="dark">
    <div class="hero__gl" data-blob></div>
    <p class="hero__kicker">${esc(c.hero.kicker)}</p>
    <h1 class="hero__title display" data-split>${lines(c.hero.title)}</h1>
    <div class="hero__bottom">
      <p class="hero__sub">${esc(c.hero.sub)}</p>
      <p class="hero__status"><span class="dot"></span>${esc(c.site.status)}</p>
      <span class="hero__scroll" aria-hidden="true">Scroll ↓</span>
    </div>
  </section>
  ${marquee(c.marquee, { theme: 'acid', dir: -1 })}
  <section class="manifesto" data-theme="dark">
    <p class="label">${esc(c.manifesto.label)}</p>
    <p class="manifesto__text" data-split>${esc(c.manifesto.text)}</p>
  </section>
  <section class="projects" data-theme="light">
    <p class="label">${esc(c.projectsLabel)}</p>
    <div class="projects__grid">${c.projects.map(card).join('')}</div>
  </section>
  <section class="skills" data-theme="dark" data-horizontal>
    <div class="skills__track">
      <h2 class="skills__label display">${esc(c.skills.label)}</h2>
      ${c.skills.items.map((s, i) => `
        <article class="skill">
          <span class="skill__index">${pad(i)}</span>
          <h3 class="skill__title display">${esc(s.title)}</h3>
          <p class="skill__text">${esc(s.text)}</p>
        </article>`).join('')}
    </div>
  </section>
  ${marquee(c.about.universe, { theme: 'violet', dir: 1 })}
  ${footer(c)}`
}

function gallery(p) {
  const shots = (p.shots || []).slice(1)
  if (!shots.length) return ''
  return `
  <section class="shots" data-theme="dark">
    ${shots.map((s) => `
      <figure class="shot${s.mobile ? ' is-mobile' : ''}">
        <img src="${safeSrc(s.src)}" alt="${esc(s.alt)}" loading="lazy" decoding="async">
        ${s.caption ? `<figcaption>${esc(s.caption)}</figcaption>` : ''}
      </figure>`).join('')}
  </section>`
}

export function project(c, slug) {
  const i = c.projects.findIndex((p) => p.slug === slug)
  if (i < 0) return null
  const p = c.projects[i]
  const next = c.projects[(i + 1) % c.projects.length]
  return `
  <section class="phero" data-theme="dark" style="--card:${esc(p.color || '#C6FF1A')}">
    <a class="back" href="#/"><span data-hover-chars>← Index</span></a>
    <p class="hero__kicker">${pad(i)} · ${esc(p.tag)}</p>
    <h1 class="phero__title display" data-split>${esc(p.title)}</h1>
    <dl class="phero__meta">
      <div><dt>Année</dt><dd>${esc(p.year)}</dd></div>
      <div><dt>Rôle</dt><dd>${esc(p.role)}</dd></div>
      <div><dt>Stack</dt><dd>${p.stack.map(esc).join(' · ')}</dd></div>
    </dl>
  </section>
  <section class="cover" data-theme="dark" style="--card:${esc(p.color || '#C6FF1A')}">
    <div class="cover__visual${p.shots?.[0]?.mobile ? ' is-mobile' : ''}" data-reveal>
      ${p.cover
        ? `<img class="cover__img" src="${safeSrc(p.cover)}" alt="${esc(p.shots?.[0]?.alt || p.title)}" decoding="async">`
        : `<span class="cover__big display">${esc(p.title)}</span>`}
    </div>
  </section>
  <section class="pbody" data-theme="light">
    <div class="pbody__col">
      <p class="label">Contexte</p>
      <p class="pbody__lead" data-split>${esc(p.context)}</p>
    </div>
    <div class="pbody__col">
      <p class="label">Ce que j'ai fait</p>
      <ul class="pbody__list">${p.did.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>
      ${link(p.link, 'btn btn--dark')}
    </div>
    <div class="pbody__results">
      ${p.results.map((r) => `<div class="result"><span class="result__value display">${esc(r.value)}</span><span class="result__label">${esc(r.label)}</span></div>`).join('')}
    </div>
    ${p.note ? `<p class="pbody__note">${esc(p.note)}</p>` : ''}
  </section>
  ${gallery(p)}
  <a class="next" href="#/projet/${esc(next.slug)}" data-theme="acid">
    <span class="label">Projet suivant</span>
    <span class="next__title display" data-hover-chars>${esc(next.title)}</span>
  </a>
  ${footer(c)}`
}

export function about(c) {
  const a = c.about
  return `
  <section class="ahero" data-theme="dark">
    <div class="hero__gl" data-blob></div>
    <p class="hero__kicker">${esc(c.site.role)} · ${esc(c.site.location)}</p>
    <h1 class="hero__title display" data-split>${lines(a.title)}</h1>
  </section>
  <section class="manifesto" data-theme="dark">
    <p class="manifesto__text" data-split>${esc(a.intro)}</p>
  </section>
  <section class="timeline" data-theme="light">
    <p class="label">${esc(a.timelineLabel)}</p>
    <ul class="timeline__list">
      ${a.timeline.map((t) => `
        <li class="row">
          <span class="row__period">${esc(t.period)}</span>
          <span class="row__role display">${esc(t.role)}</span>
          <span class="row__org">${esc(t.org)}</span>
          <span class="row__reveal" aria-hidden="true"></span>
        </li>`).join('')}
    </ul>
    <p class="label">${esc(a.languagesLabel)}</p>
    <ul class="chips">${a.languages.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
  </section>
  ${marquee(a.universe, { theme: 'violet', dir: -1 })}
  ${footer(c)}`
}
