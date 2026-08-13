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

## Localization

The site supports English (`/en/`) and Hebrew (`/he/`). The Hebrew translation is still placeholder (`TBD`) in v1, so everything Hebrew is gated behind `ENABLE_HEBREW` in `src/config/site.ts`: no language switcher, no locale-sniffing redirect from `/` to `/he/`, no `he` hreflang, no `/he/` URLs in the sitemap, and the Hebrew pages are `noindex`. The pages still build, so flipping the flag to `true` once `src/i18n/he.json` is translated turns Hebrew back on everywhere.

## License

© 2026 Bond.
