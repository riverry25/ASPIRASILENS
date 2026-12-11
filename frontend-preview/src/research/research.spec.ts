import { test, expect } from '@playwright/test'
import { answer, prompts } from './assistant-service'
import { articles, checkClaim, factCases, filterArticles, filterPrograms, programs } from './catalog'
import { categoryCounts, publicItems, seedAspirations } from '../community/data'

test('Kontrak direktori dan jawaban memakai koleksi sintetis yang sama', () => {
  const seed = seedAspirations(),
    pub = publicItems(seed),
    top = categoryCounts(pub)[0]
  expect(answer(prompts[1], seed).text).toContain(top.name + ' berada di urutan teratas dengan ' + top.value)
  expect(answer(prompts[1], []).text).toContain('Belum ada aspirasi')
  expect(answer('Pertanyaan yang belum tersedia', seed).ref).toBeUndefined()
  expect(filterPrograms('rimbun', { region: 'Bandung', category: 'Infrastruktur' })).toEqual([programs[0]])
  expect(filterPrograms('rimbun', { region: 'Medan' })).toEqual([])
  expect(filterArticles('kota', 'Informasi program', true, [articles[0].id])).toEqual([articles[0]])
  expect(new Set(factCases.map((c) => checkClaim(c.claim)?.verdict)).size).toBe(4)
  expect(checkClaim('Contoh baru tanpa rujukan')).toBeUndefined()
})
test('FactCheck menampilkan empat putusan, sumber, riwayat, dan abstensi URL', async ({ page }) => {
  await page.goto('/demo/factcheck')
  for (const c of factCases) {
    await page.getByRole('button', { name: c.title, exact: true }).click()
    await page.getByRole('button', { name: 'Periksa klaim', exact: true }).click()
    await expect(page.getByRole('heading', { name: c.verdict, exact: true })).toBeVisible()
    await expect(page.getByText(c.evidence[0].quote, { exact: true })).toBeVisible()
  }
  await page.getByRole('button', { name: 'Alamat URL', exact: true }).click()
  await page.getByLabel('Alamat untuk simulasi').fill('contoh teks')
  await page.getByRole('button', { name: 'Periksa klaim', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('format alamat')
  await page.getByLabel('Alamat untuk simulasi').fill('https://contoh.invalid/berkas')
  await page.getByRole('button', { name: 'Periksa klaim', exact: true }).click()
  await expect(page.getByText(/Masukan ini berada di luar katalog/)).toBeVisible()
  await expect(page.getByRole('button', { name: factCases[0].claim, exact: true })).toBeVisible()
})
test('Asisten menautkan sumber, membuka riwayat, dan dapat dihentikan', async ({ page }) => {
  await page.goto('/demo/assistant')
  await page.getByRole('button', { name: prompts[3], exact: true }).click()
  await expect(page.getByRole('link', { name: 'Jalur Rimbun', exact: true })).toBeVisible()
  await expect(page.locator('.r-balloon').last()).toContainText('8 dari 12 ruas')
  await page.getByRole('button', { name: 'Ulangi', exact: true }).click()
  await page.getByRole('button', { name: 'Hentikan', exact: true }).click()
  await expect(page.getByText('Respons dihentikan.', { exact: true }).last()).toBeVisible()
  await page.getByRole('button', { name: 'Percakapan baru', exact: true }).first().click()
  await page.getByRole('button', { name: 'Lampiran contoh', exact: true }).click()
  await page.getByLabel('Pesan Anda').fill('Bahan diskusi sintetis')
  await page.getByRole('button', { name: 'Kirim', exact: true }).click()
  await expect(page.locator('.r-balloon').last()).toContainText('AI sungguhan belum terhubung')
  await expect(page.getByText('Contoh lampiran sintetis', { exact: true })).toBeVisible()
  await page.getByRole('navigation', { name: 'Riwayat percakapan' }).getByRole('button', { name: prompts[3] }).click()
  await expect(page.getByRole('log')).toContainText(prompts[3])
})
test('Filter dan detail program mempertahankan unit serta konteks', async ({ page }) => {
  await page.goto('/demo/program')
  await page.getByLabel('Cari program').fill('Jalur')
  await page.getByRole('combobox', { name: 'Wilayah', exact: true }).selectOption('Medan')
  await expect(page.getByRole('heading', { name: 'Program belum ditemukan' })).toBeVisible()
  await page.getByRole('button', { name: 'Hapus filter' }).click()
  await page.getByRole('link', { name: 'Jalur Rimbun', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Realisasi fisik' })).toBeVisible()
  await expect(page.getByRole('progressbar', { name: 'Capaian Jalur Rimbun' })).toHaveAttribute('max', '12')
  await expect(page.getByRole('progressbar')).toHaveAttribute('value', '8')
  await expect(page.getByRole('heading', { name: 'Aspirasi terkait' })).toBeVisible()
  await page.getByRole('button', { name: 'Direktori program' }).click()
  await expect(page.locator('.r-program')).toHaveCount(programs.length)
})
test('Artikel dapat disimpan dan sumber dapat ditelusuri', async ({ page }) => {
  await page.goto('/demo/informasi')
  await page.getByRole('button', { name: 'Simpan artikel: ' + articles[0].title, exact: true }).click()
  await page.getByRole('button', { name: 'Tersimpan (1)', exact: true }).click()
  await page.getByRole('link', { name: 'Baca artikel', exact: true }).click()
  await expect(page.getByRole('heading', { name: articles[0].title, exact: true })).toBeVisible()
  await page.getByRole('link', { name: articles[0].reference, exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Jalur Rimbun', exact: true })).toBeVisible()
})
test('Setiap tahap metodologi dan kebijakan dapat dibuka', async ({ page }) => {
  await page.goto('/demo/transparansi')
  for (const label of ['Aspirasi', 'Validasi', 'Anonimisasi', 'NLP', 'Analisis', 'Verifikasi', 'Dashboard']) {
    await page.locator('.r-pipeline').getByRole('button', { name: label, exact: true }).click()
    await expect(page.locator('.r-stage-info h3')).toHaveText(label)
  }
  await page.getByText('Metode dan evaluasi model', { exact: true }).click()
  await expect(page.getByText(/Rule-based dan leksikon pernah dilaporkan/)).toBeVisible()
})
