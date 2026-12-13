import { expect, test, type Locator } from '@playwright/test'

function textContrast(locator: Locator) {
  return locator.evaluate((element) => {
    function color(value: string) {
      return (value.match(/[\d.]+/g) ?? []).map(Number)
    }
    function luminance(values: number[]) {
      const [r, g, b] = values.slice(0, 3).map((channel) => {
        const normalized = channel / 255
        return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4
      })
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }

    const foreground = luminance(color(getComputedStyle(element).color))
    for (let current: Element | null = element; current; current = current.parentElement) {
      const background = color(getComputedStyle(current).backgroundColor)
      if (background.length !== 3) continue
      const surface = luminance(background)
      return (Math.max(foreground, surface) + 0.05) / (Math.min(foreground, surface) + 0.05)
    }
    throw new Error('Permukaan solid untuk pengukuran kontras tidak ditemukan.')
  })
}

test('ajakan beranda, filter dasbor, dan navigasi aktif memiliki kontras teks yang cukup', async ({ page }) => {
  await page.route('https://aspirasilens-test.invalid/**', (route) => route.fulfill({ json: [] }))
  await page.goto('/')
  const primary = page.getByRole('link', { name: 'Sampaikan aspirasi', exact: true }).first()
  const secondary = page.getByRole('link', { name: 'Jelajahi atlas', exact: true })
  await expect(primary).toBeVisible()
  expect(await textContrast(primary)).toBeGreaterThanOrEqual(4.5)
  expect(await textContrast(secondary)).toBeGreaterThanOrEqual(4.5)

  await page.goto('/demo/dashboard')
  const active = page.getByRole('link', { name: 'Dashboard', exact: true })
  await expect(active).toBeVisible()
  expect(await textContrast(active)).toBeGreaterThanOrEqual(4.5)
  expect(await textContrast(page.getByLabel('Wilayah', { exact: true }))).toBeGreaterThanOrEqual(4.5)

  await page.goto('/demo/aspirasi?vista=Peta')
  await page.getByRole('button', { name: 'Lapisan & filter' }).click()
  const mapFilter = page.getByLabel('Wilayah', { exact: true })
  await expect(mapFilter).toBeVisible()
  expect(await textContrast(mapFilter)).toBeGreaterThanOrEqual(4.5)
})

test('rel navigasi dapat diringkas lewat keyboard serta tetap memberi nama pada tautan', async ({ page }) => {
  await page.goto('/demo/dashboard')
  const expand = page.getByRole('button', { name: 'Perluas sidebar' })
  await expand.focus()
  await expect(expand).toBeFocused()
  await expect(expand).toHaveAttribute('aria-expanded', 'false')
  await expect(page.getByRole('link', { name: 'Analisis Kebutuhan', exact: true })).toBeVisible()
  await page.keyboard.press('Enter')
  const collapse = page.getByRole('button', { name: 'Ringkas sidebar' })
  await expect(collapse).toBeFocused()
  await expect(collapse).toHaveAttribute('aria-expanded', 'true')
  await page.keyboard.press('Enter')
  await expect(expand).toHaveAttribute('aria-expanded', 'false')
})

test('dasbor desktop memasang filter dan inspektor di sisi kanvas tanpa scroll halaman', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/demo/dashboard')
  const area = page.getByRole('region', { name: 'AspirasiLens Geo Intelligence Command Deck' })
  const filter = area.getByRole('complementary', { name: 'Lapisan peta dan penyaring' })
  const map = area.locator('.cmd-map-frame')
  const inspector = area.locator('.cmd-right-panel')
  await expect(map).toBeVisible()
  await page.getByRole('button', { name: 'Lapisan & filter' }).click()
  await expect(filter).toBeVisible()
  await expect(inspector).toBeVisible()
  const [left, canvas, right] = await Promise.all([filter.boundingBox(), map.boundingBox(), inspector.boundingBox()])
  expect(left!.width).toBe(248)
  expect(right!.width).toBe(312)
  expect(left!.x + left!.width).toBeLessThanOrEqual(canvas!.x)
  expect(canvas!.x + canvas!.width).toBeLessThanOrEqual(right!.x)
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(901)
  const selectedMode = area.getByRole('group', { name: 'Mode visualisasi peta' }).locator('[aria-pressed="true"]')
  expect(await textContrast(selectedMode)).toBeGreaterThanOrEqual(4.5)
})

test('laci perangkat kecil menutup dengan Escape dan mengembalikan fokus', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/demo/dashboard')
  const filters = page.getByRole('button', { name: 'Lapisan & filter' })
  const inspector = page.getByRole('button', { name: 'Inspektor', exact: true })
  await expect(filters).toHaveAttribute('aria-expanded', 'false')
  await filters.click()
  await expect(filters).toHaveAttribute('aria-expanded', 'true')
  await page.getByLabel('Wilayah', { exact: true }).focus()
  await page.keyboard.press('Escape')
  await expect(filters).toBeFocused()
  await expect(filters).toHaveAttribute('aria-expanded', 'false')
  await inspector.click()
  await expect(inspector).toHaveAttribute('aria-expanded', 'true')
  await page.keyboard.press('Escape')
  await expect(inspector).toBeFocused()
  await expect(inspector).toHaveAttribute('aria-expanded', 'false')
})
