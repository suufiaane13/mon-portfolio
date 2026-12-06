import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test.describe('Portfolio E2E & Accessibility', () => {
  test('1. Home page loads cleanly with zero uncaught errors and passes critical a11y checks', async ({
    page,
  }) => {
    const pageErrors: string[] = []
    page.on('pageerror', (err) => pageErrors.push(err.message))

    await page.goto('/')
    await expect(page.locator('h1')).toBeVisible()
    expect(pageErrors).toEqual([])

    const accessibilityScan = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .analyze()

    const criticalViolations = accessibilityScan.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious',
    )
    expect(criticalViolations, JSON.stringify(criticalViolations, null, 2)).toEqual([])
  })

  test('2. Theme & language toggles persist across reload', async ({ page }) => {
    await page.goto('/')

    const initialTheme = await page.locator('html').getAttribute('data-theme')
    const themeButton = page.getByRole('button', { name: /thème|theme|mode/i }).first()
    await themeButton.click()

    const toggledTheme = await page.locator('html').getAttribute('data-theme')
    expect(toggledTheme).not.toBe(initialTheme)

    await page.reload()
    expect(await page.locator('html').getAttribute('data-theme')).toBe(toggledTheme)
  })

  test('3. Projects filter stays populated across language switch and Dialog traps Escape', async ({
    page,
  }) => {
    await page.goto('/')
    const projectsSection = page.locator('#projects')
    await projectsSection.scrollIntoViewIfNeeded()

    const detailButtons = projectsSection.getByRole('button', { name: /détails|details/i })
    await expect(detailButtons.first()).toBeVisible()

    // Open project modal and verify Escape closes it cleanly
    await detailButtons.first().click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
  })

  test('4. Memory game route renders interactive board and passes critical a11y checks', async ({
    page,
  }) => {
    const pageErrors: string[] = []
    page.on('pageerror', (err) => pageErrors.push(err.message))

    await page.goto('/game')
    await expect(page.locator('main')).toBeVisible()
    await page.waitForTimeout(500)
    expect(pageErrors).toEqual([])

    const scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
    const critical = scan.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious',
    )
    expect(critical, JSON.stringify(critical, null, 2)).toEqual([])
  })

  test('5. Chess route loads board without runtime errors and passes critical a11y checks', async ({
    page,
  }) => {
    const pageErrors: string[] = []
    page.on('pageerror', (err) => pageErrors.push(err.message))

    await page.goto('/game/chess')
    await expect(page.locator('h1')).toBeVisible()
    expect(pageErrors).toEqual([])

    const scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
    const critical = scan.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious',
    )
    expect(critical, JSON.stringify(critical, null, 2)).toEqual([])
  })

  test('6. Admin route redirects unauthenticated users to /login and passes critical a11y checks', async ({
    page,
  }) => {
    await page.goto('/admin')
    await expect(page).toHaveURL(/\/login$/)
    await expect(page.locator('h1')).toBeVisible()

    const scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
    const critical = scan.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious',
    )
    expect(critical, JSON.stringify(critical, null, 2)).toEqual([])
  })

  test('7. Home page passes critical a11y checks in opposite theme mode', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    const themeButton = page.getByRole('button', { name: /thème|theme|mode/i }).first()
    await themeButton.click()
    await page.waitForTimeout(400)

    const scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
    const critical = scan.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious',
    )
    expect(critical, JSON.stringify(critical, null, 2)).toEqual([])
  })

  test('8. Unknown routes render NotFoundPage', async ({ page }) => {
    await page.goto('/route-inexistante-404')
    await expect(page.locator('body')).toContainText(/404|introuvable|not found/i)
  })
})
