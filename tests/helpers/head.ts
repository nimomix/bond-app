import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { parseHTML } from 'linkedom';

const DIST_DIR = join(process.cwd(), 'dist');

/** Paths are relative to dist/, e.g. "index.html", "en/index.html", "404.html". */
export function distPath(relativePath: string): string {
  return join(DIST_DIR, relativePath);
}

export function distFileExists(relativePath: string): boolean {
  return existsSync(distPath(relativePath));
}

export interface PageHead {
  document: Document;
  title: string | null;
  metaByName(name: string): string | null;
  metaByProperty(property: string): string | null;
  linkByRel(rel: string): string | null;
}

/** Loads a built page from dist/ and exposes its <head> for assertions. */
export function loadHead(relativePath: string): PageHead {
  const html = readFileSync(distPath(relativePath), 'utf-8');
  const { document } = parseHTML(html);

  return {
    document,
    title: document.querySelector('head > title')?.textContent ?? null,
    metaByName(name: string) {
      return document.querySelector(`head > meta[name="${name}"]`)?.getAttribute('content') ?? null;
    },
    metaByProperty(property: string) {
      return document.querySelector(`head > meta[property="${property}"]`)?.getAttribute('content') ?? null;
    },
    linkByRel(rel: string) {
      return document.querySelector(`head > link[rel="${rel}"]`)?.getAttribute('href') ?? null;
    },
  };
}
