import { execSync } from 'node:child_process'
import { expect } from '@playwright/test'
import type { Page } from '@playwright/test'

export const PASSWORD = 'password123'

export function uniqueEmail(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@mail.ru`
}

export async function register(page: Page, email: string, lastName = 'Иванова') {
  await page.goto('/register')
  await page.getByLabel(/^Фамилия/).fill(lastName)
  await page.getByLabel(/^Имя/).fill('Анна')
  await page.getByLabel(/^E-mail/).fill(email)
  await page.getByLabel(/^Пароль/).fill(PASSWORD)
  await page.getByRole('button', { name: 'Зарегистрироваться' }).click()
  await expect(page.getByRole('heading', { name: 'Вход в систему' })).toBeVisible()
}

export async function login(page: Page, email: string) {
  await page.goto('/login')
  await page.getByLabel(/^E-mail/).fill(email)
  await page.getByLabel(/^Пароль/).fill(PASSWORD)
  await page.getByRole('button', { name: 'Войти' }).click()
  await expect(page.getByRole('heading', { name: 'Мои заявки' })).toBeVisible()
}

export async function fillApplication(page: Page, title: string, direction = '2') {
  await page.getByLabel(/Название работы/).fill(title)
  await page.getByLabel(/Направление/).selectOption(direction)
  await page.getByLabel(/Научная новизна/).fill('Новизна')
  await page.getByLabel(/Цель и задачи/).fill('Цель')
  await page.getByLabel(/Описание методов/).fill('Методы')
  await page.getByLabel(/Результаты работы/).fill('Результаты')
  await page.getByLabel(/Обзор источников/).fill('Источники')
}

/** Выдать пользователю роль организатора направления (напрямую в БД: администрирования пока нет). */
export function grantOrganizer(email: string, directionId: number) {
  const user = process.env.DB_USER ?? 'conference'
  const db = process.env.DB_NAME ?? 'conference'
  const sql =
    `INSERT INTO direction_user_role (user_id, direction_id, role) ` +
    `SELECT id, ${directionId}, 'ORGANIZER' FROM app_user WHERE email = '${email}'`
  execSync(`docker compose exec -T db psql -U ${user} -d ${db} -c "${sql}"`, { cwd: '..', stdio: 'pipe' })
}
