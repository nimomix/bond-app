// tests/helpers/render.ts
// Renders a real .astro component through Astro's container API and hands back a
// queryable DOM, so tests assert on the markup a visitor actually receives.
import type { AstroComponentFactory } from 'astro/runtime/server/index.js';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { parseHTML } from 'linkedom';

export async function renderToDocument(
  Component: AstroComponentFactory,
  props: Record<string, unknown>,
): Promise<Document> {
  const container = await AstroContainer.create();
  const html = await container.renderToString(Component, { props });
  return parseHTML(html).document as unknown as Document;
}

/** Number of times `needle` occurs in `haystack`. */
export function countOccurrences(haystack: string, needle: string): number {
  let count = 0;
  let index = haystack.indexOf(needle);
  while (index !== -1) {
    count += 1;
    index = haystack.indexOf(needle, index + needle.length);
  }
  return count;
}
