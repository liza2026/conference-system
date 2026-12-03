import { expect, test } from '@playwright/test'
import { login, register, uniqueEmail } from './helpers'

test('неавторизованного перенаправляет на вход', async ({ page }) => {
  await page.goto('/applications/new')
  await expect(page.getByRole('heading', { name: 'Вход в систему' })).toBeVisible()
})

test('регистрация, вход и выход; токен недоступен из JavaScript', async ({ page, context }) => {
  const email = uniqueEmail('auth')
  await register(page, email)
  await login(page, email)

  await expect(page.getByText('Система подачи и приёма заявок на конференцию для девочек')).toBeVisible()
  expect(await page.evaluate(() => document.cookie)).not.toContain('access_token')
  const cookies = await context.cookies()
  expect(cookies.find((c) => c.name === 'access_token')?.httpOnly).toBe(true)

  await page.getByRole('button', { name: /Выйти/ }).click()
  await expect(page.getByRole('heading', { name: 'Вход в систему' })).toBeVisible()
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Вход в систему' })).toBeVisible()
})

test('неверный пароль показывает ошибку', async ({ page }) => {
  const email = uniqueEmail('wrong')
  await register(page, email)
  await page.getByLabel(/^E-mail/).fill(email)
  await page.getByLabel(/^Пароль/).fill('wrong-password')
  await page.getByRole('button', { name: 'Войти' }).click()
  await expect(page.getByText('Неверный пароль. Попробуйте ещё раз.')).toBeVisible()
})

test('запрос без XSRF-заголовка отклоняется сервером', async ({ page }) => {
  const email = uniqueEmail('csrf')
  await register(page, email)
  await login(page, email)

  const status = await page.evaluate(async () => {
    const r = await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' })
    return r.status
  })
  expect(status).toBe(403)
})
