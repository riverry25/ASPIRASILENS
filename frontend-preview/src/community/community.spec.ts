import { test, expect, type Page } from '@playwright/test'
import {
  categoryCounts,
  counts,
  createAspiration,
  emptyDraft,
  hasPersonalData,
  institutionItems,
  moderate,
  publicItems,
  regions,
  respond,
  seedAspirations,
  validateStep,
} from './data'
test.use({ viewport: { width: 1440, height: 1000 } })
test('fixture komunitas stabil, relasi dan agregat konsisten', () => {
  const data = seedAspirations(),
    visible = publicItems(data)
  expect(seedAspirations()).toEqual(data)
  expect(new Set(data.map((a) => a.id)).size).toBe(data.length)
  expect(categoryCounts(visible).reduce((total, c) => total + c.value, 0)).toBe(visible.length)
  expect(counts(visible, 'region')).toHaveLength(regions.length)
  expect(data.every((a) => a.history.length > 0)).toBe(true)
  expect(visible.every((a) => a.publication === 'Publik')).toBe(true)
})
test('service menguji role, privasi, dan yurisdiksi', () => {
  const items = seedAspirations(),
    draft = {
      ...emptyDraft,
      title: 'Lampu zebra silang',
      body: 'Lampu penyeberangan perlu diperiksa setiap pekan.',
    }
  expect(validateStep(2, { ...draft, body: 'Singkat' }, false)).toContain('24')
  expect(hasPersonalData('demo@example.invalid')).toBe(true)
  expect(() => createAspiration(items, draft, true, 'Pengunjung')).toThrow()
  const created = createAspiration(items, draft, true, 'Masyarakat')
  expect(created.publication).toBe('Menunggu')
  expect(() => moderate(created, 'Publik', 'Layak dipublikasikan', 'Instansi')).toThrow()
  expect(() =>
    moderate({ ...created, body: 'demo@example.invalid' }, 'Publik', 'Periksa kontak', 'Moderator'),
  ).toThrow()
  const approved = moderate(created, 'Publik', 'Konten fiktif dan relevan', 'Moderator')
  expect(publicItems([approved])).toHaveLength(1)
  expect(() =>
    respond({ ...approved, region: 'Medan' }, 'Sudah dicatat untuk ditinjau', 'Instansi'),
  ).toThrow()
  expect(() => respond(approved, 'Sudah dicatat untuk ditinjau', 'Administrator')).toThrow()
  const answered = respond(approved, 'Sudah dicatat untuk ditinjau', 'Instansi')
  expect(answered.status).toBe('Ditanggapi')
  expect(answered.history.at(-1)?.note).toBe('Sudah dicatat untuk ditinjau')
  expect(institutionItems([answered, created])).toEqual([answered])
})
async function changeRole(page: Page, role: string) {
  await page.locator('.topbar .user-switch').click()
  await page.getByLabel('Peran simulasi').selectOption(role)
  await page.keyboard.press('Escape')
}
async function go(page: Page, path: string) {
  const link = page.locator('.sidebar nav a[href="' + path + '"]')
  const title = await link.getAttribute('aria-label') ?? await link.innerText()
  await link.click()
  await expect(page.getByRole('heading', { level: 1, exact: true, name: title.trim() })).toBeVisible()
}
test('alur warga → moderasi → tanggapan instansi → pelacakan warga', async ({ page }) => {
  await page.goto('/demo/aspirasi/baru')
  await page.getByRole('button', { name: 'Coba sebagai Masyarakat' }).click()
  await page.getByRole('button', { name: 'Lanjutkan' }).click()
  await expect(page.getByRole('alert')).toContainText('8 karakter')
  const title = 'Trotoar sintetis untuk alur peninjauan'
  await page.getByLabel('Judul aspirasi').fill(title)
  await page.getByRole('button', { name: 'Lanjutkan' }).click()
  await page.getByLabel('Wilayah', { exact: true }).selectOption('Bandung')
  await page.getByRole('button', { name: 'Lanjutkan' }).click()
  await page
    .getByLabel('Deskripsi aspirasi')
    .fill('Warga demo mengusulkan perbaikan trotoar di sekitar halte.')
  await page.getByRole('button', { name: 'Lanjutkan' }).click()
  await page.getByRole('button', { name: 'Lampirkan contoh' }).click()
  await page.getByLabel('Saya menggunakan informasi fiktif').check()
  await page.getByRole('button', { name: 'Lanjutkan' }).click()
  await page.getByRole('button', { name: 'Kirim aspirasi simulasi' }).click()
  await page.getByRole('link', { name: 'Lacak aspirasi' }).click()
  await expect(page.getByRole('dialog')).toContainText(title)
  await page.keyboard.press('Escape')
  await go(page, '/demo/aspirasi')
  await page.getByRole('textbox', { name: 'Cari aspirasi' }).fill(title)
  await expect(page.locator('.cm-results')).toContainText('0 aspirasi')
  await changeRole(page, 'Moderator')
  await go(page, '/demo/moderasi')
  await expect(page.locator('.cm-work section h2').first()).toHaveText(title)
  await page.getByLabel('Alasan keputusan').fill('Lolos pemeriksaan untuk publikasi simulasi.')
  await page.getByRole('button', { name: 'Simpan keputusan' }).click()
  await changeRole(page, 'Instansi')
  await go(page, '/demo/instansi')
  await expect(page.locator('.cm-work section h2').first()).toHaveText(title)
  await page
    .getByLabel('Catatan tanggapan atau bukti tindak lanjut')
    .fill('Pemeriksaan trotoar dijadwalkan dalam simulasi.')
  await page.getByRole('button', { name: 'Catat tanggapan' }).click()
  await changeRole(page, 'Masyarakat')
  await go(page, '/demo/aspirasi/saya')
  await page.getByRole('textbox', { name: 'Cari aspirasi' }).fill(title)
  await page.locator('.cm-record').click()
  await expect(page.getByRole('dialog')).toContainText('Pemeriksaan trotoar dijadwalkan dalam simulasi.')
  await expect(page.getByRole('dialog').locator('.cm-status').first()).toHaveText('Ditanggapi')
})
test('eksplorasi aspirasi dapat disaring, diurutkan, dipaginasi, dan dibuka', async ({ page }) => {
  await page.goto('/demo/aspirasi')
  await page.getByRole('button', { name: 'Halaman berikutnya' }).click()
  await expect(page.locator('.cm-pagination')).toContainText('Halaman 2')
  await page.getByLabel('Urutkan').selectOption('Judul A–Z')
  await expect(page.locator('.cm-pagination')).toContainText('Halaman 1')
  await page.getByLabel('Wilayah', { exact: true }).selectOption('Bandung')
  await page.getByLabel('Kategori', { exact: true }).selectOption('Infrastruktur')
  await expect(page.locator('.cm-location').first()).toContainText('Bandung')
  await page.locator('.cm-record').first().click()
  await expect(page.getByRole('dialog')).toContainText('Riwayat penanganan')
  await page.keyboard.press('Escape')
  await page.getByRole('textbox', { name: 'Cari aspirasi' }).fill('kata-tanpa-kecocokan')
  await expect(page.locator('.cm-empty')).toBeVisible()
})
test('filter analitik memperbarui KPI dari data yang sama', async ({ page }) => {
  await page.goto('/demo/dashboard')
  await page.getByLabel('Periode', { exact: true }).selectOption('90 hari')
  const visible = publicItems(seedAspirations())
  await expect(page.locator('.cm-kpis strong').first()).toHaveText(String(visible.length))
  await page.getByLabel('Wilayah', { exact: true }).selectOption('Medan')
  await expect(page.locator('.cm-kpis strong').first()).toHaveText(
    String(visible.filter((a) => a.region === 'Medan').length),
  )
  await go(page, '/demo/kebutuhan')
  await page.getByLabel('Pembanding').selectOption('Makassar')
  await expect(page.getByRole('heading', { name: 'Perbandingan wilayah' })).toBeVisible()
})
