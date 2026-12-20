import { expect, test, type Page } from '@playwright/test'

async function reportPhishing(page: Page) {
  await page.getByRole('radio', { name: 'Сообщить о фишинге' }).check()
  await page.getByRole('button', { name: 'Проверить решение' }).click()
  await expect(page.getByRole('heading', { name: 'Задание пройдено' })).toBeVisible()
}

async function register(page: Page, name: string) {
  const email = `e2e-${Date.now()}-${Math.floor(Math.random() * 1000)}@example.org`
  const password = 'a long Playwright test passphrase'
  await page.goto('/auth?mode=register')
  await page.getByLabel('Имя', { exact: true }).fill(name)
  await page.getByLabel('Электронная почта').fill(email)
  await page.getByLabel('Пароль', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Создать аккаунт' }).click()
  await expect(page.getByRole('heading', { name: new RegExp(name) })).toBeVisible()
  return { email, password }
}

async function login(page: Page, email: string, password: string) {
  await page.goto('/auth')
  await page.getByLabel('Электронная почта').fill(email)
  await page.getByLabel('Пароль', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Войти', exact: true }).click()
}

test('learning requires registration: guests are redirected and can register', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Кибербезопасность')
  await expect(page.getByText('Можно начать без регистрации')).toHaveCount(0)
  await page.getByRole('link', { name: 'Начать обучение' }).click()
  await expect(page).toHaveURL(/\/auth/)
  await expect(page.getByRole('button', { name: 'Демо-аккаунт' })).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Продолжить как гость' })).toHaveCount(0)
  await page.goto('/missions')
  await expect(page).toHaveURL(/\/auth/)
  const { email, password } = await register(page, 'Стажёр')
  await expect(page).toHaveURL(/\/dashboard/)
  await page.getByRole('navigation').getByRole('link', { name: 'Академия' }).click()
  await page.getByRole('link', { name: /Фишинг и обман/ }).click()
  await expect(page.getByRole('heading', { name: 'Проверка по независимому каналу' })).toBeVisible()
  await page.getByRole('article').filter({ hasText: 'Письмо с подвохом' }).getByRole('link', { name: 'Открыть' }).click()
  await reportPhishing(page)
  await expect(page.getByText('Правильных решений: 1 из 1 · +25 XP')).toBeVisible()
  await page.getByRole('button', { name: 'Пройти снова' }).click()
  await reportPhishing(page)
  await expect(page.getByText('Награда за эту активность уже получена.')).toBeVisible()
  await page.getByRole('navigation').getByRole('link', { name: 'Личный кабинет' }).click()
  await expect(page.getByRole('heading', { name: 'Достижения' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('listitem').filter({ hasText: 'Письмо с подвохом' }).filter({ hasText: '+25 XP' })).toHaveCount(1)
  await expect(page.getByText('Первый шаг', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Выйти' }).click()
  await expect(page).toHaveURL(/\/auth/)
  await login(page, email, password)
  await page.getByRole('navigation').getByRole('link', { name: 'Личный кабинет' }).click()
  await expect(page.getByRole('listitem').filter({ hasText: 'Письмо с подвохом' }).filter({ hasText: '+25 XP' })).toHaveCount(1)
})

test('all interactive mechanics return explanations and requests go to the account API', async ({ page }) => {
  await register(page, 'Практик')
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
  const request = page.waitForRequest(request => request.url().endsWith('/api/attempts'))
  await page.getByRole('button', { name: 'Проверить решение' }).click()
  expect((await request).postData()).not.toContain(sample)
  await expect(page.getByText('Задание пройдено')).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('cyberlab.guest.v1'))).toBeNull()

  await page.goto('/missions/privacy-call')
  await page.getByRole('switch', { name: 'Камера' }).check()
  await page.getByRole('switch', { name: 'Микрофон' }).check()
  await page.getByRole('button', { name: 'Проверить решение' }).click()
  await expect(page.getByText('Задание пройдено')).toBeVisible()

  await page.goto('/missions/spot-shop')
  await page.getByRole('checkbox', { name: 'Новый адрес · deals.invalid' }).check()
  await page.getByRole('button', { name: 'Проверить решение' }).click()
  await expect(page.getByText(/Правильный выбор.*личную карту/)).toBeVisible()

  // The module test stays locked until every mini-game of the lesson is done.
  await page.goto('/academy/accounts/quiz')
  await expect(page.getByText('Сначала пройдите все мини-игры урока')).toBeVisible()
})

test('mobile menu, theme and workspace after registration', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/auth')
  await page.getByRole('button', { name: 'Включить светлую тему' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await register(page, 'Мобильный стажёр')
  await page.getByRole('button', { name: 'Открыть меню' }).click()
  await page.getByRole('navigation').getByRole('link', { name: 'Тренажёры' }).click()
  await expect(page.getByRole('heading', { name: 'Тренажёры', exact: true })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
})

test('lesson games show the cast, grade ordered actions and persist rewards', async ({ page }) => {
  await register(page, 'Игрок')
  await page.goto('/academy/accounts')
  await expect(page.getByRole('heading', { name: 'Мини-игры урока' })).toHaveCount(3)
  await expect(page.locator('.lesson-game-link')).toHaveCount(9)
  await expect(page.getByText('Мини-игра-тест откроется после всех мини-игр урока')).toBeVisible()
  // Visual-novel scene: the active speaker is highlighted and the line advances step by step.
  const scene = page.locator('.dialogue.vn').first()
  await expect(scene).toBeVisible()
  await expect(scene.locator('.vn-name')).toHaveText('Шум')
  await expect(scene.locator('.vn-active')).toHaveCount(1)
  const firstLine = await scene.locator('.vn-box p').first().textContent()
  await scene.getByRole('button', { name: 'Продолжить диалог' }).click()
  const secondLine = await scene.locator('.vn-box p').first().textContent()
  expect(secondLine).not.toBe(firstLine)
  await expect(scene.locator('.vn-active .comic-speaker')).toHaveText(await scene.locator('.vn-name').innerText())
  await expect(scene.locator('.vn-illustration img')).toHaveAttribute('src', '/mascots/scenes/lesson-accounts-1.webp')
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

test('decision cards wait for every answer and allow corrections', async ({ page }) => {
  await register(page, 'Визуал')
  await page.goto('/academy/phishing/games/game-friend-catch')
  const verify = page.getByRole('button', { name: 'Проверить решение' })
  const reject = page.getByRole('button', { name: 'Отклонить', exact: true })
  for (let i = 0; i < 8; i++) {
    await expect(verify).toBeDisabled()
    await reject.click()
  }
  await expect(verify).toBeEnabled()
  await verify.click()
  await expect(page.getByText('Есть что разобрать')).toBeVisible()
  await page.getByRole('button', { name: 'Пройти снова' }).click()
  await expect(verify).toBeDisabled()
  await expect(page.getByText('Карточка 1 из 8')).toBeVisible()
  await reject.click()
  await page.getByRole('button', { name: 'Карточка 1, решение принято', exact: true }).click()
  await expect(reject).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Принять в друзья' }).click()
  await page.getByRole('button', { name: 'Карточка 1, решение принято', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Принять в друзья' })).toHaveAttribute('aria-pressed', 'true')
})

test('network connections are exclusive and the snapshot can be uncovered', async ({ page }) => {
  await register(page, 'Картограф')
  await page.goto('/academy/devices/games/game-network-map')
  for (const destination of ['Wi-Fi кафе', 'Домашний Wi-Fi']) {
    await page.getByRole('button', { name: 'Телефон', exact: true }).click()
    await page.getByRole('button', { name: destination, exact: true }).click()
    await expect(page.locator('.net-line.is-on')).toHaveCount(1)
  }
  await expect(page.getByRole('button', { name: 'Телефон → домашний Wi-Fi', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Телефон', exact: true }).click()
  await page.getByRole('button', { name: 'Домашний Wi-Fi', exact: true }).click()
  await expect(page.locator('.net-line.is-on')).toHaveCount(0)

  await page.goto('/academy/privacy/games/game-privacy-reveal')
  const address = page.getByRole('button', { name: 'Табличка с домашним адресом' })
  await address.focus()
  await address.press('Enter')
  await expect(address).toHaveAttribute('aria-pressed', 'true')
  await expect(address.getByText('Скрыто')).toBeVisible()
  await expect(address.locator('img')).toHaveCount(0)
  await address.press('Enter')
  await expect(address).toHaveAttribute('aria-pressed', 'false')
  await expect(address.getByText('Луговая, 12')).toBeVisible()
})

test('module test stays locked until the lesson mini-games are completed', async ({ page }) => {
  await register(page, 'Аккуратный')
  for (const module of ['accounts', 'phishing', 'privacy', 'devices']) {
    await page.goto(`/academy/${module}/quiz`)
    await expect(page.getByText('Сначала пройдите все мини-игры урока')).toBeVisible()
    await expect(page.locator('.quiz-content')).toHaveCount(0)
  }
})

test('build game assembles a passing password and rejects trap parts', async ({ page }) => {
  await register(page, 'Конструктор')
  await page.goto('/academy/accounts/games/game-build-mail-password')
  await expect(page.locator('.build-field')).toBeVisible()
  const palette = page.getByRole('button', { name: /^(кит-бегает|лампа-в-космосе|трамвай42|фонарь!|пико2019|пароль123|люблю-орехи|59|#)$/ })
  await expect(palette).toHaveCount(9)
  for (const part of await palette.all()) await part.click()
  await page.getByRole('button', { name: 'Проверить решение' }).click()
  await expect(page.getByText('Есть что разобрать')).toBeVisible()
  await page.getByRole('button', { name: 'Собрать заново' }).click()
  for (const part of ['кит-бегает', 'фонарь!', 'трамвай42', '59', '#']) {
    await page.getByRole('button', { name: part, exact: true }).click()
  }
  await expect(page.locator('.build-preview')).toContainText('кит-бегает')
  await page.getByRole('button', { name: 'Проверить решение' }).click()
  await expect(page.getByRole('heading', { name: 'Задание пройдено' })).toBeVisible()
})
