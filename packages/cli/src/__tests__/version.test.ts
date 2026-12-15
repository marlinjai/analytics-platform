import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { readCliVersion } from '../version.js';

describe('readCliVersion', () => {
  it('reports the version in package.json, not a hardcoded one', () => {
    const pkg = JSON.parse(
      readFileSync(new URL('../../package.json', import.meta.url), 'utf8'),
    ) as { version: string };
    expect(readCliVersion()).toBe(pkg.version);
  });

  it('is what --version prints', () => {
    const source = readFileSync(new URL('../index.ts', import.meta.url), 'utf8');
    expect(source).toMatch(/--version[\s\S]{0,120}log\(readCliVersion\(\)\)/);
  });
});
