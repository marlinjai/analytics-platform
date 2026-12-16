import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    name: "docs",
    environment: "node",
    include: ["scripts/__tests__/**/*.test.ts"],
    root: new URL("..", import.meta.url).pathname,
  },
});
