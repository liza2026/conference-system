import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { application, organizer } from '../test/fixtures'
import { renderApp } from '../test/render'
import { server } from '../test/server'
import type { Application, Status } from '../types'
import OrganizerApplicationPage from './OrganizerApplicationPage'

interface Sent {
  decision: string
  comment: string
}

/** Сервер-заглушка: запоминает присланные решения и меняет статус заявки, как настоящий. */
async function setup(initial: Application = application()) {
  let current = initial
  const sent: Sent[] = []
  server.use(
    http.get('*/api/auth/me', () => HttpResponse.json(organizer)),
    http.get('*/api/organizer/applications/10', () => HttpResponse.json(current)),
    http.post('*/api/organizer/applications/10/decision', async ({ request }) => {
      const body = (await request.json()) as Sent
      sent.push(body)
      current = { ...current, status: body.decision as Status, organizerComment: body.comment || null }
      return HttpResponse.json(current)
    }),
  )
  renderApp(
    <Routes>
      <Route path="/organizer/applications/:id" element={<OrganizerApplicationPage />} />
    </Routes>,
    '/organizer/applications/10',
  )
  await screen.findByRole('heading', { name: initial.title })
  return sent
}

const commentField = () => screen.getByLabelText(/Комментарий организатора/)

describe('OrganizerApplicationPage: решение по заявке', () => {
  it('показывает заявку, тезисы и три кнопки решения', async () => {
    await setup()

    expect(screen.getByText('Подана')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Цель и задачи' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Утвердить/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /На доработку/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Отклонить/ })).toBeInTheDocument()
  })

  it('на доработку без комментария нельзя: ошибка и запрос не уходит', async () => {
    const sent = await setup()

    await userEvent.click(screen.getByRole('button', { name: /На доработку/ }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Опишите, что нужно исправить')
    expect(sent).toEqual([])
  })

  it('отклонить без комментария нельзя', async () => {
    const sent = await setup()

    await userEvent.click(screen.getByRole('button', { name: /Отклонить/ }))

    expect(await screen.findByRole('alert')).toHaveTextContent('почему заявка отклонена')
    expect(sent).toEqual([])
  })

  it('комментарий из одних пробелов не считается комментарием', async () => {
    const sent = await setup()

    await userEvent.type(commentField(), '   ')
    await userEvent.click(screen.getByRole('button', { name: /Отклонить/ }))

    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(sent).toEqual([])
  })

  it('утвердить можно без комментария', async () => {
    const sent = await setup()

    await userEvent.click(screen.getByRole('button', { name: /Утвердить/ }))

    expect(await screen.findByText('Утверждена')).toBeInTheDocument()
    expect(sent).toEqual([{ decision: 'APPROVED', comment: '' }])
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('на доработку с комментарием: решение уходит, статус и комментарий обновляются, поле очищается', async () => {
    const sent = await setup()

    await userEvent.type(commentField(), '  Уточните цель работы  ')
    await userEvent.click(screen.getByRole('button', { name: /На доработку/ }))

    expect(await screen.findByText('На доработке')).toBeInTheDocument()
    expect(sent).toEqual([{ decision: 'REVISION', comment: 'Уточните цель работы' }])
    expect(await screen.findByRole('heading', { name: 'Комментарий организатора' })).toBeInTheDocument()
    expect(screen.getByText('Уточните цель работы')).toBeInTheDocument()
    expect(commentField()).toHaveValue('')
  })

  it('отклонить с комментарием', async () => {
    const sent = await setup()

    await userEvent.type(commentField(), 'Не по теме конференции')
    await userEvent.click(screen.getByRole('button', { name: /Отклонить/ }))

    expect(await screen.findByText('Отклонена')).toBeInTheDocument()
    expect(sent).toEqual([{ decision: 'REJECTED', comment: 'Не по теме конференции' }])
  })

  it('решение можно изменить: утверждённую заявку можно отклонить', async () => {
    const sent = await setup(application({ status: 'APPROVED' }))

    await userEvent.type(commentField(), 'Нашли ошибку в методах')
    await userEvent.click(screen.getByRole('button', { name: /Отклонить/ }))

    expect(await screen.findByText('Отклонена')).toBeInTheDocument()
    expect(sent).toEqual([{ decision: 'REJECTED', comment: 'Нашли ошибку в методах' }])
  })

  it('после времени Т1 сервер не принимает доработку: организатор видит причину', async () => {
    await setup()
    server.use(
      http.post('*/api/organizer/applications/10/decision', () =>
        HttpResponse.json(
          { detail: 'Приём заявок закончен (время Т1 прошло): теперь заявку можно только утвердить или отклонить' },
          { status: 409 },
        ),
      ),
    )

    await userEvent.type(commentField(), 'Нужны правки')
    await userEvent.click(screen.getByRole('button', { name: /На доработку/ }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Приём заявок закончен')
    expect(screen.getByText('Подана')).toBeInTheDocument()
  })

  it('прошлый комментарий организатора виден на странице', async () => {
    await setup(application({ status: 'REVISION', organizerComment: 'Старый комментарий' }))

    expect(screen.getByText('На доработке')).toBeInTheDocument()
    expect(screen.getByText('Старый комментарий')).toBeInTheDocument()
  })

  it('отозванную заявку рассмотреть нельзя: кнопок нет', async () => {
    await setup(application({ status: 'WITHDRAWN' }))

    expect(screen.getByText('Заявка отозвана автором, рассматривать её нельзя.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Утвердить/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /На доработку/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Отклонить/ })).not.toBeInTheDocument()
  })

  it('чужое направление: показывает ошибку сервера вместо заявки', async () => {
    server.use(
      http.get('*/api/auth/me', () => HttpResponse.json(organizer)),
      http.get('*/api/organizer/applications/10', () =>
        HttpResponse.json({ detail: 'Заявка относится к направлению, которым вы не руководите' }, { status: 403 }),
      ),
    )
    renderApp(
      <Routes>
        <Route path="/organizer/applications/:id" element={<OrganizerApplicationPage />} />
      </Routes>,
      '/organizer/applications/10',
    )

    expect(await screen.findByRole('alert')).toHaveTextContent('которым вы не руководите')
  })
})