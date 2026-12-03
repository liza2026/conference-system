import { ApiError } from './ApiError'

const CSRF_COOKIE = 'XSRF-TOKEN'
const CSRF_HEADER = 'X-XSRF-TOKEN'

let onUnauthorized: (() => void) | null = null

/** AuthProvider регистрирует здесь действие на случай 401 (токен истёк). */
export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler
}

function readCookie(name: string): string | null {
  const prefix = `${name}=`
  const part = document.cookie.split('; ').find((c) => c.startsWith(prefix))
  return part ? decodeURIComponent(part.slice(prefix.length)) : null
}

/**
 * JWT лежит в HttpOnly-cookie, поэтому JavaScript его не видит и не хранит (защита от XSS).
 * Для защиты от XSRF каждый запрос, меняющий данные, несёт заголовок со значением cookie XSRF-TOKEN.
 */
async function ensureCsrfToken(): Promise<string | null> {
  if (!readCookie(CSRF_COOKIE)) {
    await fetch('/api/auth/csrf', { credentials: 'same-origin' })
  }
  return readCookie(CSRF_COOKIE)
}

const DEFAULT_MESSAGES: Record<number, string> = {
  401: 'Необходимо войти в систему.',
  403: 'У вас нет доступа к этому действию.',
  404: 'Запрашиваемый ресурс не найден.',
  500: 'Внутренняя ошибка сервера. Попробуйте позже.',
}

async function toApiError(response: Response): Promise<ApiError> {
  let message = DEFAULT_MESSAGES[response.status] ?? 'Не удалось выполнить запрос. Попробуйте позже.'
  let fieldErrors: Record<string, string> = {}

  try {
    const problem = await response.json()
    if (problem.detail) message = problem.detail
    if (problem.errors) fieldErrors = problem.errors
  } catch {
    // Тело ответа не JSON.
  }
  return new ApiError(message, response.status, fieldErrors)
}

interface Options {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: unknown
}

export async function http<T>(path: string, { method = 'GET', body }: Options = {}): Promise<T> {
  const headers: Record<string, string> = {}

  if (method !== 'GET') {
    const token = await ensureCsrfToken()
    if (token) headers[CSRF_HEADER] = token
  }
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  const response = await fetch(path, {
    method,
    headers,
    credentials: 'same-origin',
    body: body === undefined ? undefined : JSON.stringify(body),
  })

  if (!response.ok) {
    const error = await toApiError(response)
    const isAuthRequest = path === '/api/auth/login' || path === '/api/auth/me'
    if (error.status === 401 && !isAuthRequest) onUnauthorized?.()
    throw error
  }

  if (response.status === 204) return undefined as T
  return response.json() as Promise<T>
}
