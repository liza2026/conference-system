import { screen, within } from '@testing-library/react'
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

const choose = (label: string) => userEvent.click(screen.getByRole('button', { name: new RegExp(label) }))
const save = () => userEvent.click(screen.getByRole('button', { name: 'Сохранить решение' }))
const commentField = () => screen.getByLabelText(/Оставьте комментарий/)
const queryCommentField = () => screen.queryByLabelText(/Оставьте комментарий/)

describe('OrganizerApplicationPage: решение по заявке', () => {
  it('показывает заявку, три варианта решения и неактивную кнопку «Сохранить решение»', async () => {
    await setup()

    expect(screen.getByText('Подана')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Цель и задачи' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Утвердить/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /На доработку/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Отклонить/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Сохранить решение' })).toBeDisabled()
    expect(screen.getByText(/нужно будет оставить комментарий/)).toBeInTheDocument()
    expect(queryCommentField()).not.toBeInTheDocument()
  })

  it('выбор решения подсвечивается и ничего не отправляет', async () => {
    const sent = await setup()

    await choose('Утвердить')

    expect(screen.getByRole('button', { name: /Утвердить/ })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: /Отклонить/ })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('button', { name: 'Сохранить решение' })).toBeEnabled()
    expect(sent).toEqual([])
  })

  it('поле комментария появляется для «На доработку» и «Отклонить» и исчезает для «Утвердить»', async () => {
    await setup()

    await choose('На доработку')
    expect(commentField()).toBeInTheDocument()

    await choose('Отклонить')
    expect(commentField()).toBeInTheDocument()

    await choose('Утвердить')
    expect(queryCommentField()).not.toBeInTheDocument()
  })

  it.each(['На доработку', 'Отклонить'])('«%s» без комментария сохранить нельзя', async (label) => {
    const sent = await setup()

    await choose(label)
    await save()

    expect(await screen.findByRole('alert')).toHaveTextContent('Оставьте комментарий к работе')
    expect(sent).toEqual([])
  })

  it('комментарий из одних пробелов не считается комментарием', async () => {
    const sent = await setup()

    await choose('Отклонить')
    await userEvent.type(commentField(), '   ')
    await save()

    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(sent).toEqual([])
  })

  it('утвердить можно без комментария', async () => {
    const sent = await setup()

    await choose('Утвердить')
    await save()

    expect(await screen.findByText('Утверждена')).toBeInTheDocument()
    expect(sent).toEqual([{ decision: 'APPROVED', comment: '' }])
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('набранный комментарий не отправляется, если решение сменили на «Утвердить»', async () => {
    const sent = await setup()

    await choose('На доработку')
    await userEvent.type(commentField(), 'Нужны правки')
    await choose('Утвердить')
    await save()

    expect(await screen.findByText('Утверждена')).toBeInTheDocument()
    expect(sent).toEqual([{ decision: 'APPROVED', comment: '' }])
  })

  it('на доработку с комментарием: решение уходит, статус и комментарий обновляются, форма сбрасывается', async () => {
    const sent = await setup()

    await choose('На доработку')
    await userEvent.type(commentField(), '  Уточните цель работы  ')
    await save()

    expect(await screen.findByText('На доработке')).toBeInTheDocument()
    expect(sent).toEqual([{ decision: 'REVISION', comment: 'Уточните цель работы' }])
    expect(await screen.findByRole('heading', { name: 'Комментарий организатора' })).toBeInTheDocument()
    expect(screen.getByText('Уточните цель работы')).toBeInTheDocument()
    expect(queryCommentField()).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Сохранить решение' })).toBeDisabled()
  })

  it('отклонить с комментарием', async () => {
    const sent = await setup()

    await choose('Отклонить')
    await userEvent.type(commentField(), 'Не по теме конференции')
    await save()

    expect(await screen.findByText('Отклонена')).toBeInTheDocument()
    expect(sent).toEqual([{ decision: 'REJECTED', comment: 'Не по теме конференции' }])
  })

  it('решение можно изменить: утверждённую заявку можно отклонить', async () => {
    const sent = await setup(application({ status: 'APPROVED' }))

    await choose('Отклонить')
    await userEvent.type(commentField(), 'Нашли ошибку в методах')
    await save()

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

    await choose('На доработку')
    await userEvent.type(commentField(), 'Нужны правки')
    await save()

    expect(await screen.findByRole('alert')).toHaveTextContent('Приём заявок закончен')
    expect(screen.getByText('Подана')).toBeInTheDocument()
  })

  it('прошлый комментарий организатора виден на странице', async () => {
    await setup(application({ status: 'REVISION', organizerComment: 'Старый комментарий' }))

    expect(screen.getByText('На доработке')).toBeInTheDocument()
    expect(screen.getByText('Старый комментарий')).toBeInTheDocument()
  })

  it('отозванную заявку рассмотреть нельзя: вариантов решения нет', async () => {
    await setup(application({ status: 'WITHDRAWN' }))

    expect(screen.getByText('Заявка отозвана автором, рассматривать её нельзя.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Утвердить/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /На доработку/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Отклонить/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Сохранить решение' })).not.toBeInTheDocument()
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

describe('OrganizerApplicationPage: удаление отозванной заявки', () => {
  function setupDeletion(status: Status = 'WITHDRAWN') {
    const deleted: string[] = []
    server.use(
      http.get('*/api/auth/me', () => HttpResponse.json(organizer)),
      http.get('*/api/organizer/applications/10', () => HttpResponse.json(application({ status }))),
      http.delete('*/api/organizer/applications/10', () => {
        deleted.push('10')
        return new HttpResponse(null, { status: 204 })
      }),
    )
    renderApp(
      <Routes>
        <Route path="/organizer" element={<p>список заявок</p>} />
        <Route path="/organizer/applications/:id" element={<OrganizerApplicationPage />} />
      </Routes>,
      '/organizer/applications/10',
    )
    return deleted
  }

  it('у отозванной заявки есть «Удалить заявку», отмена ничего не удаляет', async () => {
    const deleted = setupDeletion()

    await userEvent.click(await screen.findByRole('button', { name: /Удалить заявку/ }))
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Отмена' }))

    expect(deleted).toEqual([])
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByText('Заявка отозвана автором, рассматривать её нельзя.')).toBeInTheDocument()
  })

  it('подтверждение удаляет заявку и возвращает к списку', async () => {
    const deleted = setupDeletion()

    await userEvent.click(await screen.findByRole('button', { name: /Удалить заявку/ }))
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Удалить' }))

    expect(await screen.findByText('список заявок')).toBeInTheDocument()
    expect(deleted).toEqual(['10'])
  })

  it('у действующей заявки кнопки удаления нет', async () => {
    setupDeletion('SUBMITTED')

    await screen.findByRole('button', { name: /Утвердить/ })
    expect(screen.queryByRole('button', { name: /Удалить заявку/ })).not.toBeInTheDocument()
  })
})