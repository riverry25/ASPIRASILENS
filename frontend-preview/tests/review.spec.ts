import { test, expect, type Page } from '@playwright/test'
const paths = [
  '/review/atlas/a',
  '/demo/dashboard',
  '/demo/aspirasi',
  '/demo/aspirasi/baru',
  '/demo/aspirasi/saya',
  '/demo/kebutuhan',
  '/demo/factcheck',
  '/demo/assistant',
  '/demo/program',
  '/demo/informasi',
  '/demo/transparansi',
  '/demo/instansi',
  '/demo/moderasi',
  '/demo/laboratorium',
  '/demo/social-listening',
  '/demo/admin',
  '/demo/profil',
  '/demo/pengaturan',
  '/demo/login',
  '/demo/registrasi',
  '/demo/lupa-sandi',
  '/demo/reset-sandi',
  '/demo/panduan',
]
async function enter(page: Page, path: string) {
  await page.goto(path)
  const denied = page.getByRole('button', { name: /Coba sebagai/ })
  await expect(page.locator('h1').first()).toBeVisible()
  if (await denied.isVisible()) await denied.click()
}
for (const width of [1920, 1440, 1280, 768, 390, 320]) {
  test('Review semua halaman pada ' + width + ' px', async ({ page }, testInfo) => {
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
    for (const path of paths) {
      await enter(page, path)
      await page.waitForTimeout(120)
      await expect(page.locator('h1').first()).toBeVisible()
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)
      if (overflow) problems.push(path + ' melampaui layar ' + width + 'px')
      if (width === 1440 || width === 390)
        await page.screenshot({
          path: testInfo.outputPath((path.slice(1).replaceAll('/', '-') || 'beranda') + '.png'),
          animations: 'disabled',
        })
    }
    expect(problems).toEqual([])
  })
}
test('Navigasi atlas, pencarian, kondisi gagal, reset, dan akses langsung', async ({ page }) => {
  await enter(page, '/review/atlas/a')
  await expect(page).toHaveTitle('Atlas Nusantara · AspirasiLens')
  await page.getByRole('button', { name: 'Semarang', exact: true }).click()
  await expect(page.getByLabel('Wilayah', { exact: true })).toHaveValue('Semarang')
  await page.locator('#journey button').filter({ hasText: 'Tindak lanjut' }).click()
  await page.getByRole('link', { name: /Lihat cara klaim diperiksa/ }).click()
  await expect(page.locator('#evidence summary')).toBeInViewport()
  await page.getByRole('link', { name: 'Dashboard demo' }).click()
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
  await page.goto('/demo/admin')
  await expect(page.getByRole('button', { name: 'Coba sebagai Administrator' })).toBeVisible()
  await page.getByRole('button', { name: 'Coba sebagai Administrator' }).click()
  await page.getByRole('button', { name: 'Kontrol preview', exact: true }).first().click()
  await page.getByRole('button', { name: 'Reset Preview Data' }).click()
  await page.getByRole('button', { name: 'Ya, reset preview' }).click()
  await expect(page.getByRole('button', { name: 'Coba sebagai Administrator' })).toBeVisible()
})

test('Panduan menampilkan thumbnail aktual dan membuka peran simulasi yang dipilih', async ({ page }) => {
  await page.goto('/demo/panduan')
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
