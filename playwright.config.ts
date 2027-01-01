import { existsSync } from 'node:fs';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig, devices } from '@playwright/test';

// Use the project's own browsers when present, so no terminal setup is needed.
// An explicit PLAYWRIGHT_BROWSERS_PATH still wins. See docs/TESTING.md.
const localBrowsers = fileURLToPath(
  new URL('./.playwright-browsers', import.meta.url),
);
if (existsSync(localBrowsers)) {
  process.env.PLAYWRIGHT_BROWSERS_PATH ??= localBrowsers;
}

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:4321',
    // The suite reads the Spanish texts; i18n.spec.ts covers English.
    locale: 'es-ES',
    trace: 'on-first-retry',
    ...devices['Desktop Chrome'],
  },
  webServer: [
    {
      command: `${npm} run dev -- --host 127.0.0.1`,
      url: 'http://127.0.0.1:4321',
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
    // The production build with the staging headers, for the PWA tests.
    {
      command: `${npm} run build && node scripts/serve-dist.mjs 4322`,
      url: 'http://127.0.0.1:4322',
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
});
