import { defineConfig } from '@playwright/test'
import { existsSync } from 'node:fs'
const chrome = process.env['PROGRAMFILES'] + '/Google/Chrome/Application/chrome.exe'
const port = process.env.ASPIRASILENS_TEST_PORT ?? '5199'
const baseURL = 'http://localhost:' + port
export default defineConfig({
  testDir: '.',
  testMatch: '**/*.spec.ts',
  testIgnore: ['**/node_modules/**', '**/dist/**'],
  timeout: 45000,
  fullyParallel: false,
  workers: 2,
  reporter: 'list',
  use: {
    baseURL,
    browserName: 'chromium',
    launchOptions: { ...(existsSync(chrome) ? { executablePath: chrome } : {}) },
    viewport: { width: 1440, height: 960 },
    reducedMotion: 'reduce',
  },
  webServer: {
    command: 'npm run dev -- --strictPort --port ' + port,
    url: baseURL,
    reuseExistingServer: false,
    env: {
      VITE_SUPABASE_URL: 'https://aspirasilens-test.invalid',
      VITE_ASPIRASI_UJI_URL: 'https://aspirasilens-test.invalid',
      VITE_ASPIRASI_UJI_PUBLISHABLE_KEY: 'sb_publishable_fixture_only',
      VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_fixture_only',
    },
    timeout: 40000,
  },
})
