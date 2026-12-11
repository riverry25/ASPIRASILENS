import { test, expect } from '@playwright/test'
import { bucketsFor, exploreUrl, inSnapshot, rowDate, type GeoRow } from './geoData'
const base: GeoRow = {
  id: 't',
  title: 'Contoh jalur',
  body: 'Data uji',
  category: 'Infrastruktur',
  region: 'Bandung',
  stage: 'Diteruskan',
  publication: 'Publik',
  history: [],
}
test('tanggal, snapshot serta tautan wilayah mempertahankan ruang lingkup', () => {
  const rows: GeoRow[] = [
    { ...base, id: 'a', created_at: '2026-12-04T05:10:00Z' },
    {
      ...base,
      id: 'b',
      history: [
        { kind: 'review', date: '2026-12-08', note: '' },
        { kind: 'submit', date: '2026-12-01', note: '' },
      ],
    },
    { ...base, id: 'c', created_at: '2026-02-31' },
  ]
  expect(rowDate(rows[1])).toBe('2026-12-01')
  expect(rowDate(rows[2])).toBe('')
  expect(bucketsFor(rows).map((b) => b.count)).toEqual([1, 2])
  expect(rows.filter((r) => inSnapshot(r, '2026-12-01')).map((r) => r.id)).toEqual(['b'])
  expect(rows.filter((r) => inSnapshot(r, '')).length).toBe(3)
  expect(
    exploreUrl(
      '/demo/aspirasi',
      new URLSearchParams({ kanal: 'Forum simulasi' }),
      'Bandung',
      'Pendidikan',
      'Ditanggapi',
      '2026-12-09',
    ),
  ).toBe('/demo/aspirasi?kanal=Forum+simulasi&wilayah=Bandung&kategori=Pendidikan&status=Ditanggapi&hingga=2026-12-09')
})
test('WebGL memuat batas lokal dan mode peta regional', async ({ page }) => {
  await page.goto('/demo/dashboard')
  const deck = page.getByRole('region', { name: 'AspirasiLens Geo Intelligence Command Deck' })
  await expect(deck).toBeVisible()
  if (await deck.getByRole('button', { name: '3D Extrusion' }).isDisabled()) {
    test.skip(true, 'WebGL2 tidak tersedia pada browser ini')
  }
  await expect(deck.locator('.maplibregl-canvas')).toBeVisible()
  await deck.getByRole('button', { name: '2D Regional' }).click()
  await expect(deck.getByRole('button', { name: '2D Regional' })).toHaveAttribute('aria-pressed', 'true')
  await deck.getByRole('button', { name: 'Intensitas' }).click()
  await expect(deck.getByRole('button', { name: 'Intensitas' })).toHaveAttribute('aria-pressed', 'true')
  await deck.getByRole('button', { name: '3D Extrusion' }).click()
  await deck.getByRole('button', { name: 'Reset kamera peta' }).click()
})
test('fallback tanpa WebGL tetap menyaring wilayah, waktu, KPI, dan drill-down', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...args: unknown[]) {
      if (kind === 'webgl' || kind === 'webgl2') return null
      return Reflect.apply(original, this, [kind, ...args])
    } as typeof original
  })
  await page.goto('/demo/dashboard')
  const deck = page.locator('.cmd-deck')
  await expect(deck.getByText(/Peta 2D lokal aktif/)).toBeVisible()
  await expect(deck.getByRole('button', { name: '3D Extrusion' })).toBeDisabled()
  const list = deck.locator('.cmd-left-rail')
  await list.getByRole('button', { name: /Bandung/ }).click()
  await expect(page.getByLabel('Wilayah', { exact: true })).toHaveValue('Bandung')
  const before = Number(await page.locator('.cm-kpis strong').first().innerText())
  const slider = deck.getByRole('slider', { name: 'Batas waktu peta' })
  await slider.focus()
  await page.keyboard.press('Home')
  await page.keyboard.press('ArrowRight')
  await expect(page).toHaveURL(/hingga=/)
  await expect
    .poll(async () => Number(await page.locator('.cm-kpis strong').first().innerText()))
    .toBeLessThan(before)
  const drill = deck.getByRole('link', { name: 'Lihat Aspirasi Wilayah' })
  await expect(drill).toHaveAttribute('href', /wilayah=Bandung/)
  await expect(drill).toHaveAttribute('href', /hingga=/)
  await deck.getByRole('tab', { name: 'Terbaru' }).click()
  await expect(deck.locator('.cmd-tab-body a').first()).toHaveAttribute('href', /id=ASP-/)
})
test('jejaring topik dapat dicari, diperbesar, dibuka, dan direset', async ({ page }) => {
  await page.goto('/demo/kebutuhan')
  await page.getByRole('link', { name: 'Jejaring', exact: true }).click()
  const graph = page.getByRole('region', { name: 'Eksplorasi jejaring topik' })
  await graph.getByRole('textbox', { name: 'Cari simpul jaringan' }).fill('trotoar')
  await graph
    .getByRole('button', { name: /Trotoar ramah kursi roda/i })
    .first()
    .click()
  await expect(graph.locator('.geo-readout')).toContainText('Sentimen')
  await expect(graph.locator('.geo-readout a').first()).toHaveAttribute('href', /id=ASP-/)
  await graph.getByRole('button', { name: 'Perbesar jaringan' }).click()
  await expect(graph.getByText('125%')).toBeVisible()
  await graph.getByRole('button', { name: 'Reset jaringan' }).click()
  await expect(graph.getByRole('textbox', { name: 'Cari simpul jaringan' })).toHaveValue('')
  await graph.getByRole('button', { name: 'Wilayah & tahap' }).click()
  await expect(graph.getByRole('heading', { name: 'Jaringan pengetahuan' })).toBeVisible()
})

test('mode analisis mempertahankan filter dan pilihan graf saat dinavigasi dengan keyboard', async ({ page }) => {
  await page.goto('/demo/kebutuhan?wilayah=Bandung')
  const nav = page.getByRole('navigation', { name: 'Tampilan analisis' })
  const network = nav.getByRole('link', { name: 'Jejaring' })
  await network.focus()
  await expect(network).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(network).toHaveAttribute('aria-current', 'page')
  await expect(page).toHaveURL(/wilayah=Bandung/)

  const graph = page.getByRole('region', { name: 'Eksplorasi jejaring topik' })
  await graph.getByRole('textbox', { name: 'Cari simpul jaringan' }).fill('jalan')
  await graph.getByRole('button', { name: 'Perbesar jaringan' }).click()
  await nav.getByRole('link', { name: 'Peta' }).click()
  const map = page.getByRole('region', { name: 'AspirasiLens Geo Intelligence Command Deck' })
  await expect(map).toBeVisible()
  await expect(graph).toBeHidden()
  await expect(page.getByLabel('Wilayah', { exact: true })).toHaveValue('Bandung')
  await page.goBack()
  await expect(graph.getByRole('textbox', { name: 'Cari simpul jaringan' })).toHaveValue('jalan')
  await expect(graph.getByText('125%')).toBeVisible()
  await expect(map).toBeHidden()
})
test('ponsel mulai dalam 2D dan menyediakan kontrol lapisan', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/demo/dashboard')
  const deck = page.locator('.cmd-deck')
  await expect(deck.getByRole('button', { name: '2D Regional' })).toHaveAttribute('aria-pressed', 'true')
  await deck.getByRole('button', { name: 'Lapisan & filter' }).click()
  await expect(deck.getByLabel('Indikator volume')).toBeVisible()
  await deck.getByRole('button', { name: 'Lapisan & filter' }).click()
  await deck.getByLabel('Kecepatan waktu').selectOption('2')
  await deck.getByRole('button', { name: 'Periode berikutnya' }).click()
  await expect(page).toHaveURL(/hingga=/)
  await deck.getByRole('button', { name: 'Periode sebelumnya' }).click()
  await expect(page).not.toHaveURL(/hingga=/)
})
