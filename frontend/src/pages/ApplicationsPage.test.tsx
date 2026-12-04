import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { application, participant } from '../test/fixtures'
import { renderApp } from '../test/render'
import { server } from '../test/server'
import ApplicationsPage from './ApplicationsPage'

function login() {
  server.use(http.get('*/api/auth/me', () => HttpResponse.json(participant)))
}

describe('ApplicationsPage', () => {
  it('показывает список заявок', async () => {
    login()
    server.use(http.get('*/api/applications', () => HttpResponse.json([application()])))
    renderApp(<ApplicationsPage />)

    expect(await screen.findByText('Математическая модель насоса')).toBeInTheDocument()
  })

  it('при отсутствии заявок показывает сообщение', async () => {
    login()
    server.use(http.get('*/api/applications', () => HttpResponse.json([])))
    renderApp(<ApplicationsPage />)

    expect(await screen.findByText('Заявок пока нет.')).toBeInTheDocument()
  })

  it('поиск уходит на сервер через 500 мс и при пустом результате пишет «Ничего не найдено»', async () => {
    login()
    const queries: (string | null)[] = []
    server.use(
      http.get('*/api/applications', ({ request }) => {
        const q = new URL(request.url).searchParams.get('q')
        queries.push(q)
        return HttpResponse.json(q ? [] : [application()])
      }),
    )
    renderApp(<ApplicationsPage />)
    await screen.findByText('Математическая модель насоса')

    await userEvent.type(screen.getByLabelText('Поиск'), 'zzz')
    expect(queries).toEqual([null]) // сразу после ввода новый запрос ещё не ушёл

    expect(await screen.findByText('Ничего не найдено', {}, { timeout: 3000 })).toBeInTheDocument()
    expect(queries.at(-1)).toBe('zzz')
  })

  it('сортировка передаётся на сервер', async () => {
    login()
    const sorts: string[] = []
    server.use(
      http.get('*/api/applications', ({ request }) => {
        sorts.push(new URL(request.url).searchParams.get('sortBy') ?? '')
        return HttpResponse.json([application()])
      }),
    )
    renderApp(<ApplicationsPage />)
    await screen.findByText('Математическая модель насоса')

    await userEvent.selectOptions(screen.getByRole('combobox'), 'title')
    await waitFor(() => expect(sorts).toContain('title'))
  })

  it('отзыв требует подтверждения: отмена ничего не отправляет, подтверждение отзывает', async () => {
    login()
    let withdrawn = false
    server.use(
      http.get('*/api/applications', () =>
        HttpResponse.json([application({ status: withdrawn ? 'WITHDRAWN' : 'SUBMITTED' })]),
      ),
      http.post('*/api/applications/10/withdraw', () => {
        withdrawn = true
        return HttpResponse.json(application({ status: 'WITHDRAWN' }))
      }),
    )
    renderApp(<ApplicationsPage />)

    await userEvent.click(await screen.findByRole('button', { name: 'Отозвать заявку 10' }))
    const dialog = screen.getByRole('dialog')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Отмена' }))
    expect(withdrawn).toBe(false)

    await userEvent.click(screen.getByRole('button', { name: 'Отозвать заявку 10' }))
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Отозвать' }))

    await waitFor(() => expect(withdrawn).toBe(true))
    expect(await screen.findByText('Отозвана')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('чужую заявку (соавтор) нельзя изменить или отозвать', async () => {
    login()
    server.use(http.get('*/api/applications', () => HttpResponse.json([application({ submitterId: 99 })])))
    renderApp(<ApplicationsPage />)

    await screen.findByText('Математическая модель насоса')
    expect(screen.queryByRole('button', { name: /Отозвать заявку/ })).not.toBeInTheDocument()
  })

    it('название работы и «Посмотреть» ведут на страницу заявки, «Изменить» в списке нет', async () => {
    login()
    server.use(http.get('*/api/applications', () => HttpResponse.json([application()])))
    renderApp(<ApplicationsPage />)

    expect(await screen.findByRole('link', { name: 'Математическая модель насоса' })).toHaveAttribute(
      'href',
      '/applications/10',
    )
    expect(screen.getByRole('link', { name: 'Посмотреть заявку 10' })).toHaveAttribute('href', '/applications/10')
    expect(screen.queryByRole('link', { name: /Изменить/ })).not.toBeInTheDocument()
  })

  it('соавтор может посмотреть чужую заявку', async () => {
    login()
    server.use(http.get('*/api/applications', () => HttpResponse.json([application({ submitterId: 99 })])))
    renderApp(<ApplicationsPage />)

    expect(await screen.findByRole('link', { name: 'Посмотреть заявку 10' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Отозвать заявку/ })).not.toBeInTheDocument()
  })

  it('отозванную заявку можно посмотреть, но нельзя отозвать ещё раз', async () => {
    login()
    server.use(http.get('*/api/applications', () => HttpResponse.json([application({ status: 'WITHDRAWN' })])))
    renderApp(<ApplicationsPage />)

    expect(await screen.findByRole('link', { name: 'Посмотреть заявку 10' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Отозвать заявку/ })).not.toBeInTheDocument()
  })
})
