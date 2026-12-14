import { defineConfig, devices } from '@playwright/test';

/**
 * Mobile e2e against the dev server with mocked API (VITE_API_MOCKING defaults to true).
 * Sign-in uses Clerk's dev-instance test email and code (see e2e/auth.setup.ts), so
 * `.env.local` must hold the publishable key. Run: `pnpm e2e`.
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'retain-on-failure',
    ...devices['Pixel 7'],
    viewport: { width: 375, height: 812 },
  },
  projects: [
    { name: 'setup', testMatch: /auth\.setup\.ts/ },
    {
      name: 'mobile',
      testIgnore: /auth\.setup\.ts/,
      dependencies: ['setup'],
      use: { storageState: 'e2e/.auth/state.json' },
    },
  ],
  webServer: {
    command: 'pnpm dev',
    url: 'http://localhost:5173',
    reuseExistingServer: true,
    timeout: 60_000,
  },
});
