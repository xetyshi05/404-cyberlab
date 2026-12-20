import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { expect, test, type Locator, type Page } from '@playwright/test'
import type { Catalog } from '../src/model'

const catalog: Pick<Catalog, 'modules' | 'missions'> =
  JSON.parse(readFileSync(new URL('../../backend/app/content.json', import.meta.url), 'utf8'))

async function checkScene(region: Locator, scene: string) {
  const art = region.locator('img.comic-art')
  await expect(art).toHaveAttribute('src', `/mascots/scenes/${scene}.webp`)
  await art.scrollIntoViewIfNeeded()
  await expect.poll(() => art.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
}

function comic(page: Page) {
  return page.getByRole('region', { name: 'Сцена с командой' }).first()
}

async function register(page: Page) {
  await page.getByLabel('Имя', { exact: true }).fill('Игрок комиксов')
  await page.getByLabel('Электронная почта').fill(`mascots-${Date.now()}@example.org`)
  await page.getByLabel('Пароль', { exact: true }).fill('A long Playwright test passphrase')
  await page.getByRole('button', { name: 'Создать аккаунт' }).click()
  await expect(page).toHaveURL(/\/dashboard/)
}

test('mascot scenes contain distinct image files', () => {
  const directory = new URL('../public/mascots/scenes/', import.meta.url)
  const files = readdirSync(directory).filter(name => name.endsWith('.webp'))
  const checksums = files.map(name => createHash('sha256').update(readFileSync(new URL(name, directory))).digest('hex'))
  expect(new Set(checksums).size).toBe(files.length)
})

test('public and account scenes show different art and play dialogue on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  const story = comic(page)
  await checkScene(story, 'welcome')
  await expect(story.locator('.comic-speaker')).toHaveText('Лира')
  const next = story.getByRole('button', { name: 'Следующая реплика' })
  await next.focus()
  await next.press('Enter')
  await expect(story.locator('.comic-speaker')).toHaveText('Пико')
  await next.click()
  await expect(story.locator('.comic-speaker')).toHaveText('Шум')
  await story.getByRole('button', { name: 'Повторить разговор' }).click()
  await expect(story.locator('.comic-speaker')).toHaveText('Лира')
  await page.locator('.cast-card.mascot-piko summary').click()
  await expect(page.getByText('Я ношу лупу', { exact: false })).toBeVisible()

  await page.goto('/auth')
  await checkScene(comic(page), 'login')
  await page.getByRole('button', { name: 'Регистрация', exact: true }).click()
  await checkScene(comic(page), 'register')
  await register(page)

  for (const [path, scene] of [
    ['/dashboard', 'dashboard'], ['/profile', 'profile'], ['/academy', 'academy'], ['/missions', 'missions'],
  ]) {
    await page.goto(path)
    await checkScene(comic(page), scene)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  }
  await page.goto('/profile')
  await checkScene(page.getByRole('region', { name: 'Сцена с командой' }).nth(1), 'security')
  await page.getByRole('button', { name: 'Включить светлую тему' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')

  await page.goto('/missions/missing-story')
  await checkScene(page.getByRole('alert'), 'outage')
})

test('every mission, lesson chapter and quiz has its own illustration', async ({ page }) => {
  test.setTimeout(120_000)
  await page.goto('/auth?mode=register')
  await register(page)
  for (const module of catalog.modules) {
    await page.goto(`/academy/${module.id}`)
    for (const [index] of module.lesson.entries()) {
      await checkScene(page.getByRole('group', { name: 'Диалог команды' }).nth(index), `lesson-${module.id}-${index + 1}`)
    }
    await page.goto(`/academy/${module.id}/quiz`)
    await checkScene(comic(page), `quiz-${module.id}`)
  }
  for (const mission of catalog.missions) {
    await page.goto(`/missions/${mission.id}`)
    await checkScene(comic(page), `mission-${mission.id}`)
  }
})
