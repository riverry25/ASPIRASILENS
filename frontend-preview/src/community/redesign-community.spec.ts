import { expect, test } from '@playwright/test'
import { publicItems, seedAspirations } from './data'

test('drill-down URL keeps source, period and region; compact view and contextual detail use the same records', async ({
  page
}) => {
  const records = publicItems(seedAspirations())
  const row = records.find((x) => x.region === 'Bandung' && x.date >= '2026-12-01')!
  const params = new URLSearchParams({
    wilayah: row.region,
    kategori: row.category,
    kanal: row.source,
    status: row.status,
    periode: '7',
    hingga: row.date
  })
  const start = new Date(row.date + 'T12:00:00Z')
  start.setUTCDate(start.getUTCDate() - 6)
  const expected = records.filter(
    (x) =>
      x.region === row.region &&
      x.category === row.category &&
      x.source === row.source &&
      x.status === row.status &&
      x.date >= start.toISOString().slice(0, 10) &&
      x.date <= row.date
  )
  await page.goto('/demo/aspirasi?' + params)
  await expect(page.locator('.cm-results')).toContainText(expected.length + ' aspirasi ditemukan')
  await expect(page.getByLabel('Wilayah', { exact: true })).toHaveValue(row.region)
  await page.getByRole('button', { name: 'Ringkas', exact: true }).click()
  await expect(page.locator('.cm-record-blurb')).toHaveCount(0)
  await page.locator('.cm-record').first().click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('Analisis teks simulasi')
  await expect(dialog).toContainText('Tanggapan instansi')
  await page.keyboard.press('Escape')
  await expect(page.getByLabel('Kategori', { exact: true })).toHaveValue(row.category)
})

test('mobile explorer has no horizontal page overflow, opens and dismisses the full-width dossier', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 })
  await page.goto('/demo/aspirasi?wilayah=Semarang')
  await page.locator('.cm-record').first().click()
  await expect(page.getByRole('dialog')).toBeVisible()
  expect(await page.getByRole('dialog').evaluate((el) => el.getBoundingClientRect().width)).toBeLessThanOrEqual(320)
  await page.getByRole('button', { name: 'Tutup detail' }).click()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})

test('map exploration returns to the filtered public list with its source and region', async ({ page }) => {
  await page.goto('/demo/aspirasi?wilayah=Bandung&kanal=Formulir+warga&periode=30')
  const total = await page.locator('.cm-results span').innerText()
  await page.getByRole('button', { name: 'Peta', exact: true }).click()
  const browse = page.getByRole('link', { name: 'Lihat Aspirasi Wilayah' })
  await expect(browse).toBeVisible()
  await browse.click()
  await expect(page.getByRole('button', { name: 'Daftar', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByLabel('Wilayah', { exact: true })).toHaveValue('Bandung')
  await expect(page.locator('.cm-results span')).toHaveText(total)
})
