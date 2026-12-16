/**
 * The committed SDK reference (docs/public/sdk/reference) must be what TypeDoc
 * generates from the current source of the published packages, so the public
 * docs never describe an API the packages do not have. Regenerate with
 * `pnpm docs:sdk` and commit the result.
 */
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";
import { Application } from "typedoc";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const COMMITTED_DIR = join(ROOT, "docs/public/sdk/reference");

describe("generated SDK reference", () => {
  const out = mkdtempSync(join(tmpdir(), "analytics-sdk-reference-"));
  afterAll(() => rmSync(out, { recursive: true, force: true }));

  it("matches docs/public/sdk/reference (regenerate with `pnpm docs:sdk`)", async () => {
    const cwd = process.cwd();
    process.chdir(ROOT);
    try {
      const app = await Application.bootstrapWithPlugins({
        options: join(ROOT, "typedoc.json"),
        out,
        logLevel: "Error",
      });
      const project = await app.convert();
      expect(project, "TypeDoc could not convert the packages").toBeDefined();
      await app.generateOutputs(project!);
    } finally {
      process.chdir(cwd);
    }
    const files = (dir: string) =>
      readdirSync(dir, { recursive: true, encoding: "utf8" }).sort();
    expect(
      files(COMMITTED_DIR),
      "generated files differ: run `pnpm docs:sdk` and commit",
    ).toEqual(files(out));
    for (const file of files(out).filter((f) => f.endsWith(".md"))) {
      const generated = readFileSync(join(out, file), "utf8");
      expect(
        readFileSync(join(COMMITTED_DIR, file), "utf8"),
        `docs/public/sdk/reference/${file} is out of date: run \`pnpm docs:sdk\` and commit it`,
      ).toBe(generated);
      // Public page hygiene: no long dashes, no internal plan shorthand.
      expect(generated, file).not.toMatch(/[\u2013\u2014]/);
      expect(generated, file).not.toMatch(/\bWS-[A-Z]\b/);
    }
  }, 120_000);
});
