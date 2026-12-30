import { config } from "dotenv";
import { defineConfig, devices } from "@playwright/test";

config({ path: ".env.local" });

// E2E_PORT lets a second checkout (git worktree) run its own dev server next to one already on 3100.
const PORT = Number(process.env.E2E_PORT ?? 3100);

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    // The cookie banner would sit over public pages; analytics.spec.ts clears this to test it.
    storageState: { cookies: [], origins: [{ origin: `http://localhost:${PORT}`, localStorage: [{ name: "cookie-consent", value: "denied" }] }] },
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  // Real local database and dev server: E2E tests never mock.
  webServer: {
    command: `npx next dev -p ${PORT}`,
    port: PORT,
    reuseExistingServer: true,
    timeout: 120_000,
    // Fake ids so the trackers render; analytics.spec.ts intercepts their hosts.
    env: { NEXT_PUBLIC_GA_ID: "G-E2ETEST000", NEXT_PUBLIC_CLARITY_ID: "e2etest000", NEXT_PUBLIC_CF_BEACON_TOKEN: "e2e-token" },
  },
});
