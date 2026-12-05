import { execSync } from 'node:child_process'
import { expect } from '@playwright/test'
import type { Browser, Page } from '@playwright/test'
import { compose, STACK, usesOwnStack } from './stack'

export const PASSWORD = 'password123'

export function uniqueEmail(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@mail.ru`
}

/** Фамилия, которую можно найти поиском: у каждого участника теста своя*/
export function uniqueName(prefix: string) {
  return `${prefix}${Math.floor(Math.random() * 1e7)}`
}

/** Название работы: уникальное, чтобы находить свою заявку среди заявок других тестов */
export function uniqueTitle(prefix: string) {
  return `${prefix} ${Date.now()}-${Math.floor(Math.random() * 1e4)}`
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

/** Выдать пользователю роль организатора направления (напрямую в БД: администрирования пока нет) */
export function grantOrganizer(email: string, directionId: number) {
  const sql =
    `INSERT INTO direction_user_role (user_id, direction_id, role) ` +
    `SELECT id, ${directionId}, 'ORGANIZER' FROM app_user WHERE email = '${email}'`
  const command = usesOwnStack
    ? compose(`exec -T db psql -U ${STACK.dbUser} -d ${STACK.dbName} -c "${sql}"`)
    : `docker compose exec -T db psql -U ${process.env.DB_USER ?? 'conference'} ` +
      `-d ${process.env.DB_NAME ?? 'conference'} -c "${sql}"`
  execSync(command, { cwd: '..', stdio: 'pipe' })
}

interface NewUserOptions {
  lastName?: string
  /** Выдать роль организатора этого направления (до входа) */
  organizerOf?: number
}

/**
 * Новый пользователь в своём браузерном контексте (свои cookie): зарегистрирован и вошёл
 * role - только латиница, идёт в e-mail
 */
export async function newUser(browser: Browser, role: string, options: NewUserOptions = {}) {
  const page = await (await browser.newContext()).newPage()
  const email = uniqueEmail(role)
  const lastName = options.lastName ?? uniqueName('Тестова')
  await register(page, email, lastName)
  if (options.organizerOf) grantOrganizer(email, options.organizerOf)
  await login(page, email)
  return { page, email, lastName }
}

/** Подать заявку и убедиться, что она появилась в списке. coAuthor - фамилия соавтора */
export async function submitApplication(
  page: Page,
  title: string,
  options: { direction?: string; coAuthor?: string } = {},
) {
  await page.goto('/applications/new')
  await fillApplication(page, title, options.direction ?? '2')
  if (options.coAuthor) {
    await page.getByLabel('Найти соавтора').fill(options.coAuthor)
    await page.getByRole('button', { name: `Добавить автора ${options.coAuthor}` }).click()
  }
  await page.getByRole('button', { name: 'Подать заявку' }).click()
  await expect(page.getByRole('cell', { name: title })).toBeVisible()
}

/** Номер заявки из первой ячейки её строки в списке "Мои заявки" */
export async function applicationIdOf(page: Page, title: string) {
  const id = await page.getByRole('row', { name: title }).getByRole('cell').first().innerText()
  return id.trim()
}

/** Участник открывает свою заявку из списка "Мои заявки" */
export async function openAsParticipant(page: Page, title: string) {
  await page.goto('/')
  await page.getByRole('row', { name: title }).getByRole('link', { name: /Посмотреть заявку/ }).click()
  await expect(page.getByRole('heading', { name: title })).toBeVisible()
}

/** Организатор находит заявку поиском в списке направления и открывает её */
export async function openAsOrganizer(page: Page, title: string) {
  await page.goto('/organizer')
  await page.getByLabel('Поиск').fill(title)
  await page.getByRole('row', { name: title }).getByRole('link', { name: /Открыть заявку/ }).click()
  await expect(page.getByRole('heading', { name: title })).toBeVisible()
}

/** Решение организатора: выбрать вариант, при необходимости написать комментарий, сохранить */
export async function decide(page: Page, button: 'Утвердить' | 'На доработку' | 'Отклонить', comment?: string) {
  await page.getByRole('button', { name: button }).click()
  if (comment) await page.getByLabel(/Оставьте комментарий/).fill(comment)
  await page.getByRole('button', { name: 'Сохранить решение' }).click()
}
