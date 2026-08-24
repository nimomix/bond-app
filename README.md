# Bond — Marketing Website

The public marketing site for the Bond app.

**Live:** https://nimomix.github.io/bond-app/

## Stack

- [Astro](https://astro.build/) static site generator
- TypeScript
- Plain CSS with custom properties (design tokens ported from the iOS app)
- [Lucide](https://lucide.dev/) for icons
- Deployed to GitHub Pages via GitHub Actions

## Local dev

```bash
npm install
npm run dev      # http://localhost:4321/bond-app/
npm run build    # outputs dist/
```

## Tests

```bash
npm test         # builds, then smoke-tests dist/
```

`tests/build-output.test.js` runs against the built output: it asserts every route and
the sitemap were emitted, that each internal `href`/`src` resolves to a real file in
`dist/` (catches base-path drift), that `<html lang>`/`dir` and the canonical/hreflang
tags are correct per locale, and that the home page's JSON-LD block parses. CI runs it
after `npm run build`.

## Localization

The site supports English (`/en/`) and Hebrew (`/he/`). The Hebrew translation is partial in v1; the language switcher is gated behind `ENABLE_HEBREW_SWITCHER` in `src/config/site.ts` until full translation lands.

## License

© 2026 Bond.
