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

## Waitlist form

The "Coming soon" section (`src/components/sections/ComingSoon.astro`) shows a
waitlist CTA. It reads `WAITLIST_URL` from `src/config/site.ts`:

- **`WAITLIST_URL` empty (default):** the CTA falls back to a `mailto:` link to
  `WAITLIST_EMAIL`, so the page never ships a dead button — but no structured
  signups are collected.
- **`WAITLIST_URL` set:** the CTA links to the hosted form and opens in a new tab.

To collect a real waitlist (requires a form owner's account — one-time setup):

1. Create a free form in [Tally](https://tally.so/) or Google Forms with a
   **Name** and **Email** field (Email required).
2. Publish it and copy the public share URL (e.g. `https://tally.so/r/xxxxxx`).
3. Paste it into `WAITLIST_URL` in `src/config/site.ts` and deploy.

Signups then land in the form provider's dashboard, ready to export at launch.

## Localization

The site supports English (`/en/`) and Hebrew (`/he/`). The Hebrew translation is partial in v1; the language switcher is gated behind `ENABLE_HEBREW_SWITCHER` in `src/config/site.ts` until full translation lands.

## License

© 2026 Bond.
