import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { application, participant } from '../test/fixtures'
import { renderApp } from '../test/render'
import { server } from '../test/server'
import ApplicationFormPage from './ApplicationFormPage'

function setup() {
  server.use(
    http.get('*/api/auth/me', () => HttpResponse.json(participant)),
    http.get('*/api/directions', () => HttpResponse.json([{ id: 2, name: 'Прогрессивные технологии' }])),
  )
}

const page = (
  <Routes>
    <Route path="/applications/new" element={<ApplicationFormPage />} />
    <Route path="/applications/:id/edit" element={<ApplicationFormPage />} />
    <Route path="/" element={<p>список заявок</p>} />
  </Routes>
)

describe('ApplicationFormPage', () => {
  it('не отправляет пустую форму и показывает ошибки у полей', async () => {
    setup()
    let sent = false
    server.use(http.post('*/api/applications', () => { sent = true; return HttpResponse.json({}) }))
    renderApp(page, '/applications/new')

    await userEvent.click(await screen.findByRole('button', { name: 'Подать заявку' }))

    expect(await screen.findByText('Введите название работы')).toBeInTheDocument()
    expect(screen.getByText('Выберите направление')).toBeInTheDocument()
    expect(screen.getByText('Заполните поле «Цель и задачи»')).toBeInTheDocument()
    expect(sent).toBe(false)
  })

  it('отправляет заявку с тезисами без submitterUserId и возвращается к списку', async () => {
    setup()
    let body: Record<string, unknown> | null = null
    server.use(
      http.post('*/api/applications', async ({ request }) => {
        body = (await request.json()) as Record<string, unknown>
        return HttpResponse.json(application(), { status: 201 })
      }),
      http.get('*/api/applications', () => HttpResponse.json([])),
    )
    renderApp(page, '/applications/new')

    await userEvent.type(await screen.findByLabelText(/Название работы/), 'Моя работа')
    await userEvent.selectOptions(screen.getByLabelText(/Направление/), '2')
    await userEvent.type(screen.getByLabelText(/Научная новизна/), 'новизна')
    await userEvent.type(screen.getByLabelText(/Цель и задачи/), 'цель')
    await userEvent.type(screen.getByLabelText(/Описание методов/), 'методы')
    await userEvent.type(screen.getByLabelText(/Результаты работы/), 'результаты')
    await userEvent.type(screen.getByLabelText(/Обзор источников/), 'источники')
    await userEvent.click(screen.getByRole('button', { name: 'Подать заявку' }))

    expect(await screen.findByText('список заявок')).toBeInTheDocument()
    expect(body).toMatchObject({
      title: 'Моя работа',
      directionId: 2,
      authors: [{ userId: 1 }],
      thesis: { goals: 'цель', sourcesReview: 'источники' },
    })
    expect(body).not.toHaveProperty('submitterUserId')
  })

  it('при изменении заполняет форму текущими значениями и сохраняет через PUT', async () => {
    setup()
    let method = ''
    server.use(
      http.get('*/api/applications/10', () => HttpResponse.json(application())),
      http.put('*/api/applications/10', ({ request }) => {
        method = request.method
        return HttpResponse.json(application({ status: 'CHANGED' }))
      }),
      http.get('*/api/applications', () => HttpResponse.json([])),
    )
    renderApp(page, '/applications/10/edit')

    await waitFor(() => expect(screen.getByLabelText(/Название работы/)).toHaveValue('Математическая модель насоса'))
    expect(screen.getByLabelText(/Цель и задачи/)).toHaveValue('ц')

    await userEvent.click(screen.getByRole('button', { name: 'Сохранить' }))
    expect(await screen.findByText('список заявок')).toBeInTheDocument()
    expect(method).toBe('PUT')
  })

  it('кнопка «Отменить» возвращает к списку без сохранения', async () => {
    setup()
    renderApp(page, '/applications/new')
    await userEvent.click(await screen.findByRole('link', { name: 'Отменить' }))
    expect(await screen.findByText('список заявок')).toBeInTheDocument()
  })

    it.each([
    ['направления приходят позже заявки', 150, 0],
    ['направления приходят раньше заявки', 0, 150],
  ])('при изменении выбрано направление заявки, если %s', async (_name, directionsDelay, applicationDelay) => {
    server.use(
      http.get('*/api/auth/me', () => HttpResponse.json(participant)),
      http.get('*/api/directions', async () => {
        await delay(directionsDelay)
        return HttpResponse.json([
          { id: 1, name: 'Электронные устройства' },
          { id: 2, name: 'Прогрессивные технологии' },
        ])
      }),
      http.get('*/api/applications/10', async () => {
        await delay(applicationDelay)
        return HttpResponse.json(application({ directionId: 2 }))
      }),
    )
    renderApp(page, '/applications/10/edit')

    expect(await screen.findByLabelText(/Направление/)).toHaveValue('2')
  })
})
