import { screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { organizer, participant } from '../test/fixtures'
import { renderApp } from '../test/render'
import { server } from '../test/server'
import ProtectedRoute from './ProtectedRoute'

function routes() {
  return (
    <Routes>
      <Route path="/login" element={<p>страница входа</p>} />
      <Route path="/secret" element={<ProtectedRoute><p>секрет</p></ProtectedRoute>} />
      <Route path="/organizer" element={<ProtectedRoute role="ORGANIZER"><p>для организатора</p></ProtectedRoute>} />
    </Routes>
  )
}

describe('ProtectedRoute', () => {
  it('неавторизованного отправляет на страницу входа', async () => {
    server.use(http.get('*/api/auth/me', () => new HttpResponse(null, { status: 401 })))
    renderApp(routes(), '/secret')
    expect(await screen.findByText('страница входа')).toBeInTheDocument()
  })

  it('пускает авторизованного', async () => {
    server.use(http.get('*/api/auth/me', () => HttpResponse.json(participant)))
    renderApp(routes(), '/secret')
    expect(await screen.findByText('секрет')).toBeInTheDocument()
  })

  it('участнику без роли организатора показывает «Нет доступа»', async () => {
    server.use(http.get('*/api/auth/me', () => HttpResponse.json(participant)))
    renderApp(routes(), '/organizer')
    expect(await screen.findByRole('heading', { name: 'Нет доступа' })).toBeInTheDocument()
  })

  it('организатору открывает страницу организатора', async () => {
    server.use(http.get('*/api/auth/me', () => HttpResponse.json(organizer)))
    renderApp(routes(), '/organizer')
    expect(await screen.findByText('для организатора')).toBeInTheDocument()
  })
})
