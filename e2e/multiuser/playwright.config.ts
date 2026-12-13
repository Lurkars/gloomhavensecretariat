import { defineConfig } from '@playwright/test';
import { CLIENT_PORT, CLIENT_RELEASE, RELEASE_CLIENT_PORT, RELEASE_SERVER_PORT, SERVER_PORT, SERVER_RELEASE } from './env';

const reuse = !process.env['CI'];

export default defineConfig({
  testDir: '.',
  outputDir: '../../test-results',
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 5_000 },
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${CLIENT_PORT}`,
    channel: process.env['GHS_BROWSER_CHANNEL'] || 'chromium',
    headless: true,
    launchOptions: { args: ['--mute-audio'] },
    trace: 'retain-on-failure'
  },
  webServer: [
    {
      command: `bash e2e/multiuser/start-server.sh ${SERVER_PORT}`,
      cwd: '../..',
      url: `http://localhost:${SERVER_PORT}/game`,
      timeout: 120_000,
      reuseExistingServer: reuse,
      stdout: 'ignore',
      stderr: 'pipe'
    },
    {
      command: `bash e2e/multiuser/start-server.sh ${RELEASE_SERVER_PORT} ${SERVER_RELEASE}`,
      cwd: '../..',
      url: `http://localhost:${RELEASE_SERVER_PORT}/game`,
      timeout: 120_000,
      reuseExistingServer: reuse,
      stdout: 'ignore',
      stderr: 'pipe'
    },
    {
      command: `node ./scripts/build-data.js && npx ng serve --port ${CLIENT_PORT}`,
      cwd: '../..',
      url: `http://localhost:${CLIENT_PORT}`,
      timeout: 300_000,
      reuseExistingServer: reuse,
      stdout: 'ignore',
      stderr: 'pipe'
    },
    {
      command: `bash e2e/multiuser/start-release-client.sh ${RELEASE_CLIENT_PORT} ${CLIENT_RELEASE}`,
      cwd: '../..',
      url: `http://localhost:${RELEASE_CLIENT_PORT}`,
      // the first run downloads the release (~280 MB)
      timeout: 600_000,
      reuseExistingServer: reuse,
      stdout: 'ignore',
      stderr: 'ignore'
    }
  ]
});
