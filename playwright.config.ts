import { defineConfig } from '@playwright/test'
const local = 'http://127.0.0.1:5173/'
export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.ts',
  timeout: 25000,
  workers: 1,
  use: {
    browserName: 'chromium',
    baseURL: process.env.LAB_URL || local,
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
  webServer: process.env.LAB_URL
    ? undefined
    : {
        command: 'npm run dev -- --host 127.0.0.1 --port 5173 --strictPort',
        url: local,
        reuseExistingServer: true,
      },
})
