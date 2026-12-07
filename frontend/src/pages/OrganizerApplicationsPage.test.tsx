import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { application, organizer } from '../test/fixtures'
import { renderApp } from '../test/render'
import { server } from '../test/server'
import OrganizerApplicationsPage from './OrganizerApplicationsPage'

describe('OrganizerApplicationsPage', () => {
  it('показывает поданные, изменённые и отозванные заявки и только ссылку «Открыть» (без изменения)', async () => {
    server.use(
      http.get('*/api/auth/me', () => HttpResponse.json(organizer)),
      http.get('*/api/organizer/directions', () => HttpResponse.json([{ id: 2, name: 'Прогрессивные технологии' }])),
      http.get('*/api/organizer/applications', () =>
        HttpResponse.json([
          application({ id: 1, status: 'SUBMITTED' }),
          application({ id: 2, status: 'CHANGED' }),
          application({ id: 3, status: 'WITHDRAWN' }),
        ]),
      ),
    )
    renderApp(<OrganizerApplicationsPage />)

    expect(await screen.findByText('Подана')).toBeInTheDocument()
    expect(screen.getByText('Изменена')).toBeInTheDocument()
    expect(screen.getByText('Отозвана')).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: /Открыть заявку/ })).toHaveLength(3)
    expect(screen.queryByRole('button', { name: /Отозвать/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Изменить/ })).not.toBeInTheDocument()
  })

  it('пустой список объясняет, что заявок нет', async () => {
    server.use(
      http.get('*/api/auth/me', () => HttpResponse.json(organizer)),
      http.get('*/api/organizer/directions', () => HttpResponse.json([])),
      http.get('*/api/organizer/applications', () => HttpResponse.json([])),
    )
    renderApp(<OrganizerApplicationsPage />)
    expect(await screen.findByText('По вашим направлениям заявок пока нет.')).toBeInTheDocument()
  })
})

describe('OrganizerApplicationsPage: удаление отозванных заявок', () => {
  function setup() {
    let items = [
      application({ id: 1, status: 'SUBMITTED', title: 'Действующая' }),
      application({ id: 3, status: 'WITHDRAWN', title: 'Отозванная' }),
    ]
    const deleted: string[] = []
    server.use(
      http.get('*/api/auth/me', () => HttpResponse.json(organizer)),
      http.get('*/api/organizer/directions', () => HttpResponse.json([])),
      http.get('*/api/organizer/applications', () => HttpResponse.json(items)),
      http.delete('*/api/organizer/applications/:id', ({ params }) => {
        deleted.push(String(params.id))
        items = items.filter((a) => String(a.id) !== params.id)
        return new HttpResponse(null, { status: 204 })
      }),
    )
    renderApp(<OrganizerApplicationsPage />)
    return deleted
  }

  it('кнопка «Удалить» есть только у отозванной заявки', async () => {
    setup()

    expect(await screen.findByRole('button', { name: 'Удалить заявку 3' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Удалить заявку 1' })).not.toBeInTheDocument()
  })

  it('удаление требует подтверждения: отмена ничего не удаляет, подтверждение удаляет и обновляет список', async () => {
    const deleted = setup()

    await userEvent.click(await screen.findByRole('button', { name: 'Удалить заявку 3' }))
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Отмена' }))
    expect(deleted).toEqual([])
    expect(screen.getByText('Отозванная')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Удалить заявку 3' }))
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Удалить' }))

    await waitFor(() => expect(deleted).toEqual(['3']))
    await waitFor(() => expect(screen.queryByText('Отозванная')).not.toBeInTheDocument())
    expect(screen.getByText('Действующая')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('ошибка сервера показывается над списком', async () => {
    setup()
    server.use(
      http.delete('*/api/organizer/applications/:id', () =>
        HttpResponse.json({ detail: 'Удалить можно только отозванную заявку' }, { status: 409 }),
      ),
    )

    await userEvent.click(await screen.findByRole('button', { name: 'Удалить заявку 3' }))
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Удалить' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Удалить можно только отозванную заявку')
    expect(screen.getByText('Отозванная')).toBeInTheDocument()
  })
})