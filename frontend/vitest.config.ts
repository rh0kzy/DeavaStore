import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  test: {
    // Files needing a DOM opt in with `// @vitest-environment jsdom` at the top.
    environment: "node",
    // Without globals, Testing Library's automatic afterEach cleanup is not
    // registered, so DOM nodes accumulate between renders within a file.
    setupFiles: ["./vitest.setup.ts"],
    coverage: {
      provider: "v8",
      reporter: ["text", "json-summary"],
      include: ["src/**/*.{ts,tsx}"],
      exclude: ["src/**/*.test.{ts,tsx}", "src/**/*.d.ts", "src/app/layout.tsx"],
      // Baseline after the QA hardening pass: raise these as more files gain tests.
      thresholds: {
        lines: 38,
        functions: 32,
        branches: 32,
        statements: 37,
      },
    },
  },
});
