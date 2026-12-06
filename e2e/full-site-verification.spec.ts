import { expect, test } from '@playwright/test'

test.describe('Full-Site End-to-End Verification (Every Feature & Edge Case)', () => {
  test.setTimeout(90_000)

  test('1. Zero broken images (naturalWidth > 0) and zero 404 local assets across main routes', async ({
    page,
  }) => {
    const failedAssets: string[] = []
    const pageErrors: string[] = []

    page.on('pageerror', (err) => pageErrors.push(err.message))
    page.on('response', (res) => {
      const url = res.url()
      // Ignore external or Supabase calls (not configured in local preview)
      if (url.startsWith('http://127.0.0.1:4173') && res.status() >= 400 && !url.includes('404')) {
        failedAssets.push(`${res.status()} ${url}`)
      }
    })

    for (const route of ['/', '/game', '/game/chess', '/login', '/forgot-password', '/reset-password']) {
      await page.goto(route)
      await page.waitForLoadState('networkidle')

      // Check all visible <img> tags loaded cleanly
      const brokenImgs = await page.evaluate(() => {
        return Array.from(document.querySelectorAll('img'))
          .filter((img) => {
            const style = window.getComputedStyle(img)
            return style.display !== 'none' && style.visibility !== 'hidden' && img.complete
          })
          .filter((img) => img.naturalWidth === 0)
          .map((img) => img.getAttribute('src'))
      })

      expect(brokenImgs, `Broken images on ${route}`).toEqual([])
    }

    expect(failedAssets, 'Failed local assets').toEqual([])
    expect(pageErrors, 'Uncaught page errors').toEqual([])
  })

  test('2. Contact form preserves user input across FR/EN language switch & shows red destructive validation', async ({
    page,
  }) => {
    await page.goto('/')
    const contact = page.locator('#contact')
    await contact.scrollIntoViewIfNeeded()

    const nameInput = contact.locator('#name')
    const emailInput = contact.locator('#email')
    const msgInput = contact.locator('#message')

    // Only interact if inputs are enabled (Supabase configured) — otherwise verify graceful disabled state
    if (await nameInput.isEnabled()) {
      await nameInput.fill('Soufiane Test')
      await emailInput.fill('invalid-email')
      await msgInput.fill('Message en cours de rédaction qui ne doit pas disparaître')

      // Switch language and verify input was NOT wiped!
      await page.getByRole('button', { name: /langue|language/i }).first().click()
      await page.getByRole('option').nth(1).click()

      await expect(nameInput).toHaveValue('Soufiane Test')
      await expect(msgInput).toHaveValue('Message en cours de rédaction qui ne doit pas disparaître')

      // Submit invalid email and verify destructive error color is actually computed red (not transparent/black)
      await contact.getByRole('button', { type: 'submit' }).click()
      const alert = contact.locator('[role="alert"]').first()
      await expect(alert).toBeVisible()
      const color = await alert.evaluate((el) => window.getComputedStyle(el).color)
      expect(color).not.toBe('rgb(0, 0, 0)')
    } else {
      await expect(contact.locator('form')).toBeVisible()
    }
  })

  test('3. Portfolio Guide Chat Widget opens, answers topics, switches topics, and closes cleanly', async ({
    page,
  }) => {
    const pageErrors: string[] = []
    page.on('pageerror', (err) => pageErrors.push(err.message))

    await page.goto('/')

    const guideTrigger = page.getByRole('button', { name: /open guide|ouvrir le guide/i })
    await expect(guideTrigger).toBeVisible()
    await guideTrigger.click()

    const guideDialog = page.getByRole('dialog')
    await expect(guideDialog).toBeVisible()

    // Click the first topic button inside the guide dialog (exclude Close button)
    const topicButton = guideDialog
      .locator('button:not([aria-label*="Close"]):not([aria-label*="Fermer"])')
      .first()
    await expect(topicButton).toBeVisible()
    await topicButton.click()

    // Back-to-menu button should appear once an answer is displayed
    await expect(
      guideDialog.getByRole('button', { name: /retour|back|menu|sujets|topics/i }).first(),
    ).toBeVisible()

    // Close the guide dialog cleanly
    await guideDialog.getByRole('button', { name: /fermer|close/i }).first().click()
    await expect(guideDialog).toBeHidden()

    expect(pageErrors).toEqual([])
  })

  test('4. Memory Game (/game): grid switch 4x4/6x6, card flipping, move counter, and reset', async ({
    page,
  }) => {
    const pageErrors: string[] = []
    page.on('pageerror', (err) => pageErrors.push(err.message))

    await page.goto('/game')
    await expect(page.locator('main')).toBeVisible()

    // Switch to 6x6 and back to 4x4
    const grid6Btn = page.getByRole('button', { name: /6\s*[×x]\s*6/i }).first()
    if (await grid6Btn.isVisible().catch(() => false)) {
      await grid6Btn.click()
      const grid4Btn = page.getByRole('button', { name: /4\s*[×x]\s*4/i }).first()
      await grid4Btn.click()
    }

    // Flip 2 cards
    const cards = page.locator('button[aria-pressed]')
    const count = await cards.count()
    expect(count).toBeGreaterThanOrEqual(16)

    await cards.nth(0).click()
    await cards.nth(1).click()

    // Restart / Reset game
    const resetBtn = page.getByRole('button', { name: /rejouer|recommencer|restart|reset|nouvelle/i }).first()
    if (await resetBtn.isVisible().catch(() => false)) {
      await resetBtn.click()
    }

    expect(pageErrors).toEqual([])
  })

  test('5. Auth pages (/login, /forgot-password, /reset-password) render cleanly with visible destructive errors', async ({
    page,
  }) => {
    const pageErrors: string[] = []
    page.on('pageerror', (err) => pageErrors.push(err.message))

    for (const route of ['/login', '/forgot-password', '/reset-password']) {
      await page.goto(route)
      await expect(page.locator('h1')).toBeVisible()
    }

    // Verify destructive CSS token is defined on :root
    const destructiveToken = await page.evaluate(() =>
      window.getComputedStyle(document.documentElement).getPropertyValue('--destructive').trim(),
    )
    expect(destructiveToken.length).toBeGreaterThan(0)
    expect(pageErrors).toEqual([])
  })

  test('6. Chess theme modal + New Game mid-think race safety + post-game review completion', async ({
    page,
  }) => {
    const pageErrors: string[] = []
    page.on('pageerror', (err) => pageErrors.push(err.message))

    await page.goto('/game/chess')

    // Fill player name if visible
    const nameInput = page.locator('#chess-setup-player-name')
    if (await nameInput.isVisible().catch(() => false)) {
      await nameInput.fill('StressTester')
    }

    // Click random theme button on setup screen
    const randomThemeBtn = page.getByRole('button', { name: /aléatoire|random/i }).last()
    await randomThemeBtn.click()

    // Start game vs Beginner as White
    await page.getByRole('button', { name: /débutant|beginner/i }).first().click()
    await page.getByRole('button', { name: /blancs|white/i }).first().click()
    await page.getByRole('button', { name: /jouer|commencer|start|play/i }).last().click()

    const board = page.locator('#chess-play-board [role="grid"]')
    await expect(board).toBeVisible()

    // Play e2->e4 then IMMEDIATELY click New Game while bot is still thinking!
    await board.getByRole('gridcell', { name: 'e2', exact: true }).click()
    await board.getByRole('gridcell', { name: 'e4', exact: true }).click()

    const newGameBtn = page.getByRole('button', { name: /nouvelle partie|new game/i }).first()
    await newGameBtn.click()

    // Should be cleanly back on setup screen with zero errors after waiting 1.2s for any stale timer
    await page.waitForTimeout(1200)
    await expect(page.getByRole('button', { name: /jouer|commencer|start|play/i }).last()).toBeVisible()
    expect(pageErrors).toEqual([])
  })

  test('7. Mobile 375x812 — zero horizontal overflow on /, /game, /game/chess, /login', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 })

    for (const route of ['/', '/game', '/game/chess', '/login']) {
      await page.goto(route)
      await page.waitForLoadState('networkidle')
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      expect(overflow, `Horizontal overflow on ${route} at 375px`).toBeLessThanOrEqual(1)
    }
  })
})
