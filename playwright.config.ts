import { defineConfig, devices } from '@playwright/test';

/** `KOLOM_ALL_BROWSERS=1` adds Firefox and WebKit, as CI does. */
const all = Boolean(process.env.KOLOM_ALL_BROWSERS);
/** A Chromium that is already on the machine, instead of the one Playwright downloads. */
const executablePath = process.env.KOLOM_CHROMIUM;
const chromium = { launchOptions: executablePath ? { executablePath } : {} };

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: 'http://localhost:5173', trace: 'retain-on-failure' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], ...chromium } },
    { name: 'mobile', use: { ...devices['Pixel 5'], ...chromium } },
    ...(all
      ? [
          { name: 'firefox', use: devices['Desktop Firefox'] },
          { name: 'webkit', use: devices['Desktop Safari'] },
        ]
      : []),
  ],
  webServer: {
    // The built app, against the built stylesheets.
    command:
      'pnpm --filter @kolom-editor/themes build && pnpm --filter @kolom-editor/playground build && pnpm --filter @kolom-editor/playground preview',
    url: 'http://localhost:5173',
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
