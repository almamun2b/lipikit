import { defineConfig, devices } from '@playwright/test';

/** `LIPIKIT_ALL_BROWSERS=1` adds Firefox and WebKit, as CI does. */
const all = Boolean(process.env.LIPIKIT_ALL_BROWSERS);
/** A Chromium that is already on the machine, instead of the one Playwright downloads. */
const executablePath = process.env.LIPIKIT_CHROMIUM;
// Without font hinting, letters sit at the same pixels on every machine.
const chromium = {
  launchOptions: {
    args: ['--font-render-hinting=none'],
    ...(executablePath && { executablePath }),
  },
};

export default defineConfig({
  testDir: 'e2e',
  // One picture for every machine: the pages use a bundled font.
  snapshotPathTemplate: '{testDir}/__screenshots__/{testFileName}/{arg}{ext}',
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.01 } },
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
  // Started one after the other: the first one builds everything.
  webServer: [
    {
      command: 'pnpm build && pnpm --filter @lipikit/playground preview',
      url: 'http://localhost:5173',
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
    },
    {
      command: 'pnpm --filter @lipikit/example-next start --port 5174',
      url: 'http://localhost:5174',
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
    },
    {
      command: 'pnpm --filter @lipikit/example-custom-tools preview',
      url: 'http://localhost:5175',
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
    },
    {
      command:
        'pnpm exec turbo run build:docs --filter=@lipikit/docs && pnpm --filter @lipikit/docs serve --port 5176 --no-open',
      url: 'http://localhost:5176/lipikit/',
      reuseExistingServer: !process.env.CI,
      timeout: 400_000,
    },
  ],
});
