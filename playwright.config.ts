import { defineConfig, devices } from '@playwright/test';

const PORT = 4322;
// Set E2E_BASE_URL (e.g. http://localhost:4321) to test against a dev server you already have running.
// Astro allows only one dev server per project, so this avoids having to stop yours.
const external = process.env.E2E_BASE_URL;

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: external ?? `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] }, testMatch: /navigation\.spec\.ts/ },
  ],
  webServer: external
    ? undefined
    : {
        // Fresh server per run so the in-memory rate limiter starts empty.
        command: `npx astro dev --port ${PORT}`,
        url: `http://localhost:${PORT}`,
        reuseExistingServer: false,
        timeout: 120_000,
      },
});
