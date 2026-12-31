/**
 * scripts/check-live-commit.sh gates the deploy workflow: a green Coolify rollout
 * once served the previous build (2026-12-31). It must fail when the live app
 * reports another commit (an old image), and pass when it reports the deployed one.
 */
import { spawn } from "node:child_process";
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
function run(url: string, want: string): Promise<{ status: number | null }> {
  return new Promise((resolve) => {
    spawn("bash", [script, url, want, "2", "1"], { stdio: "ignore" }).on("close", (status) => resolve({ status }));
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
});
