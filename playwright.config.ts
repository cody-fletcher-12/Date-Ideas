import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests run against a local Postgres (DATABASE_URL in .env.local
 * or the environment). Google sign-in can't be automated, so the tests
 * create sessions directly in the database (see tests/e2e/auth.ts).
 */
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  reporter: "list",
  use: {
    baseURL: "http://localhost:3100",
    trace: "off",
    ...devices["iPhone 13"],
    browserName: "chromium",
  },
  webServer: {
    command: "npm run start -- -p 3100",
    url: "http://localhost:3100/login",
    reuseExistingServer: true,
    timeout: 120_000,
    env: { BETTER_AUTH_URL: "http://localhost:3100" },
  },
});
