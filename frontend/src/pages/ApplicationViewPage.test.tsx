import { screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import AppHeader from '../components/AppHeader'
import { application, participant } from '../test/fixtures'
import { renderApp } from '../test/render'
import { server } from '../test/server'
import type { Application } from '../types'
import ApplicationViewPage from './ApplicationViewPage'

/** Рисует страницу вместе с шапкой: по имени в шапке видно, что пользователь уже загружен. */
async function renderView(app: Application) {
  server.use(
    http.get('*/api/auth/me', () => HttpResponse.json(participant)),
    http.get('*/api/applications/10', () => HttpResponse.json(app)),
  )
  renderApp(
    <>
      <AppHeader />
      <Routes>
        <Route path="/applications/:id" element={<ApplicationViewPage />} />
      </Routes>
    </>,
    '/applications/10',
  )
  await screen.findByRole('heading', { name: app.title })
  await screen.findByText('Иванова Анна', { selector: '.user-name' })
}

describe('ApplicationViewPage', () => {
  it('показывает название, статус, направление, авторов и тезисы', async () => {
    await renderView(application())

    expect(screen.getByText('Заявка №10', { exact: false })).toBeInTheDocument()
    expect(screen.getByText('Подана')).toBeInTheDocument()
    expect(screen.getByText(/Направление: 2\./)).toBeInTheDocument()
    expect(screen.getByText('Авторы: Иванова Анна')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Цель и задачи' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /К списку заявок/ })).toHaveAttribute('href', '/')
  })

  it.each(['SUBMITTED', 'CHANGED', 'REVISION'] as const)(
    'подавший видит «Изменить» в статусе %s',
    async (status) => {
      await renderView(application({ status }))

      expect(screen.getByRole('link', { name: 'Изменить заявку 10' })).toHaveAttribute(
        'href',
        '/applications/10/edit',
      )
    },
  )

  it.each(['APPROVED', 'REJECTED', 'WITHDRAWN'] as const)(
    'в статусе %s «Изменить» нет даже у подавшего',
    async (status) => {
      await renderView(application({ status }))

      expect(screen.queryByRole('link', { name: /Изменить/ })).not.toBeInTheDocument()
    },
  )

  it('соавтор (не подавший) заявку видит, но «Изменить» у него нет', async () => {
    await renderView(application({ submitterId: 99 }))

    expect(screen.getByRole('heading', { name: 'Математическая модель насоса' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Изменить/ })).not.toBeInTheDocument()
  })

  it('на доработке: подсказка автору и комментарий организатора', async () => {
    await renderView(application({ status: 'REVISION', organizerComment: 'Уточните цель работы' }))

    expect(screen.getByText('На доработке')).toBeInTheDocument()
    expect(screen.getByText(/отправил заявку на доработку/)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Комментарий организатора' })).toBeInTheDocument()
    expect(screen.getByText('Уточните цель работы')).toBeInTheDocument()
  })

  it('отклонённая заявка: виден комментарий с причиной', async () => {
    await renderView(application({ status: 'REJECTED', organizerComment: 'Не по теме конференции' }))

    expect(screen.getByText('Отклонена')).toBeInTheDocument()
    expect(screen.getByText('Не по теме конференции')).toBeInTheDocument()
  })

  it('без комментария блока комментария и подсказки нет', async () => {
    await renderView(application())

    expect(screen.queryByRole('heading', { name: 'Комментарий организатора' })).not.toBeInTheDocument()
    expect(screen.queryByText(/отправил заявку на доработку/)).not.toBeInTheDocument()
  })

  it('чужая заявка: показывает ошибку сервера', async () => {
    server.use(
      http.get('*/api/auth/me', () => HttpResponse.json(participant)),
      http.get('*/api/applications/10', () =>
        HttpResponse.json({ detail: 'Нет доступа к заявке 10' }, { status: 403 }),
      ),
    )
    renderApp(
      <Routes>
        <Route path="/applications/:id" element={<ApplicationViewPage />} />
      </Routes>,
      '/applications/10',
    )

    expect(await screen.findByRole('alert')).toHaveTextContent('Нет доступа к заявке 10')
  })
})