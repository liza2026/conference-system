import { expect, test } from '@playwright/test'
import { fillApplication, login, register, uniqueEmail } from './helpers'

test('подача, поиск, изменение и отзыв заявки', async ({ page }) => {
  const email = uniqueEmail('app')
  await register(page, email)
  await login(page, email)

  await expect(page.getByText('Заявок пока нет.')).toBeVisible()

  // Подача (в форме нет загрузки файла, есть раздел «Тезисы работы»)
  await page.getByRole('link', { name: /Подать заявку/ }).click()
  await expect(page.getByRole('heading', { name: 'Тезисы работы' })).toBeVisible()
  await expect(page.locator('input[type=file]')).toHaveCount(0)
  await fillApplication(page, 'Модель насоса')
  await page.getByRole('button', { name: 'Подать заявку' }).click()

  await expect(page.getByRole('cell', { name: 'Модель насоса' })).toBeVisible()
  await expect(page.getByText('Подана')).toBeVisible()

  // Поиск без учёта регистра и сообщение «Ничего не найдено»
  await page.getByLabel('Поиск').fill('НАСОСА')
  await expect(page.getByRole('cell', { name: 'Модель насоса' })).toBeVisible()
  await page.getByLabel('Поиск').fill('такой работы нет')
  await expect(page.getByText('Ничего не найдено')).toBeVisible()
  await page.getByLabel('Поиск').fill('')
  await expect(page.getByRole('cell', { name: 'Модель насоса' })).toBeVisible()

  // Просмотр: на странице заявки видны тезисы
  await page.getByRole('link', { name: /Посмотреть заявку/ }).click()
  await expect(page.getByRole('heading', { name: 'Модель насоса' })).toBeVisible()
  await expect(page.getByText('Методы')).toBeVisible()

  // Изменение без правок: статус остаётся «Подана»
  await page.getByRole('link', { name: /Изменить заявку/ }).click()
  await page.reload()
  await expect(page.getByLabel(/Направление/)).toHaveValue('2')
  await expect(page.getByLabel(/Название работы/)).toHaveValue('Модель насоса')
  await page.getByRole('button', { name: 'Сохранить' }).click()
  await expect(page.getByRole('cell', { name: 'Модель насоса' })).toBeVisible()
  await expect(page.getByText('Подана')).toBeVisible()
  await expect(page.getByText('Изменена')).toHaveCount(0)

  // Изменение с правкой: статус «Изменена»
  await page.getByRole('link', { name: /Посмотреть заявку/ }).click()
  await page.getByRole('link', { name: /Изменить заявку/ }).click()
  await page.getByLabel(/Название работы/).fill('Новая модель насоса')
  await page.getByRole('button', { name: 'Сохранить' }).click()
  await expect(page.getByRole('cell', { name: 'Новая модель насоса' })).toBeVisible()
  await expect(page.getByText('Изменена')).toBeVisible()

  // Отзыв: сначала подтверждение, отмена ничего не меняет
  await page.getByRole('button', { name: /Отозвать заявку/ }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Отмена' }).click()
  await expect(page.getByText('Изменена')).toBeVisible()

  await page.getByRole('button', { name: /Отозвать заявку/ }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Отозвать' }).click()
  await expect(page.getByText('Отозвана')).toBeVisible()
  await expect(page.getByRole('button', { name: /Отозвать заявку/ })).toHaveCount(0)
})

test('форма не отправляется с пустыми полями', async ({ page }) => {
  const email = uniqueEmail('valid')
  await register(page, email)
  await login(page, email)

  await page.getByRole('link', { name: /Подать заявку/ }).click()
  await page.getByRole('button', { name: 'Подать заявку' }).click()
  await expect(page.getByText('Введите название работы')).toBeVisible()
  await expect(page.getByText('Выберите направление')).toBeVisible()
})
