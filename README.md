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

The site supports English (`/en/`) and Hebrew (`/he/`). The Hebrew translation is partial in v1; the language switcher is gated behind `ENABLE_HEBREW_SWITCHER` in `src/config/site.ts` until full translation lands.

## Testing

```bash
npx playwright install --with-deps chromium   # first time only
npm run test:e2e                              # dir="rtl"/"ltr" assertions + visual snapshots
```

`tests/rtl.spec.ts` checks that every `/he/` route renders `<html dir="rtl">` (and `/en/` renders `dir="ltr"`), and takes screenshot snapshots of full pages plus the components with RTL-specific mirroring (`BondCard`, `PhoneFrame`) to catch mirrored-layout regressions. CI only runs the `dir`/`lang` assertions (`@visual`-tagged snapshot tests are platform-sensitive); run the full suite locally on macOS before merging RTL-affecting changes. Update baselines with `npm run test:e2e:update` after an intentional layout change.

## License

© 2026 Bond.
