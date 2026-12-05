import { defineConfig } from '@playwright/test'

// Сквозные тесты сами поднимают отдельный стек (docker-compose.e2e.yml, сайт на http://localhost:8082)
// со своей базой и удаляют его после прогона. Основной стек и его база не затрагиваются
export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  workers: 1,
  globalSetup: './e2e/global-setup.ts',
  globalTeardown: './e2e/global-teardown.ts',
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:8082',
    locale: 'ru-RU',
  },
})
