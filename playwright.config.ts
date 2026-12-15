import { defineConfig, devices } from "@playwright/test";
import { API_URL } from "./e2e/helpers";

// Uncommon ports, so the suite does not collide with a dev server of this or another project.
const PORT = 3217;

// The tests run against a production build of the app, talking to its own instance of the mock API.
export default defineConfig({
  testDir: "./e2e",
  // The tests share one bank, and each starts by putting it back to the demo data: one at a time.
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "on-first-retry",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    // The accessibility rules audit the markup, which is the same in every browser, so they run in Chromium only:
    // axe cannot open its helper page in WebKit, and reports the internals of the MUI grid in Firefox.
    { name: "firefox", use: { ...devices["Desktop Firefox"] }, testIgnore: "accessibility.spec.ts" },
    { name: "webkit", use: { ...devices["Desktop Safari"] }, testIgnore: "accessibility.spec.ts" },
  ],
  webServer: [
    {
      command: "npx tsx mock-api/main.ts",
      env: { MOCK_API_PORT: new URL(API_URL).port, MOCK_API_ALLOW_RESET: "1" },
      url: `${API_URL}/accounts`,
      reuseExistingServer: false,
    },
    {
      command: `npm run build && npx next start -p ${PORT}`,
      env: { BANK_API_URL: API_URL },
      url: `http://localhost:${PORT}`,
      // Always a fresh build: a server left running would serve an older one.
      reuseExistingServer: false,
      timeout: 180_000,
    },
  ],
});
