import { screen } from '@testing-library/react'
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
