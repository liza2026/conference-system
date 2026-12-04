import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { organizer, participant } from '../test/fixtures'
import { renderApp } from '../test/render'
import { server } from '../test/server'
import AppHeader from './AppHeader'

describe('AppHeader', () => {
  it('участник видит «Мои заявки» и своё имя, но не раздел организатора', async () => {
    server.use(http.get('*/api/auth/me', () => HttpResponse.json(participant)))
    renderApp(<AppHeader />)

    expect(await screen.findByText('Иванова Анна')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Мои заявки' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Заявки направления' })).not.toBeInTheDocument()
  })

  it('организатор дополнительно видит «Заявки направления»', async () => {
    server.use(http.get('*/api/auth/me', () => HttpResponse.json(organizer)))
    renderApp(<AppHeader />)

    expect(await screen.findByRole('link', { name: 'Заявки направления' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Мои заявки' })).toBeInTheDocument()
  })

  it('«Выйти» отправляет запрос выхода и убирает меню', async () => {
    let loggedOut = false
    server.use(
      http.get('*/api/auth/me', () => HttpResponse.json(participant)),
      http.post('*/api/auth/logout', () => {
        loggedOut = true
        return new HttpResponse(null, { status: 204 })
      }),
    )
    renderApp(<AppHeader />)

    await userEvent.click(await screen.findByRole('button', { name: /Выйти/ }))

    await waitFor(() => expect(loggedOut).toBe(true))
    await waitFor(() => expect(screen.queryByRole('button', { name: /Выйти/ })).not.toBeInTheDocument())
  })
})