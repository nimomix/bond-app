/// <reference types="vitest/config" />
// vitest.config.ts
// getViteConfig wires in Astro's Vite plugins so tests can import .astro components
// and render them through the container API.
import { getViteConfig } from 'astro/config';

export default getViteConfig({
  test: {
    include: ['tests/**/*.test.ts'],
  },
});
