import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import type { MiniGame } from '../src/model'

type GameFixture = MiniGame & { correct?: string[]; example?: string[] }
const games: GameFixture[] = JSON.parse(readFileSync(new URL('../../backend/app/games.json', import.meta.url), 'utf8'))

async function play(page: Page, game: GameFixture) {
  const board = page.locator('.game-board')
  const submit = page.getByRole('button', { name: 'Проверить решение' })
  await expect(submit).toBeDisabled()
  await expect.poll(() => board.locator('.game-art').evaluateAll((images: HTMLImageElement[]) =>
    images.length > 0 && images.every(img => img.complete && img.naturalWidth > 0))).toBe(true)
  if (game.mode === 'privacy-reveal') {
    const scene = board.locator('.photo-scene')
    const sceneBounds = (await scene.boundingBox())!
    const boardBounds = (await board.boundingBox())!
    expect(sceneBounds.x + sceneBounds.width).toBeLessThanOrEqual(boardBounds.x + boardBounds.width)
    for (const hotspot of await scene.getByRole('button').all()) {
      const bounds = (await hotspot.boundingBox())!
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(sceneBounds.x + sceneBounds.width)
    }
  }
  const solution = game.correct ?? game.example ?? []
  if (game.mode === 'friend-catch' || game.mode === 'banner-defense' || game.mode === 'sort') {
    const zones = game.zones ?? (game.mode === 'friend-catch' ? ['Отклонить', 'Принять в друзья'] : ['Оставить', 'Закрыть'])
    for (const [index, option] of game.options.entries()) {
      await expect(board.locator('.decision-stage h3')).toHaveText(option.label)
      await expect(submit).toBeDisabled()
      const target = board.getByRole('button', { name: zones[solution.includes(option.id) ? 1 : 0], exact: true })
      if (game.id === 'game-sort-recovery' && index === 0) {
        await board.locator('.decision-board').evaluate(element => element.scrollIntoView({ block: 'center' }))
        await board.locator('.decision-stage').dragTo(target, {
          scroll: 'none', steps: 12, sourcePosition: { x: 18, y: 18 }, targetPosition: { x: 18, y: 18 },
        })
      } else {
        await target.click()
      }
      await expect(board.getByRole('button', { name: `Карточка ${index + 1}, решение принято`, exact: true })).toBeVisible()
    }
  } else if (game.mode === 'network-map') {
    for (const id of solution) {
      const connection = game.options.find(option => option.id === id)!
      for (const nodeId of connection.nodes!) {
        const node = game.nodes!.find(node => node.id === nodeId)!
        await board.getByRole('group', { name: 'Карта сети' }).getByRole('button', { name: node.label, exact: true }).click()
      }
    }
    await expect(board.locator('.net-line.is-on')).toHaveCount(solution.length)
  } else {
    for (const id of solution) {
      const option = game.options.find(item => item.id === id)!
      await board.getByRole('button', { name: option.label, exact: true }).click()
    }
  }
  await expect(submit).toBeEnabled()
  await submit.click()
  await expect(page.getByRole('heading', { name: 'Задание пройдено' })).toBeVisible()
  await expect(page.locator('.review-summary')).toContainText(`+${game.xp} XP`)
}

for (const module of ['accounts', 'phishing', 'privacy', 'devices']) {
  test(`all ${module} mini-games are illustrated and pass through the account API`, async ({ page }) => {
    test.setTimeout(120_000)
    if (module === 'privacy' || module === 'phishing') await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/auth?mode=register')
    await page.getByLabel('Имя', { exact: true }).fill('Игрок')
    await page.getByLabel('Электронная почта').fill(`games-${module}-${Date.now()}@example.org`)
    await page.getByLabel('Пароль', { exact: true }).fill('A long Playwright test passphrase')
    await page.getByRole('button', { name: 'Создать аккаунт' }).click()
    await expect(page).toHaveURL(/\/dashboard/)
    for (const game of games.filter(item => item.module === module)) {
      await test.step(game.id, async () => {
        await page.goto(`/academy/${module}/games/${game.id}`)
        await expect(page.getByRole('heading', { level: 1, name: game.title })).toBeVisible()
        const comic = page.getByRole('region', { name: 'Сцена с командой' })
        const art = comic.locator('img')
        await expect(art).toHaveAttribute('src', `/mascots/scenes/${game.id}.webp`)
        await expect.poll(() => art.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width)
        await play(page, game)
      })
    }
    await page.goto(`/academy/${module}/quiz`)
    await expect(page.locator('.quiz-content')).toBeVisible()
  })
}
