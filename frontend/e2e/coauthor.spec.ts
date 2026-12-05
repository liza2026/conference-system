import { expect, test } from '@playwright/test'
import { applicationIdOf, newUser, submitApplication, uniqueTitle } from './helpers'

test.describe.configure({ timeout: 60_000 })

test('соавтор видит заявку, но не может её менять; посторонний не получает доступа', async ({ browser }) => {
  const title = uniqueTitle('Совместная работа')
  const coauthor = await newUser(browser, 'coauthor')
  const author = await newUser(browser, 'author')
  const stranger = await newUser(browser, 'stranger')

  await submitApplication(author.page, title, { coAuthor: coauthor.lastName })

  // Подавший может отозвать свою заявку
  const authorRow = author.page.getByRole('row', { name: title })
  await expect(authorRow.getByRole('button', { name: /Отозвать заявку/ })).toBeVisible()

  // Соавтор видит заявку в своём списке, но отозвать её не может
  await coauthor.page.goto('/')
  const coauthorRow = coauthor.page.getByRole('row', { name: title })
  await expect(coauthorRow).toBeVisible()
  await expect(coauthorRow.getByRole('button', { name: /Отозвать заявку/ })).toHaveCount(0)

  // Название работы — ссылка: соавтор открывает заявку и читает тезисы, но «Изменить» нет
  await coauthorRow.getByRole('link', { name: title }).click()
  await expect(coauthor.page.getByRole('heading', { name: title })).toBeVisible()
  await expect(coauthor.page.getByText(/^Авторы:/)).toContainText(author.lastName)
  await expect(coauthor.page.getByText('Методы')).toBeVisible()
  await expect(coauthor.page.getByRole('link', { name: /Изменить заявку/ })).toHaveCount(0)

  // Посторонний: заявки нет в списке, а по прямой ссылке сервер отказывает
  await stranger.page.goto('/')
  await expect(stranger.page.getByText('Заявок пока нет.')).toBeVisible()

  const id = await applicationIdOf(author.page, title)
  await stranger.page.goto(`/applications/${id}`)
  await expect(stranger.page.getByRole('alert')).toContainText('Нет доступа')
  await expect(stranger.page.getByRole('heading', { name: title })).toHaveCount(0)
})