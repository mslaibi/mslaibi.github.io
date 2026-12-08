# mslaibi.github.io

Personal portfolio for Mohammad Slaibi, AI engineer and web developer in Windsor, Ontario. Built with React, TypeScript and Vite, prerendered to static HTML and hosted on GitHub Pages.

## Requirements

- Node.js 22 (Vite 8 needs 20.19 or newer)
- npm

## Run locally

```bash
npm install
```

```bash
npm run dev
```

The site opens at http://localhost:5173. Edits to content files reload instantly.

## Build

```bash
npm run build
```

This type-checks, builds the client bundle, builds a server bundle, and prerenders every route to static HTML in `dist/`, along with `404.html` and `sitemap.xml`. Preview the result with:

```bash
npm run preview
```

## Test

| Command | What it does |
| --- | --- |
| `npm test` | Unit tests for the contact form logic and every demo engine (Vitest) |
| `npm run smoke` | Browser checks against the built site: navigation, focus, filters, mobile menu, contact flow and one real interaction per demo |
| `npm run qa` | Loads every route at eight viewport sizes, reports horizontal overflow, clipped text, off-screen controls, console errors and broken internal links, and saves full-page screenshots to `.qa/screens/` |

`smoke` and `qa` need a build first and use Playwright with Chromium. If Playwright is not installed, run `npm i -D playwright` and `npx playwright install chromium`.

## Deploy

Deployment runs from `.github/workflows/deploy.yml` on every push to `main`, or by hand from the Actions tab. It installs dependencies, runs the unit tests, builds, and publishes `dist/` to GitHub Pages.

One-time setup: in the repository on GitHub, open **Settings → Pages** and set **Source** to **GitHub Actions**.

## Where things live

| To change | Edit |
| --- | --- |
| Name, title, location, availability | `src/content/site.ts` (`person`) |
| Email, GitHub, social links | `src/content/site.ts` (`contact`, `socials`) |
| Services, packages, process, FAQ, form options | `src/content/services.ts` |
| Biography, interests, skills | `src/content/about.ts` |
| Projects | `src/content/projects.ts` |
| Portrait | `npm run portrait` (see below) |
| Colours, type scale, spacing | `src/styles/global.css` (custom properties at the top) |

### Change contact details

Edit `contact` in `src/content/site.ts`. The footer, the closing call to action at the end of most pages, the contact page and the prepared email all read it from here, so this is the only place to change it. Send a test inquiry from the contact page afterwards to confirm it arrives.

### Publish a social link

Social links are configured but hidden until approved. In `src/content/site.ts`, fill in `handle` and `url` for the link and set `published: true`. Only entries with `published: true` and a handle appear on the site.

### Update services

Each discipline in `disciplines` has a name, a one-line summary and a list of offerings. Add, remove or reword entries there; the services page and the home page update together. Packages, process steps, FAQs, budgets and timelines are in the same file.

### Replace or add the portrait

```bash
npm run portrait -- /path/to/photo.jpg
```

The script auto-rotates the photo, crops it to 4:5, writes 600 and 1200 pixel AVIF, WebP and JPEG versions to `public/images/`, strips all metadata (EXIF, GPS, XMP, IPTC and colour profiles) and checks that none remains, then turns the portrait on in `src/content/portrait.json`. If the face sits high or low in the frame, add a crop focus: `top`, `bottom`, `left`, `right`, `centre` or `attention`.

Keep the original photo outside this repository. To remove the portrait, set `"available": false` in `src/content/portrait.json` and delete `public/images/portrait-*`.

### Add a project

1. Add an entry to `projects` in `src/content/projects.ts`. The slug becomes the URL (`/work/<slug>`), and the page, sitemap and filters pick it up automatically. Set `featured: true` to show it as a large block on the home page.
2. For a live demo, create a folder in `src/demos/` with a default-exported component, register it in `src/demos/registry.ts` under the same slug, and set `hasDemo: true`. Demos load on demand, so they do not slow down other pages.
3. Add the slug to the `demos` list in `scripts/capture-screenshots.mjs`, build, then run `npm run screenshots` to capture the preview image from the real demo. Set `image` to the slug.
4. Set `data` and `dataNote` honestly: `simulated` for generated data, `local` for data that stays in the browser, `none` otherwise.

### Regenerate brand assets

```bash
npm run brand
```

Renders the favicon set, app icons, web manifest and the social sharing image (`public/og.jpg`) from the site typeface.

## Project structure

```
src/
  content/      Site copy and data, edited by hand
  pages/        One component per route
  components/   Shared layout pieces
  demos/        The eight live demos, each with its own logic and tests
  lib/          Small hooks and the contact form logic
  router.tsx    History API router with view transitions and scroll restoration
  routes.ts     Route matching and per-page metadata
scripts/        Prerendering, screenshots, portrait, brand assets, QA
public/         Fonts, images, icons and other static files
```

## Credits

Typeface: Mona Sans by GitHub, licensed under the SIL Open Font License (`public/fonts/LICENSE-mona-sans.txt`).
