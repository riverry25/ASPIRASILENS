import { defineConfig } from '@playwright/test'
import { existsSync } from 'node:fs'
const chrome = process.env['PROGRAMFILES'] + '/Google/Chrome/Application/chrome.exe'
export default defineConfig({
  testDir: '.',
  testMatch: '**/*.spec.ts',
  testIgnore: ['**/node_modules/**', '**/dist/**'],
  timeout: 45000,
  fullyParallel: false,
  workers: 2,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:5173',
    browserName: 'chromium',
    launchOptions: { ...(existsSync(chrome) ? { executablePath: chrome } : {}) },
    viewport: { width: 1440, height: 960 },
    reducedMotion: 'reduce',
  },
  webServer: { command: 'npm run dev -- --strictPort', url: 'http://localhost:5173', reuseExistingServer: true, timeout: 40000 },
})
