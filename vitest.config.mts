import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// Dates are displayed in UTC wherever the code runs: the tests run far from it to prove that.
process.env.TZ = "Pacific/Auckland";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.test.{ts,tsx}", "mock-api/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}", "mock-api/**/*.ts"],
      // Route files only wire a component to a URL: the end-to-end tests cover them.
      // The HTTP listener of the mock API only reads requests into `api.ts`, which is tested.
      exclude: ["src/test/**", "**/*.test.{ts,tsx}", "src/app/**", "mock-api/main.ts"],
      thresholds: { statements: 90, branches: 90, functions: 90, lines: 90 },
    },
  },
});
