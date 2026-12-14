import { test, expect } from '@playwright/test'
import { prepare, extract, buildNetwork } from '../src/connected/needsNetwork'
import { STAGE_ORDER } from '../src/styles/tokens'

const titles = [
  'Jalan berlubang',
  'Lampu jalan mati',
  'Drainase tersumbat',
  'Sampah menumpuk',
  'Pelayanan kesehatan',
  'Air bersih tidak mengalir',
  'Jembatan rusak',
  'Internet putus',
  'Trotoar rusak',
]
const regions = ['Bandung', 'Jakarta', 'Surabaya', 'Ambon', 'Semarang', 'Malang', 'Medan', 'Padang']
function fixture(count: number) {
  return Array.from({ length: count }, (_, i) => ({
    id: 'id-' + i,
    title: titles[i % titles.length],
    body: 'Mohon bantuan warga',
    history: [],
    publication: 'disetujui',
    category: ['Infrastruktur', 'Kesehatan', 'Lingkungan', 'Teknologi'][[0, 0, 2, 2, 1, 2, 0, 3, 0][i % 9]],
    stage: STAGE_ORDER[i % 5],
    region: regions[i % 8],
    created_at: '2026-12-01T12:00:00Z',
  }))
}
test('frasa, negasi, variasi dan uraian', () => {
  for (const [title, body, topic] of [
    ['Sama sama', 'Mohon perbaiki LAMPU jalan padam!', 'Lampu jalan mati'],
    ['Jalan tidak rusak', '', 'Jalan tidak rusak'],
    ['Jalan berlubang', '', 'Jalan rusak'],
    ['Kerusakan jalan', '', 'Jalan rusak'],
    ['Aspal rusak', '', 'Jalan rusak'],
    ['Drainase mampet', '', 'Drainase tersumbat'],
    ['Tolong', 'Sampah menumpuk', 'Sampah menumpuk'],
    ['Lampu jalan belum menyala', '', 'Lampu jalan belum menyala'],
    ['Sama sama', '', 'Topik belum teridentifikasi'],
    ['Jalan rusak', 'Jalan rusak sama', 'Jalan rusak'],
  ]) {
    expect(extract({ title, body, region: 'Jakarta' })).toEqual({ topic, terms: [] })
  }
})
test('simpul unik, bukti tiap relasi dan konservasi volume', () => {
  for (const count of [0, 1, 3, 10, 50, 149, 1000]) {
    const data = fixture(count)
    const records = prepare([...data, ...data])
    expect(records.length).toBe(count)
    for (const mode of ['topics', 'service', 'needs'] as const)
      for (const all of [true, false]) {
        const graph = buildNetwork(records, mode, all)
        for (const col of graph.columns) {
          expect(col.flatMap((n) => n.rows.map((r) => r.row.id)).sort()).toEqual(data.map((r) => r.id).sort())
          for (const n of col) {
            if (col !== graph.columns[0])
              expect(
                graph.edges
                  .filter((e) => e.to === n)
                  .flatMap((e) => e.rows.map((r) => r.row.id))
                  .sort(),
              ).toEqual(n.rows.map((r) => r.row.id).sort())
            if (col !== graph.columns[2])
              expect(
                graph.edges
                  .filter((e) => e.from === n)
                  .flatMap((e) => e.rows.map((r) => r.row.id))
                  .sort(),
              ).toEqual(n.rows.map((r) => r.row.id).sort())
          }
        }
        for (const edge of graph.edges)
          expect(edge.rows.every((r) => edge.from.rows.includes(r) && edge.to.rows.includes(r))).toBe(true)
      }
  }
})
for (const count of [0, 1, 3, 10, 50, 149, 1000]) {
  test('Jejaring simulasi ' + count, async ({ page }, info) => {
    const data = fixture(count)
    await page.route('**/rest/v1/rpc/**', (route) => {
      const start = 25 * (route.request().postDataJSON().p_page ?? 0)
      return route.fulfill({
        json: route.request().url().endsWith('al_list') ? data.slice(start, start + 25) : [],
      })
    })
    await page.goto('/kebutuhan?tampilan=jejaring')
    if (!count) {
      await expect(page.getByText('Belum ada data aspirasi publik untuk dianalisis')).toBeVisible()
      return
    }
    const btn = (name: string) => page.getByRole('button', { name, exact: true })
    const graph = page.locator('.nx')
    await expect(graph).toBeVisible()
    await page.locator('.nx-line span').evaluate((el) => {
      el.textContent = 'SIMULASI TERISOLASI · ' + el.textContent?.split('·').pop()
    })
    if (count === 149 || count === 1)
      await graph.screenshot({ path: info.outputPath('simulasi-' + count + '.png') })
    for (const name of ['Eksplorasi Topik', 'Alur Kebutuhan', 'Wilayah & Tahap Layanan']) {
      await btn(name).click()
      if (count === 149) await graph.screenshot({ path: info.outputPath('simulasi-' + name + '.png') })
      for (const width of [1440, 1280, 800, 390]) {
        await page.setViewportSize({ width, height: 900 })
        await expect
          .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
          .toBeLessThanOrEqual(width)
        await expect
          .poll(() =>
            page.locator('.nx-node').evaluateAll((nodes) => {
              const boxes = nodes.map((el) => el.getBoundingClientRect())
              return boxes.some((r, i) =>
                boxes
                  .slice(i + 1)
                  .some((b) => r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top),
              )
            }),
          )
          .toBe(false)
      }
      await page.setViewportSize({ width: 1440, height: 900 })
    }
    if (count === 149) {
      await page.getByText(/simpul dikelompokkan/).click()
      await expect(page.locator('.nx-node')).toHaveCount(17)
      await btn('Ringkas kelompok').click()
    }
    if (count !== 3) return
    await page.locator('.nx-node').filter({ hasText: 'Bandung' }).press('Enter')
    const panel = page.locator('.stn-inspector')
    await expect(panel).toContainText('Diterima')
    await expect(panel).not.toContainText('Diteruskan')
    await expect(panel.locator('a')).toHaveCount(1)
    await btn('Alur Kebutuhan').click()
    await expect(panel.locator('h3')).toHaveText('Bandung')
    await btn('Tutup detail').click()
    await page.locator('.nx-edge').first().press('Enter')
    await expect(panel).toContainText('Hubungan terpilih')
    await page.getByLabel('Cari simpul').fill('lampu')
    await page.getByLabel('Cari simpul').press('Enter')
    await expect(panel.locator('h3')).toHaveText('Lampu jalan mati')
    await btn('Perbesar').click()
    const frame = page.locator('.nx-frame')
    const box = (await frame.boundingBox())!
    await page.mouse.move(box.x + 220, box.y + 100)
    await page.mouse.down()
    await page.mouse.move(box.x + 130, box.y + 100, { steps: 6 })
    await page.mouse.up()
    await expect.poll(() => frame.evaluate((e) => e.scrollLeft)).toBeGreaterThan(0)
    await btn('Pas kanvas').click()
    await btn('Atur ulang jejaring').click()
    await btn('Perluas kanvas').click()
    await page.keyboard.press('Escape')
    await expect(graph).toHaveAttribute('data-wide', 'false')
    for (const [i, value] of ['Bandung', 'Infrastruktur', 'Diterima'].entries())
      await page.locator('.v4-needs-filters select').nth(i).selectOption(value)
    for (const mode of ['Wilayah & Tahap Layanan', 'Eksplorasi Topik', 'Alur Kebutuhan']) {
      await btn(mode).click()
      await expect(panel).toContainText('1 dari 1 laporan')
    }
    await page.locator('.nx-node').first().click()
    await panel.locator('a').first().click()
    await expect(page).toHaveURL(/\/laporan\/id-0/)
  })
}
