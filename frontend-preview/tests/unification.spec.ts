import { test, expect } from '@playwright/test'

const id = '12345678-0000-4000-8000-000000000001'
const report = {
  id, title: 'Jalur pejalan kaki Bandung', body: 'Catatan akses jalan di sekitar pasar.',
  region: 'Bandung', category: 'Infrastruktur', publication: 'disetujui',
  stage: 'Ditanggapi', created_at: '2026-12-04T10:00:00Z',
  history: [{ kind: 'Ditanggapi', note: 'Petugas mencatat laporan.', date: '2026-12-05' }],
}
const active = { ...report, id: '12345678-0000-4000-8000-000000000002' }
const complete = { ...report, stage: 'Diselesaikan', title: 'Perbaikan selesai dicatat' }
const user = { id, aud: 'authenticated', email: 'instansi@example.invalid', app_metadata: {}, user_metadata: {} }

test('kanonis, data publik, kegagalan dan isolasi demo dengan screenshot', async ({ page }, info) => {
  let mode: 'ok' | 'error' | 'empty' = 'ok'
  let role = 'Pengunjung'
  let testReads = 0
  let rpcReads = 0
  await page.route('https://aspirasilens-test.invalid/**', async (route) => {
    const method = new URL(route.request().url()).pathname.split('/').at(-1)
    if (method === 'token') {
      role = 'Instansi'
      return route.fulfill({ json: { access_token: 'fixture-only', refresh_token: 'fixture-only', token_type: 'bearer', expires_in: 3600, user } })
    }
    if (method === 'aspirasi_uji') {
      testReads++
      return route.fulfill({ json: [] })
    }
    rpcReads++
    const args = route.request().postDataJSON()
    if (method === 'al_list' && mode === 'error') return route.fulfill({ status: 503, json: { message: 'Offline' } })
    const data = method === 'al_account' ? { role, alias: role === 'Instansi' ? 'Petugas Uji' : null, region: role === 'Instansi' ? 'Bandung' : null }
      : method === 'al_dashboard' ? [{ stage: report.stage, total: 1 }]
      : method === 'al_list' && mode !== 'empty' ? args.p_scope === 'instansi' ? [active, complete] : [report]
      : []
    return route.fulfill({ json: data })
  })
  await page.goto('/')
  await expect(page.getByText('1 dari 1 laporan pada arsip publik')).toBeVisible()
  await page.screenshot({ path: info.outputPath('01-beranda.png'), fullPage: true })
  await page.locator('.ll-report-grid h3 a').click()
  const detail = page.getByRole('main')
  await expect(detail).toContainText(report.history[0].note)
  await detail.getByRole('link', { name: /Buka di Aspirasi Publik/ }).click()
  await expect(page).toHaveURL(new RegExp('/aspirasi[?]id=' + id))
  await expect(page.locator('.md-detail').getByRole('heading', { name: report.title })).toBeVisible()
  await page.screenshot({ path: info.outputPath('03-aspirasi.png') })

  await page.goto('/TERHUBUNG/DASHBOARD/?wilayah=Bandung#main-content')
  await expect(page).toHaveURL(/dashboard[?]wilayah=Bandung#main-content$/)
  await expect(page.locator('.kpi-val').first()).toHaveText('1')
  await expect(page.locator('.ld-tools select[aria-label="Wilayah"]')).toHaveValue('Bandung')
  await page.getByRole('button', { name: 'Daftar wilayah' }).click()
  await expect(page.locator('.ld-list button')).toContainText('Bandung')
  await page.locator('.ld-list button').click()
  await expect(page.locator('.ld-tools select[aria-label="Wilayah"]')).toHaveValue('')
  await page.locator('.ld-tools select[aria-label="Kategori"]').selectOption(report.category)
  await page.locator('.ld-list button').click()
  await expect(page.locator('.ld-more')).toHaveAttribute('href', '/aspirasi?wilayah=Bandung&kategori=' + report.category)
  await expect(page.locator('.ld-story')).toHaveAttribute('href', '/laporan/' + id)
  await expect(page.getByRole('button', { name: 'Analisis', exact: true })).toHaveCount(0)
  await expect(page.locator('.cmd-deck')).toHaveCount(0)
  await page.getByRole('button', { name: 'Peta 3D' }).click()
  await page.locator('.ld-trend summary').click()
  await page.getByLabel('Tahap penanganan').selectOption(report.stage)
  await expect(page.locator('.ld-window')).toBeVisible()
  await expect(page.locator('.ld-total')).toContainText('1 aspirasi publik')
  await expect(page.locator('.ld-tools select[aria-label="Wilayah"]')).toHaveValue('Bandung')
  await page.goto('/kebutuhan?wilayah=Bandung')
  await expect(page.getByRole('heading', { name: 'Analisis Kebutuhan', exact: true }).first()).toBeVisible()
  await expect(page.getByText('Infrastruktur', { exact: true }).filter({ visible: true }).first()).toBeVisible()
  await page.screenshot({ path: info.outputPath('04-kebutuhan.png') })

  await page.goto('/terhubung/tidak-ada')
  await expect(page.getByRole('heading', { name: 'Halaman tidak ditemukan' })).toBeVisible()
  await page.goto('/instansi?wilayah=Bandung#main-content')
  await page.locator('#main-content').getByRole('link', { name: 'Masuk atau daftar' }).click()
  await page.getByLabel('Email', { exact: true }).fill(user.email)
  await page.getByLabel('Kata sandi').fill('contoh-fixture-test')
  await page.getByRole('button', { name: 'Masuk', exact: true }).click()
  await expect(page).toHaveURL(/instansi[?]wilayah=Bandung#main-content$/)
  await expect(page.getByRole('heading', { name: /Tanggapan Instansi/ })).toBeVisible()
  await expect(page.getByRole('heading', { name: active.title })).toBeVisible()
  await page.screenshot({ path: info.outputPath('05-instansi.png') })
  await page.getByRole('button', { name: 'Selesai', exact: true }).click()
  await expect(page.getByRole('heading', { name: complete.title })).toBeVisible()

  const beforeDemo = rpcReads
  await page.goto('/aspirasi?id=ASP-1201#main-content')
  await expect(page).toHaveURL(/[/]aspirasi[?]id=ASP-1201#main-content$/)
  await expect(page.getByRole('heading', { name: 'Aspirasi Publik', exact: true }).first()).toBeVisible()
  expect(rpcReads).toBeGreaterThan(beforeDemo)
  expect(testReads).toBe(0)
  await page.goto('/aspirasi?sumber=supabase')
  await expect(page).toHaveURL(/[/]aspirasi[?]sumber=supabase$/)
  expect(testReads).toBe(0)
  await page.goto('/uji/aspirasi-uji')
  await expect(page).toHaveURL(/uji[/]aspirasi-uji$/)
  await expect.poll(() => testReads).toBe(1)

  mode = 'error'
  await page.goto('/')
  await expect(page.getByRole('alert')).toContainText('Permintaan gagal')
  await expect(page.getByText('149', { exact: true })).toHaveCount(0)
  mode = 'empty'
  await page.getByRole('button', { name: 'Muat ulang' }).click()
  await expect(page.getByText('0 dari 0 laporan pada arsip publik')).toBeVisible()
})
