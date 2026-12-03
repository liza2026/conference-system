import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeAll } from 'vitest'
import { server } from './server'

// В Node fetch не понимает относительные адреса ("/api/..."): подставляем адрес сайта.
const realFetch = globalThis.fetch
globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) =>
  typeof input === 'string' && input.startsWith('/')
    ? realFetch(new URL(input, 'http://localhost').toString(), init)
    : realFetch(input, init)) as typeof fetch

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
afterEach(() => {
  server.resetHandlers()
  cleanup()
  document.cookie = 'XSRF-TOKEN=test-token'
})
afterAll(() => server.close())

document.cookie = 'XSRF-TOKEN=test-token'
