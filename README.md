# Riyan Portfolio · LITE Design

Site vitrine 100 % front, direction artistique « Nuit acide ». Démo de mes capacités : WebGL, animations au scroll, transitions de page, contenu entièrement piloté par un fichier JSON.

## Stack

- [Vite](https://vite.dev) en JavaScript vanilla, sans framework
- [GSAP](https://gsap.com) (ScrollTrigger, SplitText) pour les animations
- [Lenis](https://lenis.darkroom.engineering) pour le scroll fluide
- [Three.js](https://threejs.org) pour le blob du hero (shader de bruit simplex)
- Polices Unbounded et Mona Sans, auto-hébergées via Fontsource

## Effets

- Scène WebGL unique derrière tout le site : shader de fond vivant (bruit déformé, halo qui suit la souris) et blob qui voyage de section en section
- Blob : fil de fer révélé au survol, filtre posterisé au scroll, couleur d'accent différente par projet
- Mode disco (bouton ✦ de la nav) : boule à facettes, fond et accents qui cyclent, marquees accélérés
- Titres qui remplissent la largeur (taille calculée, 2 lignes équilibrées si le titre est long)
- Transitions de page avec rideau animé
- Texte révélé ligne par ligne, mots qui s'allument au scroll, lettres qui roulent au survol, lignes en arc
- Marquees dont la vitesse et le sens suivent le scroll
- Section épinglée qui défile à l'horizontale
- Cartes : visuel au repos, parallaxe, ellipse de couleur et second visuel au survol
- Chiffres qui comptent, image qui suit le curseur, curseur personnalisé, horloge de Toulouse en direct
- Navigation qui prend le thème de la section visible et se cache quand on descend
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
src/fx/stage.js       scène WebGL (fond, blob, disco)
src/fx/fit.js         titres adaptatifs
src/fx/cursor.js      curseur personnalisé
src/style.css         tokens et styles
```

Effets inspirés de l'étude de sites primés. Code et contenu originaux. Visuel Shippingbo Intelligence © Shippingbo.
