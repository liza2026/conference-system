import { expect, test } from '@playwright/test'
import {
  applicationIdOf,
  decide,
  newUser,
  openAsOrganizer,
  openAsParticipant,
  submitApplication,
  uniqueTitle,
} from './helpers'

test.describe.configure({ timeout: 60_000 })

test('участник не видит раздел организатора и не открывает его', async ({ browser }) => {
  const { page } = await newUser(browser, 'plain')

  await expect(page.getByRole('link', { name: 'Заявки направления' })).toHaveCount(0)
  await page.goto('/organizer')
  await expect(page.getByRole('heading', { name: 'Нет доступа' })).toBeVisible()
})

test('организатор видит заявки своего направления, но не может их менять', async ({ browser }) => {
  const title = uniqueTitle('Работа для организатора')
  const author = await newUser(browser, 'author')
  await submitApplication(author.page, title)

  const org = await newUser(browser, 'org', { organizerOf: 2 })
  await org.page.getByRole('link', { name: 'Заявки направления' }).click()
  await org.page.getByLabel('Поиск').fill(title)
  const row = org.page.getByRole('row', { name: title })
  await expect(row).toBeVisible()
  await expect(row.getByRole('button', { name: /Отозвать/ })).toHaveCount(0)

  await row.getByRole('link', { name: /Открыть заявку/ }).click()
  await expect(org.page.getByRole('heading', { name: title })).toBeVisible()
  await expect(org.page.getByText('Методы')).toBeVisible()

  // Автор отзывает заявку: организатор продолжает её видеть, но принять решение по ней уже нельзя
  await author.page.getByRole('row', { name: title }).getByRole('button', { name: /Отозвать заявку/ }).click()
  await author.page.getByRole('dialog').getByRole('button', { name: 'Отозвать' }).click()
  await expect(author.page.getByText('Отозвана')).toBeVisible()

  await openAsOrganizer(org.page, title)
  await expect(org.page.getByText('Отозвана', { exact: true })).toBeVisible()
  await expect(org.page.getByText('Заявка отозвана автором')).toBeVisible()
  await expect(org.page.getByRole('button', { name: 'Утвердить' })).toHaveCount(0)
})

test('доработка: организатор возвращает заявку, автор исправляет, организатор утверждает', async ({ browser }) => {
  const title = uniqueTitle('Доработка')
  const author = await newUser(browser, 'author')
  await submitApplication(author.page, title)
  const org = await newUser(browser, 'org', { organizerOf: 2 })

  // Без комментария отправить на доработку нельзя
  await openAsOrganizer(org.page, title)
  await decide(org.page, 'На доработку')
  await expect(org.page.getByRole('alert')).toContainText('Оставьте комментарий к работе')

  await decide(org.page, 'На доработку', 'Уточните цель работы')
  await expect(org.page.getByText('На доработке', { exact: true })).toBeVisible()

  // Автор видит статус и комментарий и исправляет заявку
  await openAsParticipant(author.page, title)
  await expect(author.page.getByText('На доработке', { exact: true })).toBeVisible()
  await expect(author.page.getByText('Уточните цель работы')).toBeVisible()
  await author.page.getByRole('link', { name: /Изменить заявку/ }).click()
  await author.page.getByLabel(/Цель и задачи/).fill('Уточнённая цель работы')
  await author.page.getByRole('button', { name: 'Сохранить' }).click()
  await expect(author.page.getByRole('row', { name: title })).toContainText('Изменена')

  // Организатор видит исправленную заявку и утверждает её
  await openAsOrganizer(org.page, title)
  await expect(org.page.getByText('Изменена', { exact: true })).toBeVisible()
  await expect(org.page.getByText('Уточнённая цель работы')).toBeVisible()
  await decide(org.page, 'Утвердить')
  await expect(org.page.getByText('Утверждена', { exact: true })).toBeVisible()

  // Утверждённую заявку автор больше менять не может
  await openAsParticipant(author.page, title)
  await expect(author.page.getByText('Утверждена', { exact: true })).toBeVisible()
  await expect(author.page.getByRole('link', { name: /Изменить заявку/ })).toHaveCount(0)
})

test('отказ: причина обязательна, её видят оба автора, править заявку больше нельзя', async ({ browser }) => {
  const title = uniqueTitle('Отказ')
  const coauthor = await newUser(browser, 'coauthor')
  const author = await newUser(browser, 'author')
  await submitApplication(author.page, title, { coAuthor: coauthor.lastName })
  const org = await newUser(browser, 'org', { organizerOf: 2 })

  await openAsOrganizer(org.page, title)
  await decide(org.page, 'Отклонить')
  await expect(org.page.getByRole('alert')).toContainText('Оставьте комментарий к работе')

  await decide(org.page, 'Отклонить', 'Работа не по теме направления')
  await expect(org.page.getByText('Отклонена', { exact: true })).toBeVisible()

  for (const participant of [author, coauthor]) {
    await openAsParticipant(participant.page, title)
    await expect(participant.page.getByText('Отклонена', { exact: true })).toBeVisible()
    await expect(participant.page.getByText('Работа не по теме направления')).toBeVisible()
    await expect(participant.page.getByRole('link', { name: /Изменить заявку/ })).toHaveCount(0)
  }
})

test('организатор видит только свои направления и не открывает чужие заявки', async ({ browser }) => {
  const ownTitle = uniqueTitle('Моё направление')
  const foreignTitle = uniqueTitle('Чужое направление')
  const author = await newUser(browser, 'author')
  await submitApplication(author.page, ownTitle, { direction: '2' })
  await submitApplication(author.page, foreignTitle, { direction: '7' })
  const foreignId = await applicationIdOf(author.page, foreignTitle)

  const org = await newUser(browser, 'org', { organizerOf: 2 })
  await org.page.goto('/organizer')

  // В списке своя заявка есть, чужой нет, а фильтр направлений предлагает только своё
  await expect(org.page.getByRole('row', { name: ownTitle })).toBeVisible()
  await expect(org.page.getByRole('row', { name: foreignTitle })).toHaveCount(0)
  await expect(org.page.getByLabel('Направление').locator('option')).toHaveCount(2) // "Все мои" и направление 2

  // По прямой ссылке сервер чужую заявку не отдаёт
  await org.page.goto(`/organizer/applications/${foreignId}`)
  await expect(org.page.getByRole('alert')).toContainText('которым вы не руководите')
  await expect(org.page.getByRole('heading', { name: foreignTitle })).toHaveCount(0)
})

test('организатор удаляет отозванную заявку; действующую удалить нельзя', async ({ browser }) => {
  const title = uniqueTitle('Удаление')
  const author = await newUser(browser, 'author')
  await submitApplication(author.page, title)
  const org = await newUser(browser, 'org', { organizerOf: 2 })

  // Пока заявка действует, кнопки удаления нет
  await org.page.goto('/organizer')
  await org.page.getByLabel('Поиск').fill(title)
  await expect(org.page.getByRole('row', { name: title })).toBeVisible()
  await expect(org.page.getByRole('row', { name: title }).getByRole('button', { name: /Удалить заявку/ })).toHaveCount(0)

  // Автор отзывает заявку
  await author.page.getByRole('row', { name: title }).getByRole('button', { name: /Отозвать заявку/ }).click()
  await author.page.getByRole('dialog').getByRole('button', { name: 'Отозвать' }).click()
  await expect(author.page.getByText('Отозвана')).toBeVisible()

  // Теперь организатор может её удалить, но сначала подтверждение: отмена ничего не меняет
  await org.page.goto('/organizer')
  await org.page.getByLabel('Поиск').fill(title)
  const row = org.page.getByRole('row', { name: title })
  await row.getByRole('button', { name: /Удалить заявку/ }).click()
  await org.page.getByRole('dialog').getByRole('button', { name: 'Отмена' }).click()
  await expect(row).toBeVisible()

  await row.getByRole('button', { name: /Удалить заявку/ }).click()
  await org.page.getByRole('dialog').getByRole('button', { name: 'Удалить' }).click()
  await expect(org.page.getByRole('row', { name: title })).toHaveCount(0)

  // У автора заявка тоже исчезла
  await author.page.goto('/')
  await expect(author.page.getByText('Заявок пока нет.')).toBeVisible()
})
