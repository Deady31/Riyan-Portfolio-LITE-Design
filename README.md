# Riyan Portfolio · LITE Design

Site vitrine 100 % front, direction artistique « Nuit acide ». Démo de mes capacités : WebGL, animations au scroll, transitions de page, contenu entièrement piloté par un fichier JSON.

## Stack

- [Vite](https://vite.dev) en JavaScript vanilla, sans framework
- [GSAP](https://gsap.com) (ScrollTrigger, SplitText) pour les animations
- [Lenis](https://lenis.darkroom.engineering) pour le scroll fluide
- [Three.js](https://threejs.org) pour le blob du hero (shader de bruit simplex)
- Polices Unbounded et Mona Sans, auto-hébergées via Fontsource

## Effets

- Blob 3D qui suit la souris et se déforme au scroll
- Transitions de page avec rideau animé
- Texte révélé ligne par ligne, lettres qui roulent au survol
- Marquees dont la vitesse et le sens suivent le scroll
- Section épinglée qui défile à l'horizontale
- Révélation en ellipse au survol des cartes, avec visuel en duotone
- Navigation qui prend le thème de la section visible
- `prefers-reduced-motion` respecté, fond de secours sans WebGL

## Lancer en local

```bash
npm install
npm run dev
```

## Brancher son contenu

Tout le contenu (textes, projets, liens, visuels) vit dans [`public/content.json`](public/content.json). Ajouter un objet dans `projects` crée sa carte et sa page `#/projet/<slug>`. Les images vont dans `public/media/`.

## Structure

```
public/content.json   contenu du site
public/media/         visuels des projets
src/main.js           démarrage, routes, rideau, Lenis
src/views.js          gabarits des 3 pages
src/fx/effects.js     effets GSAP
src/fx/blob.js        blob Three.js
src/style.css         tokens et styles
```

Effets inspirés de l'étude de sites primés. Code et contenu originaux. Visuel Shippingbo Intelligence © Shippingbo.
