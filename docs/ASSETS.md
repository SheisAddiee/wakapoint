# Static asset manifest

All landing and workspace images live under `public/images/` and are served from `/images/...`.
The Vite config checks `REQUIRED_PUBLIC_ASSETS` at startup/build; a missing required file fails
`npm run dev` and `npm run build` with a named error instead of rendering a blank section.

| File | Used by | Required |
| --- | --- | --- |
| `public/images/desktop-hero.jpg` | `src/landing.css` `.landing-hero::before` (light + dark, desktop) | Yes |
| `public/images/mobile-hero.jpg` | `src/landing.css` `.landing-hero::before` (light + dark, `max-width` mobile query) | Yes |
| `public/images/resolver-workspace.jpg` | Landing page product preview | Yes |
| `public/images/batch-studio.jpg` | Landing page batch preview | Yes |
| `public/images/postcode-bridge.svg` | Landing page postcode workflow illustration | Yes |
| `public/images/nigeria-boundary-sources.json` | Source metadata for generated state map outlines | No (provenance) |

Rules:

- Do not place runtime/css-referenced images in `src/`. Vite rewrites CSS `url()` only when the
  referenced file is present at build time; a relative path to a deleted/never-committed file
  silently fails at runtime. `public/images/` is the single source of truth.
- Reference public files with root-absolute paths (`/images/desktop-hero.jpg`) from CSS and JSX.
- When adding a new required image, add it to `REQUIRED_PUBLIC_ASSETS` in `vite.config.ts` and
  to this table.
