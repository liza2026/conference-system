import { http as mswHttp, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { server } from '../test/server'
import { ApiError } from './ApiError'
import { http, setUnauthorizedHandler } from './http'

describe('http', () => {
  it('отправляет XSRF-токен из cookie в заголовке только для изменяющих запросов', async () => {
    const seen: Record<string, string | null> = {}
    server.use(
      mswHttp.post('*/api/x', ({ request }) => {
        seen.post = request.headers.get('X-XSRF-TOKEN')
        return HttpResponse.json({ ok: true })
      }),
      mswHttp.get('*/api/x', ({ request }) => {
        seen.get = request.headers.get('X-XSRF-TOKEN')
        return HttpResponse.json({ ok: true })
      }),
    )

    await http('/api/x', { method: 'POST', body: { a: 1 } })
    await http('/api/x')

    expect(seen.post).toBe('test-token')
    expect(seen.get).toBeNull()
  })

  it('не обращается к токену из JavaScript: заголовок Authorization не ставится', async () => {
    let auth: string | null = 'unset'
    server.use(
      mswHttp.get('*/api/x', ({ request }) => {
        auth = request.headers.get('Authorization')
        return HttpResponse.json({})
      }),
    )
    await http('/api/x')
    expect(auth).toBeNull()
  })

  it('превращает ошибку сервера в ApiError с ошибками по полям', async () => {
    server.use(
      mswHttp.post('*/api/x', () =>
        HttpResponse.json({ detail: 'Проверьте данные', errors: { title: 'Пусто' } }, { status: 400 }),
      ),
    )

    const error = await http('/api/x', { method: 'POST', body: {} }).catch((e: unknown) => e)
    expect(error).toBeInstanceOf(ApiError)
    if (!(error instanceof ApiError)) throw error
    expect(error.fieldErrors).toEqual({ title: 'Пусто' })
  })

  it('при 401 на защищённом запросе вызывает обработчик выхода', async () => {
    const handler = vi.fn()
    setUnauthorizedHandler(handler)
    server.use(mswHttp.get('*/api/x', () => new HttpResponse(null, { status: 401 })))

    await http('/api/x').catch(() => undefined)
    expect(handler).toHaveBeenCalledOnce()
    setUnauthorizedHandler(null)
  })
})
