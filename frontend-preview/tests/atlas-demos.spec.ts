import { expect, test } from '@playwright/test'

const reports = ['Bandung', 'Jakarta'].map((region, i) => ({
  id: 'kode-' + i,
  region,
  title: i ? 'Lampu halte' : 'Jalan rusak',
  category: 'Infrastruktur',
  created_at: '2026-12-04T10:00:00Z',
  publication: 'disetujui',
  body: 'Keterangan ' + region,
  stage: 'Ditanggapi',
  history: [
    { kind: 'disetujui', date: '2026-12-04T10:00:00Z', note: 'Catatan internal' },
    { kind: 'Ditanggapi', date: '2026-12-04T11:00:00Z', note: 'Tanggapan ' + region },
  ],
}))

for (const width of [1440, 390]) {
  test('demo beranda D–F ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 })
    await page.route('https://aspirasilens-test.invalid/**', (route) =>
      route.fulfill({ json: route.request().url().endsWith('/al_list') ? reports : [] }),
    )
    await page.goto('/demo/beranda/d')
    const check = async () => {
      await expect(page.locator('.ad-welcome')).toHaveCount(0)
      await expect(page.locator('.ad')).not.toContainText('Catatan internal')
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    }
    await page.locator('.ad-pin').filter({ hasText: 'Bandung' }).click()
    await expect(page.locator('.ad-local')).toContainText('Jalan rusak')
    await check()
    await page.locator('.ad-local a[href="#pulse"]').click()
    await expect(page.locator('#pulse select[aria-label="Wilayah"]')).toHaveValue('Bandung')
    await page.locator('.ad-review a[title="The Civic Newspaper"]').click()
    await page.locator('.news-latest button').filter({ hasText: 'Jakarta' }).click()
    await expect(page.locator('.news-feature h2')).toHaveText('Lampu halte')
    await expect(page.locator('.news-caption')).toContainText('Tanggapan Jakarta')
    await check()
    await page.locator('.ad-review a[title="Indonesia in Motion"]').click()
    await page.locator('.story-next').first().click()
    await expect(page.locator('.story-track [aria-current]')).toHaveAttribute('href', '#bab-1')
    await page.locator('#bab-1 select').selectOption('Jakarta')
    await page.locator('.story-track a[href="#bab-3"]').click()
    await expect(page.locator('#bab-3')).toBeInViewport()
    await expect(page.locator('#bab-3')).toContainText('Lampu halte')
    await page.locator('.story-track a[href="#bab-4"]').click()
    await expect(page.locator('.story-track [aria-current]')).toHaveAttribute('href', '#bab-4')
    await expect(page.locator('#bab-4')).toContainText('Tanggapan Jakarta')
    await check()
    await page.locator('.story-skip').click()
    await expect(page.locator('#pulse')).toBeInViewport()
  })
}

test('animasi D bisa dilewati, tidak berulang pada refresh dan bisa diputar kembali', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.route('https://aspirasilens-test.invalid/**', (route) => route.fulfill({ json: [] }))
  await page.goto('/demo/beranda/d')
  const intro = page.locator('.ad-welcome')
  await expect(intro).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(intro).toHaveCount(0)
  await page.reload()
  await expect(page.locator('.ad-d')).toBeVisible()
  await expect(intro).toHaveCount(0)
  await page.getByRole('button', { name: 'Ulangi animasi selamat datang' }).click()
  await expect(intro).toBeVisible()
  await expect(intro).toHaveCount(0)
  await expect(page.locator('.ad-stats b').first()).toHaveText('0')
})
