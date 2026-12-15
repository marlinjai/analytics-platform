import { mkdtempSync, readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { writeSkillFile } from '../skill-file.js';

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'lumitra-skill-'));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe('writeSkillFile', () => {
  it('creates the file and its folder', () => {
    const path = join(dir, 'skills', 'lumitra.md');
    expect(writeSkillFile(path, 'new')).toBe('created');
    expect(readFileSync(path, 'utf-8')).toBe('new');
  });

  it('replaces an outdated copy and keeps it as .bak', () => {
    const path = join(dir, 'lumitra.md');
    writeFileSync(path, 'old skill using the project key');
    expect(writeSkillFile(path, 'new')).toBe('updated');
    expect(readFileSync(path, 'utf-8')).toBe('new');
    expect(readFileSync(`${path}.bak`, 'utf-8')).toBe('old skill using the project key');
  });

  it('leaves an up-to-date copy alone', () => {
    const path = join(dir, 'lumitra.md');
    writeFileSync(path, 'same');
    expect(writeSkillFile(path, 'same')).toBe('unchanged');
    expect(existsSync(`${path}.bak`)).toBe(false);
  });
});
