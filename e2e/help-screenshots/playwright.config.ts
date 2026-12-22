import { defineConfig } from '@playwright/test';

const port = Number(process.env['GHS_CLIENT_PORT'] || 4321);

export default defineConfig({
  testDir: '.',
  outputDir: '../../test-results',
  workers: 1,
  timeout: 120_000,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${port}`,
    channel: process.env['GHS_BROWSER_CHANNEL'] || 'chromium',
    headless: true,
    actionTimeout: 10_000,
    viewport: { width: 1280, height: 900 },
    deviceScaleFactor: 2,
    colorScheme: 'light',
    launchOptions: { args: ['--mute-audio'] }
  },
  webServer: {
    command: `node ./scripts/build-data.js && npx ng serve --port ${port}`,
    cwd: '../..',
    url: `http://localhost:${port}`,
    timeout: 300_000,
    reuseExistingServer: !process.env['CI'],
    stdout: 'ignore',
    stderr: 'pipe'
  }
});
