import { expect, test } from '@playwright/test'
import { fillApplication, grantOrganizer, login, register, uniqueEmail } from './helpers'

test('участник не видит раздел организатора и не открывает его', async ({ page }) => {
  const email = uniqueEmail('plain')
  await register(page, email)
  await login(page, email)

  await expect(page.getByRole('link', { name: 'Заявки направления' })).toHaveCount(0)
  await page.goto('/organizer')
  await expect(page.getByRole('heading', { name: 'Нет доступа' })).toBeVisible()
})

test('организатор видит заявки своего направления, но не может их менять', async ({ browser }) => {
  const authorContext = await browser.newContext()
  const author = await authorContext.newPage()
  const authorEmail = uniqueEmail('author')
  await register(author, authorEmail, 'Авторова')
  await login(author, authorEmail)
  await author.getByRole('link', { name: /Подать заявку/ }).click()
  await fillApplication(author, 'Работа для организатора', '2')
  await author.getByRole('button', { name: 'Подать заявку' }).click()
  await expect(author.getByRole('cell', { name: 'Работа для организатора' })).toBeVisible()

  const orgContext = await browser.newContext()
  const org = await orgContext.newPage()
  const orgEmail = uniqueEmail('org')
  await register(org, orgEmail, 'Организаторова')
  grantOrganizer(orgEmail, 2)
  await login(org, orgEmail)

  await org.getByRole('link', { name: 'Заявки направления' }).click()
  await expect(org.getByRole('cell', { name: 'Работа для организатора' })).toBeVisible()
  await expect(org.getByRole('button', { name: /Отозвать/ })).toHaveCount(0)

  await org.getByRole('link', { name: /Открыть заявку/ }).first().click()
  await expect(org.getByRole('heading', { name: 'Работа для организатора' })).toBeVisible()
  await expect(org.getByText('Методы')).toBeVisible()

  // Автор отзывает заявку, организатор продолжает её видеть со статусом «Отозвана»
  await author.getByRole('button', { name: /Отозвать заявку/ }).click()
  await author.getByRole('dialog').getByRole('button', { name: 'Отозвать' }).click()
  await expect(author.getByText('Отозвана')).toBeVisible()

  await org.goto('/organizer')
  await expect(org.getByText('Отозвана').first()).toBeVisible()
})
