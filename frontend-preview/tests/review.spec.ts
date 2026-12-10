import { test, expect, type Page } from '@playwright/test'
import { mkdirSync } from 'node:fs'
const paths = [
  '/',
  '/dashboard',
  '/aspirasi',
  '/aspirasi/baru',
  '/aspirasi/saya',
  '/kebutuhan',
  '/factcheck',
  '/assistant',
  '/program',
  '/informasi',
  '/transparansi',
  '/instansi',
  '/moderasi',
  '/laboratorium',
  '/social-listening',
  '/admin',
  '/profil',
  '/pengaturan',
  '/login',
  '/registrasi',
  '/lupa-sandi',
  '/reset-sandi',
  '/preview-guide',
]
async function enter(page: Page, path: string) {
  await page.goto(path)
  const denied = page.getByRole('button', { name: /Coba sebagai/ })
  await expect(page.locator('h1').first()).toBeVisible()
  if (await denied.isVisible()) await denied.click()
}
for (const width of [1920, 1440, 1280, 768, 390, 320]) {
  test('Review semua halaman pada ' + width + ' px', async ({ page }) => {
    test.setTimeout(180000)
    const problems: string[] = []
    page.on('pageerror', (e) => problems.push(e.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') problems.push(msg.text())
    })
    page.on('request', (r) => {
      const url = new URL(r.url())
      if (['http:', 'https:'].includes(url.protocol) && url.hostname !== 'localhost')
        problems.push('Permintaan eksternal ' + url.hostname)
    })
    await page.setViewportSize({ width, height: width <= 390 ? 844 : 960 })
    const captureFolder = width === 390 ? 'review/redesign/routes/mobile' : 'review/redesign/routes/desktop'
    if (width === 1440 || width === 390) mkdirSync(captureFolder, { recursive: true })
    for (const path of paths) {
      await enter(page, path)
      await page.waitForTimeout(120)
      await expect(page.locator('h1').first()).toBeVisible()
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)
      if (overflow) problems.push(path + ' melampaui layar ' + width + 'px')
      if (width === 1440 || width === 390)
        await page.screenshot({
          path: captureFolder + '/' + (path.slice(1).replaceAll('/', '-') || 'beranda') + '.png',
          animations: 'disabled',
        })
    }
    expect(problems).toEqual([])
  })
}
test('Navigasi atlas, pencarian, kondisi gagal, reset, dan akses langsung', async ({ page }) => {
  await enter(page, '/')
  await page.getByRole('button', { name: 'Wilayah berikutnya' }).click()
  await expect(page.locator('.atlas-readout')).toContainText('Semarang')
  await page.getByRole('button', { name: 'Alur NLP' }).click()
  await page.getByRole('button', { name: 'Bukti', exact: true }).click()
  await expect(page.locator('.atlas-flow h3')).toHaveText('Bukti')
  await page.getByRole('link', { name: 'Buka Mode Demo (Simulasi)' }).click()
  await page.getByRole('button', { name: 'Pencarian global' }).click()
  await page.getByRole('textbox', { name: 'Halaman atau aspirasi' }).fill('FactCheck')
  await page
    .getByRole('dialog')
    .getByRole('link', { name: /AI FactCheck/ })
    .click()
  await expect(page).toHaveURL(/factcheck/)
  await page.getByRole('button', { name: 'Kontrol preview', exact: true }).first().click()
  await page.getByLabel('Kondisi halaman aplikasi').selectOption('Gagal')
  await page.getByRole('button', { name: 'Tutup', exact: true }).click()
  await page.getByRole('button', { name: 'Coba lagi' }).click()
  await expect(page.locator('main h1')).toHaveText('AI FactCheck')
  await page.goto('/admin')
  await expect(page.getByRole('button', { name: 'Coba sebagai Administrator' })).toBeVisible()
  await page.getByRole('button', { name: 'Coba sebagai Administrator' }).click()
  await page.getByRole('button', { name: 'Kontrol preview', exact: true }).first().click()
  await page.getByRole('button', { name: 'Reset Preview Data' }).click()
  await page.getByRole('button', { name: 'Ya, reset preview' }).click()
  await expect(page.getByRole('button', { name: 'Coba sebagai Administrator' })).toBeVisible()
})

test('Panduan menampilkan thumbnail aktual dan membuka peran simulasi yang dipilih', async ({ page }) => {
  await page.goto('/preview-guide')
  await page.getByRole('searchbox', { name: 'Cari halaman atau peran' }).fill('Moderation')
  const card = page.getByRole('button', { name: /Moderation Center/ })
  await expect(card).toBeVisible()
  const thumb = card.locator('img')
  await thumb.scrollIntoViewIfNeeded()
  await expect.poll(() => thumb.evaluate((image) => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
  await card.click()
  await expect(page).toHaveURL(/moderasi$/)
  await expect(page.getByRole('button', { name: 'Coba sebagai Moderator' })).toHaveCount(0)
})
