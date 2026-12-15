import { readFileSync } from 'node:fs';

/**
 * The CLI's own version, read from the package.json that ships with it.
 * Both the source (src/version.ts) and the bundle (dist/index.js) sit one
 * folder below package.json, so the same relative path works for both.
 */
export function readCliVersion(): string {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as {
    version: string;
  };
  return pkg.version;
}
