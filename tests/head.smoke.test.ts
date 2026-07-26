import { describe, expect, it } from 'vitest';
import { distFileExists, loadHead } from './helpers/head';

describe('build output smoke test', () => {
  it('produces dist/index.html with a non-empty <title>', () => {
    expect(distFileExists('index.html')).toBe(true);

    const head = loadHead('index.html');
    expect(head.title).toBeTruthy();
    expect(head.title?.trim().length).toBeGreaterThan(0);
  });
});
