import { expect, test, type Page } from '@playwright/test'

async function startChessGame(
  page: Page,
  difficultyLabel: RegExp,
  colorLabel: RegExp,
) {
  await page.goto('/game/chess')
  await expect(page.locator('h1')).toBeVisible()

  // Fill player name if Supabase leaderboard input is visible
  const nameInput = page.locator('#chess-setup-player-name')
  if (await nameInput.isVisible().catch(() => false)) {
    await nameInput.fill('AuditPlayer')
  }

  // Pick difficulty
  await page.getByRole('button', { name: difficultyLabel }).first().click()
  // Pick color
  await page.getByRole('button', { name: colorLabel }).first().click()
  // Start game
  await page.getByRole('button', { name: /jouer|commencer|start|play/i }).last().click()

  // Wait for interactive play board
  await expect(page.locator('#chess-play-board [role="grid"]')).toBeVisible()
}

async function getPlyCount(page: Page): Promise<number> {
  const text = await page
    .locator('#chess-play-board')
    .locator('..')
    .getByText(/^\d+\s*\/\s*\d+$/)
    .first()
    .textContent()
  const match = text?.match(/(\d+)\s*\/\s*(\d+)/)
  return match ? Number(match[2]) : 0
}

async function waitForPlyAtLeast(page: Page, minPly: number, timeout = 20_000) {
  await expect
    .poll(async () => getPlyCount(page), { timeout, intervals: [200, 400, 600] })
    .toBeGreaterThanOrEqual(minPly)
}

async function playClickMove(page: Page, from: string, to: string) {
  const board = page.locator('#chess-play-board [role="grid"]')
  await board.getByRole('gridcell', { name: from, exact: true }).click()
  await board.getByRole('gridcell', { name: to, exact: true }).click()
}

test.describe('Real Chess Playthroughs (All 4 Bots + Engine + UI)', () => {
  test.setTimeout(90_000)

  test('Game 1: Beginner bot (White) — 4 real moves, Hint, History nav, Resign & Post-Game Review', async ({
    page,
  }) => {
    const errors: string[] = []
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`)
    })

    await startChessGame(page, /débutant|beginner/i, /blancs|white/i)

    // Move 1: e2 -> e4
    const t0 = Date.now()
    await playClickMove(page, 'e2', 'e4')
    await waitForPlyAtLeast(page, 2)
    const botReply1Ms = Date.now() - t0
    console.log(`[Beginner] Bot reply 1: ${botReply1Ms}ms`)

    // Move 2: g1 -> f3
    await playClickMove(page, 'g1', 'f3')
    await waitForPlyAtLeast(page, 4)

    // Move 3: d2 -> d3
    await playClickMove(page, 'd2', 'd3')
    await waitForPlyAtLeast(page, 6)

    // Test Hint button
    const hintBtn = page.getByRole('button', { name: /indice|hint/i }).first()
    await expect(hintBtn).toBeEnabled()
    await hintBtn.click()
    // Hint highlights a target square with ring-amber-400
    await expect(
      page.locator('#chess-play-board [role="gridcell"].ring-amber-400'),
    ).toBeVisible({ timeout: 15_000 })

    // Test History navigation (Prev / Next)
    const prevBtn = page.getByRole('button', { name: /précédent|prev/i }).first()
    await prevBtn.click()
    await expect(
      page.locator('#chess-play-board').locator('..').getByText(/^5\s*\/\s*6$/),
    ).toBeVisible()
    const nextBtn = page.getByRole('button', { name: /suivant|next/i }).first()
    await nextBtn.click()
    await expect(
      page.locator('#chess-play-board').locator('..').getByText(/^6\s*\/\s*6$/),
    ).toBeVisible()

    // Resign and verify dedicated resigned label (NOT "Mate — bot wins")
    const resignBtn = page.getByRole('button', { name: /abandonner|resign/i }).first()
    await resignBtn.click()
    await expect(page.getByText(/abandon — le bot gagne|resigned — bot wins/i).first()).toBeVisible()

    expect(errors).toEqual([])
  })

  test('Game 2: Soufiane bot (White) — Book moves + Stockfish fallback', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`))

    await startChessGame(page, /soufiane/i, /blancs|white/i)

    // Play 1. e4, 2. Nf3, 3. Nc3 (tests Soufiane book + fallback)
    const t0 = Date.now()
    await playClickMove(page, 'e2', 'e4')
    await waitForPlyAtLeast(page, 2)
    console.log(`[Soufiane] Bot reply 1: ${Date.now() - t0}ms`)

    await playClickMove(page, 'g1', 'f3')
    await waitForPlyAtLeast(page, 4)

    await playClickMove(page, 'b1', 'c3')
    await waitForPlyAtLeast(page, 6)

    expect(errors).toEqual([])
  })

  test('Game 3: Intermediate bot (Player as Black) — Bot opens automatically as White', async ({
    page,
  }) => {
    const errors: string[] = []
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`))

    await startChessGame(page, /intermédiaire|intermediate/i, /noirs|black/i)

    // Bot must play move 1 automatically as White
    const t0 = Date.now()
    await waitForPlyAtLeast(page, 1)
    console.log(`[Intermediate as White] Opening move: ${Date.now() - t0}ms`)

    // Player replies as Black: 1... e5 or 1... d6 (d7->d6 is always legal against any White move 1!)
    await playClickMove(page, 'd7', 'd6')
    await waitForPlyAtLeast(page, 3)

    // Move 2 as Black: g8 -> f6 (or a7 -> a6 always legal)
    await playClickMove(page, 'a7', 'a6')
    await waitForPlyAtLeast(page, 5)

    expect(errors).toEqual([])
  })

  test('Game 4: Expert bot (White) + Drag & Drop move + Opening Name accuracy', async ({
    page,
  }) => {
    const errors: string[] = []
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`))

    await startChessGame(page, /expert/i, /blancs|white/i)

    // Opening name must NOT show "King's Pawn" before move 1 is played
    await expect(page.getByText(/king’s pawn|king's pawn/i)).toHaveCount(0)

    // Wait briefly for initial scrollIntoView to settle, then test real Drag & Drop e2 -> e4
    await page.waitForTimeout(350)
    const board = page.locator('#chess-play-board [role="grid"]')
    const fromCell = board.getByRole('gridcell', { name: 'e2', exact: true })
    const toCell = board.getByRole('gridcell', { name: 'e4', exact: true })
    const fromBox = await fromCell.boundingBox()
    const toBox = await toCell.boundingBox()
    expect(fromBox && toBox).toBeTruthy()

    await page.mouse.move(fromBox!.x + fromBox!.width / 2, fromBox!.y + fromBox!.height / 2)
    await page.mouse.down()
    await page.mouse.move(toBox!.x + toBox!.width / 2, toBox!.y + toBox!.height / 2, { steps: 10 })
    await page.mouse.up()

    const t0 = Date.now()
    await waitForPlyAtLeast(page, 2, 25_000)
    console.log(`[Expert] Bot reply 1 (after drag-and-drop e2->e4): ${Date.now() - t0}ms`)

    expect(errors).toEqual([])
  })

  test('Game 5: Mobile viewport (375x812) — zero horizontal overflow & playable move', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    await startChessGame(page, /débutant|beginner/i, /blancs|white/i)

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow).toBeLessThanOrEqual(1)

    await playClickMove(page, 'e2', 'e4')
    await waitForPlyAtLeast(page, 2)
  })
})
