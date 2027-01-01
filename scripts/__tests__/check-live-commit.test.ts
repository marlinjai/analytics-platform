/**
 * scripts/check-live-commit.sh gates the deploy workflow: a green Coolify rollout
 * once served the previous build (2026-12-31). It must fail when the live app
 * reports another commit (an old image), and pass when it reports the deployed one.
 */
import { execFileSync, spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";

const script = fileURLToPath(new URL("../check-live-commit.sh", import.meta.url));
let server: Server | undefined;

async function live(commit: string | null): Promise<string> {
  server = createServer((_req, res) => {
    res.writeHead(200, commit === null ? {} : { "x-build-commit": commit });
    res.end("{}");
  });
  await new Promise<void>((resolve) => server!.listen(0, "127.0.0.1", resolve));
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/health`;
}

// Async spawn: the test server lives in this process, so the event loop must stay free.
function run(url: string, want: string, cwd?: string): Promise<{ status: number | null }> {
  return new Promise((resolve) => {
    spawn("bash", [script, url, want, "2", "1"], { stdio: "ignore", cwd }).on("close", (status) => resolve({ status }));
  });
}

afterEach(() => {
  server?.closeAllConnections();
  return new Promise<void>((resolve) => (server ? server.close(() => resolve()) : resolve()));
});

describe("check-live-commit.sh", () => {
  it("passes when the live app serves the deployed commit", async () => {
    expect((await run(await live("abc123"), "abc123")).status).toBe(0);
  });
  it("fails when the live app serves an older commit (old image)", async () => {
    expect((await run(await live("old999"), "abc123")).status).toBe(1);
  });
  it("fails when the live app reports no commit at all", async () => {
    expect((await run(await live(null), "abc123")).status).toBe(1);
  });
  it("counts request time against the limit when the app never answers", async () => {
    server = createServer(() => {});
    await new Promise<void>((resolve) => server!.listen(0, "127.0.0.1", resolve));
    const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/health`;
    const started = Date.now();
    expect((await run(url, "abc123")).status).toBe(1);
    expect(Date.now() - started).toBeLessThan(5000);
  });

  describe("overlapping deploys", () => {
    const git = (cwd: string, ...args: string[]) =>
      execFileSync("git", ["-c", "user.email=t@t", "-c", "user.name=t", ...args], { cwd, encoding: "utf8" }).trim();
    function repo() {
      const dir = mkdtempSync(join(tmpdir(), "live-commit-"));
      git(dir, "init", "-q");
      git(dir, "commit", "-q", "--allow-empty", "-m", "a");
      const a = git(dir, "rev-parse", "HEAD");
      git(dir, "commit", "-q", "--allow-empty", "-m", "b");
      const b = git(dir, "rev-parse", "HEAD");
      return { dir, a, b };
    }
    it("passes when a newer commit containing the deployed one is live", async () => {
      const { dir, a, b } = repo();
      expect((await run(await live(b), a, dir)).status).toBe(0);
    });
    it("fails when an older commit is live", async () => {
      const { dir, a, b } = repo();
      expect((await run(await live(a), b, dir)).status).toBe(1);
    });
    it("fails when the live commit is unrelated to the deployed one", async () => {
      const { dir, a } = repo();
      expect((await run(await live("f".repeat(40)), a, dir)).status).toBe(1);
    });
  });
});
