import { expect, test, type Page } from '@playwright/test'

const PASSWORD = 'correct horse battery'
const NEW_PASSWORD = 'quiet lantern studio'
const EMAIL = `e2e-${Date.now()}@example.org`
const NAME = 'E2E Стажёр'

async function solveFirstMission(page: Page) {
  await page.getByRole('navigation').getByRole('link', { name: 'Академия' }).click()
  await page.getByRole('link', { name: /Фишинг и обман/ }).click()
  await page.getByRole('article').filter({ hasText: 'Письмо с подвохом' }).getByRole('link', { name: 'Открыть' }).click()
  await page.getByRole('radio', { name: 'Сообщить о фишинге' }).check()
  await page.getByRole('button', { name: 'Проверить решение' }).click()
  await expect(page.getByRole('heading', { name: 'Задание пройдено' })).toBeVisible()
}

async function login(page: Page, password: string) {
  await page.goto('/auth')
  await page.getByLabel('Электронная почта').fill(EMAIL)
  await page.getByLabel('Пароль').fill(password)
  await page.getByRole('button', { name: 'Войти', exact: true }).click()
  await expect(page.getByRole('heading', { name: new RegExp(NAME) })).toBeVisible()
}

test('registered student keeps progress across re-login and can change password', async ({ page }) => {
  await page.goto('/auth?mode=register')
  await page.getByLabel('Имя').fill(NAME)
  await page.getByLabel('Электронная почта').fill(EMAIL)
  await page.getByLabel('Пароль').fill(PASSWORD)
  await page.getByRole('button', { name: 'Создать аккаунт' }).click()
  await expect(page.getByRole('heading', { name: new RegExp(NAME) })).toBeVisible()

  await solveFirstMission(page)
  await page.getByRole('navigation').getByRole('link', { name: 'Личный кабинет' }).click()
  await expect(page.getByRole('listitem').filter({ hasText: 'Письмо с подвохом' }).filter({ hasText: '+25 XP' })).toHaveCount(1)

  await page.getByRole('button', { name: 'Выйти' }).click()
  await expect(page).toHaveURL(/\/auth/)
  await login(page, PASSWORD)
  await page.getByRole('navigation').getByRole('link', { name: 'Личный кабинет' }).click()
  await expect(page.getByRole('listitem').filter({ hasText: 'Письмо с подвохом' }).filter({ hasText: '+25 XP' })).toHaveCount(1)
  await expect(page.getByRole('heading', { name: 'Активные сессии' })).toBeVisible()
  await expect(page.getByText('Текущая сессия')).toBeVisible()

  const passwordForm = page.locator('form').filter({ hasText: 'Смена пароля' })
  await passwordForm.getByLabel('Текущий пароль').fill(PASSWORD)
  await passwordForm.getByLabel('Новый пароль').fill(NEW_PASSWORD)
  await passwordForm.getByRole('button', { name: 'Сменить пароль' }).click()
  await expect(page.getByText('Пароль обновлён. Другие сессии завершены.')).toBeVisible()

  await page.getByRole('button', { name: 'Выйти' }).click()
  await page.goto('/auth')
  await page.getByLabel('Электронная почта').fill(EMAIL)
  await page.getByLabel('Пароль').fill(PASSWORD)
  await page.getByRole('button', { name: 'Войти', exact: true }).click()
  await expect(page.getByRole('alert')).toHaveText('Неверная почта или пароль.')
  await page.getByLabel('Пароль').fill(NEW_PASSWORD)
  await page.getByRole('button', { name: 'Войти', exact: true }).click()
  await expect(page.getByRole('heading', { name: new RegExp(NAME) })).toBeVisible()
  await page.getByRole('navigation').getByRole('link', { name: 'Личный кабинет' }).click()
  await expect(page.getByRole('listitem').filter({ hasText: 'Письмо с подвохом' }).filter({ hasText: '+25 XP' })).toHaveCount(1)
})
