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

## Analytics

The site uses [GoatCounter](https://www.goatcounter.com/) — free, cookieless, no
consent banner required. It's **off by default**: no script loads and no requests
are made unless a GoatCounter code is provided at build time.

To enable it:

1. Create a free account at goatcounter.com and note your code (the `<code>` in
   `https://<code>.goatcounter.com`).
2. In GitHub → Settings → Secrets and variables → Actions → **Variables**, add a
   repository variable `GOATCOUNTER_CODE` with that value. The deploy workflow
   passes it to the build as `PUBLIC_GOATCOUNTER_CODE`.
3. Locally, run `PUBLIC_GOATCOUNTER_CODE=<code> npm run build` to test.

The three primary CTAs are instrumented as GoatCounter events so you can measure
demand and platform preference:

| Event path      | Fires when the visitor clicks |
| --------------- | ----------------------------- |
| `cta-appstore`  | the App Store button          |
| `cta-googleplay`| the Google Play button        |
| `cta-notify`    | the "Email us" notify link    |

## License

© 2026 Bond.
