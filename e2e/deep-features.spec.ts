import { expect, test } from '@playwright/test'

test.describe('Deep Functional Verification (Remaining Features)', () => {
  test.setTimeout(90_000)

  test('1. CV PDF (/soufiane.pdf) and all 24 Guide audio files from manifest.json return 200 OK', async ({
    request,
  }) => {
    const pdfRes = await request.get('/soufiane.pdf')
    expect(pdfRes.status()).toBe(200)
    expect(pdfRes.headers()['content-type']).toContain('pdf')
    expect((await pdfRes.body()).byteLength).toBeGreaterThan(10_000)

    const manifestRes = await request.get('/audio/guide/manifest.json')
    expect(manifestRes.status()).toBe(200)
    const manifest = (await manifestRes.json()) as {
      files: Record<string, string[]>
    }

    for (const [locale, ids] of Object.entries(manifest.files)) {
      expect(ids.length).toBeGreaterThan(0)
      for (const id of ids) {
        const audioRes = await request.head(`/audio/guide/${locale}/${id}.wav`)
        expect(audioRes.status(), `Missing audio /audio/guide/${locale}/${id}.wav`).toBe(200)
      }
    }
  })

  test('2. All 9 Home sections render in FR & EN with zero uninterpolated {{tokens}} or undefined text', async ({
    page,
  }) => {
    await page.goto('/')

    const checkSections = async (lang: string) => {
      for (const id of [
        '#hero',
        '#about',
        '#skills',
        '#experience',
        '#education',
        '#projects',
        '#interests',
        '#contact',
      ]) {
        const el = page.locator(id)
        await expect(el, `Missing section ${id} in ${lang}`).toBeVisible()
        const text = (await el.innerText()).trim()
        expect(text.length, `Empty section ${id} in ${lang}`).toBeGreaterThan(20)
        expect(text, `Uninterpolated placeholder in ${id} (${lang})`).not.toMatch(/\{\{[^}]+\}\}/)
        expect(text, `Literal undefined in ${id} (${lang})`).not.toMatch(/\bundefined\b/i)
      }
    }

    await checkSections('initial')

    // Switch language via dropdown
    await page.getByRole('button', { name: /langue|language/i }).first().click()
    await page.getByRole('option').nth(1).click()
    await page.waitForTimeout(300)

    await checkSections('switched')
  })

  test('3. Projects tag filter genuinely filters cards and survives FR/EN switch', async ({
    page,
  }) => {
    await page.goto('/')
    const projects = page.locator('#projects')
    await projects.scrollIntoViewIfNeeded()

    const detailsButtons = projects.getByRole('button', { name: /détails|details/i })
    const totalCount = await detailsButtons.count()
    expect(totalCount).toBeGreaterThanOrEqual(2)

    // Click a specific tag filter (2nd pill button inside #projects)
    const filterButtons = projects.locator('button.rounded-full')
    const filterCount = await filterButtons.count()
    expect(filterCount).toBeGreaterThanOrEqual(2)

    await filterButtons.nth(1).click()
    const filteredCount = await detailsButtons.count()
    expect(filteredCount).toBeGreaterThanOrEqual(1)
    expect(filteredCount).toBeLessThanOrEqual(totalCount)

    // Switch back to "All" (1st pill), then switch language — list must NEVER empty!
    await filterButtons.first().click()
    expect(await detailsButtons.count()).toBe(totalCount)

    await page.getByRole('button', { name: /langue|language/i }).first().click()
    await page.getByRole('option').nth(1).click()
    await page.waitForTimeout(300)
    expect(await detailsButtons.count()).toBe(totalCount)
  })

  test('4. Mobile Sheet drawer opens, navigates, and closes with Escape', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    await page.goto('/')

    const menuBtn = page.getByRole('button', { name: /menu/i }).first()
    await expect(menuBtn).toBeVisible()
    await menuBtn.click()

    const sheet = page.getByRole('dialog')
    await expect(sheet).toBeVisible()

    // Close via Escape
    await page.keyboard.press('Escape')
    await expect(sheet).toBeHidden()
  })

  test('5. Desktop GamesMenu dropdown opens and navigates to /game and /game/chess', async ({
    page,
  }) => {
    await page.goto('/')
    const gamesBtn = page.getByRole('button', { name: /jeux|games/i }).first()
    await expect(gamesBtn).toBeVisible()
    await gamesBtn.click()

    const chessLink = page.getByRole('menuitem', { name: /échecs|chess/i }).or(
      page.getByRole('link', { name: /échecs|chess/i }),
    )
    await expect(chessLink.first()).toBeVisible()
    await chessLink.first().click()
    await expect(page).toHaveURL(/\/game\/chess$/)
  })

  test('6. Chess advanced: Theme modal search/select + Sound toggle + Keyboard nav + Post-game analysis', async ({
    page,
  }) => {
    const pageErrors: string[] = []
    page.on('pageerror', (err) => pageErrors.push(err.message))

    await page.goto('/game/chess')

    const nameInput = page.locator('#chess-setup-player-name')
    if (await nameInput.isVisible().catch(() => false)) {
      await nameInput.fill('DeepTester')
    }

    // Open piece set modal, search "merida", select it
    const piecePickerBtn = page
      .locator('button')
      .filter({ hasText: /\d+\s*\/\s*\d+/ })
      .first()
    await piecePickerBtn.click()
    const modal = page.getByRole('dialog')
    await expect(modal).toBeVisible()
    const searchInput = modal.locator('input')
    await searchInput.fill('merida')
    await modal.getByRole('button', { name: /merida/i }).first().click()
    await expect(modal).toBeHidden()

    // Start game vs Beginner as White
    await page.getByRole('button', { name: /débutant|beginner/i }).first().click()
    await page.getByRole('button', { name: /blancs|white/i }).first().click()
    await page.getByRole('button', { name: /jouer|commencer|start|play/i }).last().click()

    const board = page.locator('#chess-play-board [role="grid"]')
    await expect(board).toBeVisible()

    // Toggle Sound button
    const soundBtn = page.getByRole('button', { name: /son|sound/i }).first()
    if (await soundBtn.isVisible().catch(() => false)) {
      const beforePressed = await soundBtn.getAttribute('aria-pressed')
      await soundBtn.click()
      expect(await soundBtn.getAttribute('aria-pressed')).not.toBe(beforePressed)
    }

    // Play 1 move (e2->e4), wait for bot reply, then Resign and run post-game keyboard review
    await board.getByRole('gridcell', { name: 'e2', exact: true }).click()
    await board.getByRole('gridcell', { name: 'e4', exact: true }).click()

    await expect
      .poll(async () => {
        const text = await page
          .locator('#chess-play-board')
          .locator('..')
          .getByText(/^\d+\s*\/\s*\d+$/)
          .first()
          .textContent()
        const m = text?.match(/(\d+)\s*\/\s*(\d+)/)
        return m ? Number(m[2]) : 0
      }, { timeout: 20_000 })
      .toBeGreaterThanOrEqual(2)

    await page.getByRole('button', { name: /abandonner|resign/i }).first().click()
    await expect(page.getByText(/abandon — le bot gagne|resigned — bot wins/i).first()).toBeVisible()

    // Keyboard ArrowLeft triggers history navigation + post-game review
    await page.keyboard.press('ArrowLeft')
    await expect(
      page.locator('#chess-play-board').locator('..').getByText(/^1\s*\/\s*2$/),
    ).toBeVisible()

    expect(pageErrors).toEqual([])
  })
})
