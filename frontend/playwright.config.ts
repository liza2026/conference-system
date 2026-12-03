import { defineConfig } from '@playwright/test'

// Сквозные тесты идут по запущенному стеку: docker compose up -d --build (сайт на http://localhost:8081).
export default defineConfig({
  testDir: './e2e',
  workers: 1,
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:8081',
    locale: 'ru-RU',
  },
  timeout: 15_000,
  expect: { timeout: 5_000 },
})
