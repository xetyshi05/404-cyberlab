import { expect, test, type Page } from '@playwright/test'

async function reportPhishing(page: Page) {
  await page.getByRole('radio', { name: 'Сообщить о фишинге' }).check()
  await page.getByRole('button', { name: 'Проверить решение' }).click()
  await expect(page.getByRole('heading', { name: 'Задание пройдено' })).toBeVisible()
}

test('guest learns, practices, receives feedback and retains progress after reload', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Кибербезопасность')
  await page.getByRole('link', { name: 'Начать обучение' }).click()
  await expect(page.getByRole('heading', { name: 'Ваш учебный кабинет' })).toBeVisible()
  await page.getByRole('navigation').getByRole('link', { name: 'Академия' }).click()
  await page.getByRole('link', { name: /Фишинг и обман/ }).click()
  await expect(page.getByRole('heading', { name: 'Проверка по независимому каналу' })).toBeVisible()
  await page.getByRole('article').filter({ hasText: 'Письмо с подвохом' }).getByRole('link', { name: 'Открыть' }).click()
  await reportPhishing(page)
  await expect(page.getByText('Правильных решений: 1 из 1 · +25 XP')).toBeVisible()
  await page.getByRole('button', { name: 'Пройти снова' }).click()
  await reportPhishing(page)
  await expect(page.getByText('Награда за эту активность уже получена.')).toBeVisible()
  await page.getByRole('link', { name: 'Личный кабинет' }).click()
  await expect(page.getByRole('heading', { name: 'Достижения' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('listitem').filter({ hasText: 'Письмо с подвохом' }).filter({ hasText: '+25 XP' })).toHaveCount(1)
  await expect(page.getByText('Первый шаг', { exact: true })).toBeVisible()
})

test('all interactive mechanics and a mixed quiz return explanations', async ({ page }) => {
  await page.goto('/missions/chat-friend')
  await expect(page.getByRole('button', { name: 'Проверить решение' })).toBeDisabled()
  await page.getByRole('button', { name: 'Уточнить, можно ли созвониться' }).click()
  await expect(page.getByText('Сейчас не могу говорить.', { exact: false })).toBeVisible()
  await page.getByRole('radio', { name: 'Позвонить по сохранённому номеру' }).check()
  await page.getByRole('button', { name: 'Проверить решение' }).click()
  await expect(page.getByText('Верное решение')).toBeVisible()

  await page.goto('/missions/password-builder')
  const sample = 'temporary exercise sample'
  await page.getByLabel('Учебный пароль').fill(sample)
  await expect(page.getByText('Типичные слова, даты и последовательности легко предугадать.')).toBeVisible()
  await page.getByRole('radio', { name: 'Уникальный длинный пароль из менеджера' }).check()
  const request = page.waitForRequest(request => request.url().endsWith('/api/guest/grade'))
  await page.getByRole('button', { name: 'Проверить решение' }).click()
  expect((await request).postData()).not.toContain(sample)
  await expect(page.getByText('Задание пройдено')).toBeVisible()
  const guestData = await page.evaluate(() => localStorage.getItem('cyberlab.guest.v1'))
  expect(guestData).not.toContain(sample)

  await page.goto('/missions/privacy-call')
  await page.getByRole('switch', { name: 'Камера' }).check()
  await page.getByRole('switch', { name: 'Микрофон' }).check()
  await page.getByRole('button', { name: 'Проверить решение' }).click()
  await expect(page.getByText('Задание пройдено')).toBeVisible()

  await page.goto('/missions/spot-shop')
  await page.getByRole('checkbox', { name: 'Новый адрес · deals.invalid' }).check()
  await page.getByRole('button', { name: 'Проверить решение' }).click()
  await expect(page.getByText(/Правильный выбор.*личную карту/)).toBeVisible()

  await page.goto('/academy/accounts/quiz')
  for (const label of [
    'Заменить пароль в обоих сервисах на разные', 'Многофакторная аутентификация',
    'В менеджере паролей', 'Отклонить и проверить сеансы через официальный сервис',
    'Несколько случайных несвязанных слов',
  ]) await page.getByLabel(label, { exact: true }).check()
  await page.getByRole('checkbox', { name: 'Уникальный пароль', exact: true }).check()
  await page.getByRole('button', { name: 'Завершить тест' }).click()
  await expect(page.getByText('Правильных решений: 5 из 5 · +60 XP')).toBeVisible()
})

test('account progress persists across logout and login', async ({ page }) => {
  const email = `test-${Date.now()}@example.org`
  const password = 'a long Playwright test passphrase'
  await page.goto('/auth?mode=register')
  await page.getByLabel('Имя', { exact: true }).fill('Стажёр')
  await page.getByLabel('Электронная почта').fill(email)
  await page.getByLabel('Пароль', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Создать аккаунт' }).click()
  await expect(page.getByRole('heading', { name: 'Привет, Стажёр!' })).toBeVisible()
  await page.goto('/missions/mail-inbox')
  await reportPhishing(page)
  await page.goto('/profile')
  await page.getByRole('button', { name: 'Выйти' }).click()
  await expect(page.getByRole('heading', { name: 'Личный кабинет' })).toBeVisible()
  await page.goto('/auth')
  await page.getByLabel('Электронная почта').fill(email)
  await page.getByLabel('Пароль', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Войти', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Привет, Стажёр!' })).toBeVisible()
  await page.goto('/profile')
  await expect(page.getByRole('listitem').filter({ hasText: 'Письмо с подвохом' }).filter({ hasText: '+25 XP' })).toHaveCount(1)
})

test('mobile menu, theme and isolated demo account', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/auth')
  await page.getByRole('button', { name: 'Включить светлую тему' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await page.getByRole('button', { name: 'Демо-аккаунт' }).click()
  await expect(page.getByRole('heading', { name: 'Привет, Демо-стажёр!' })).toBeVisible()
  await page.getByRole('button', { name: 'Открыть меню' }).click()
  await page.getByRole('navigation').getByRole('link', { name: 'Тренажёры' }).click()
  await expect(page.getByRole('heading', { name: 'Тренажёры', exact: true })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
})

test('lesson games show the cast, grade ordered actions and persist rewards', async ({ page }) => {
  await page.goto('/academy/accounts')
  await expect(page.getByRole('heading', { name: 'Мини-игры урока' })).toHaveCount(3)
  await expect(page.locator('.lesson-game-link')).toHaveCount(6)
  await page.getByRole('link', { name: /Шкафчики Пико/ }).click()
  await page.getByText('Спросить Пико').click()
  await expect(page.getByText('Сравнивайте пометки о паролях', { exact: false })).toBeVisible()
  await page.getByRole('button', { name: 'Почта · тот же пароль' }).click()
  await page.getByRole('button', { name: 'Магазин · пароль из утечки' }).click()
  await page.getByRole('button', { name: 'Проверить решение' }).click()
  await expect(page.getByText('Правильных решений: 1 из 1 · +10 XP')).toBeVisible()
  await page.getByRole('link', { name: 'Следующая мини-игра' }).click()
  await expect(page.getByRole('heading', { name: 'Новый замок' })).toBeVisible()
  await page.getByRole('button', { name: 'Новый уникальный пароль' }).click()
  await page.getByRole('button', { name: 'Проверить решение' }).click()
  await expect(page.getByRole('heading', { name: 'Задание пройдено' })).toBeVisible()

  await page.goto('/academy/accounts/games/game-manager-route')
  await expect(page.getByRole('button', { name: 'Проверить решение' })).toBeDisabled()
  await page.getByRole('button', { name: 'Сохранить пароль в записи менеджера', exact: true }).click()
  await page.getByRole('button', { name: 'Убрать шаг 1: Сохранить пароль в записи менеджера' }).click()
  await page.getByRole('button', { name: 'Открыть запись нового сервиса в менеджере', exact: true }).click()
  await page.getByRole('button', { name: 'Создать случайный пароль для сервиса', exact: true }).click()
  await page.getByRole('button', { name: 'Сохранить пароль в записи менеджера', exact: true }).click()
  await page.getByRole('button', { name: 'Проверить решение' }).click()
  await expect(page.getByRole('heading', { name: 'Задание пройдено' })).toBeVisible()
  await page.getByRole('link', { name: 'К уроку' }).click()
  await expect(page).toHaveURL(url => url.pathname === '/academy/accounts' && url.hash === '#section-1')
  await page.reload()
  await expect(page.getByRole('link', { name: /От генератора до сейфа.*Пройдено/ })).toBeVisible()
  await page.goto('/profile')
  await expect(page.getByRole('link', { name: 'От генератора до сейфа' })).toHaveAttribute('href', '/academy/accounts/games/game-manager-route')
})

test('all thematic quizzes include all three mascots', async ({ page }) => {
  for (const module of ['accounts', 'phishing', 'privacy', 'devices']) {
    await page.goto(`/academy/${module}/quiz`)
    const quiz = page.locator('.quiz-content')
    for (const name of ['Лира', 'Пико', 'Шум']) {
      await expect(quiz.getByText(name, { exact: true }).first()).toBeVisible()
    }
  }
})
