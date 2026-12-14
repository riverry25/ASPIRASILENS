import { test, expect } from '@playwright/test'

const report = {
  id: '12345678-0000-4000-8000-000000000001',
  title: 'Perbaikan jalur pejalan kaki',
  body: 'Catatan akses menuju pasar.',
  region: 'Bandung',
  category: 'Infrastruktur',
  publication: 'disetujui',
  stage: 'Diterima',
  created_at: '2026-12-04T10:00:00Z',
  history: [],
}

for (const viewport of [{ width: 1440, height: 960 }, { width: 390, height: 844 }]) {
  test('sorotan beranda membuka laporan yang dipilih di peta pada ' + viewport.width + ' px', async ({ page }) => {
    await page.setViewportSize(viewport)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const items = [1, 2].map((i) => ({
      ...report,
      id: 'kode-' + i,
      title: 'Laporan ' + i,
      stage: 'Ditanggapi',
      history: [
        { kind: 'disetujui', date: report.created_at, note: 'Catatan internal' },
        { kind: 'Ditanggapi', date: report.created_at, note: 'Tanggapan ' + i },
      ],
    }))
    await page.route('https://aspirasilens-test.invalid/**', (route) =>
      route.fulfill({ json: route.request().url().endsWith('/al_list') ? items : [] }),
    )
    await page.goto('/')
    const latest = page.locator('.al-latest')
    await expect(latest.getByRole('link')).toHaveText('Laporan 1')
    await expect(page.locator('.ad-review, a[href^="/demo/"]')).toHaveCount(0)
    await latest.getByRole('button', { name: 'Laporan berikutnya' }).click()
    await expect(latest.getByRole('link')).toHaveText('Laporan 2')
    await latest.getByRole('button', { name: 'Lihat di peta wilayah Bandung' }).click()
    const panel = page.locator('.al-panel')
    await expect(panel.getByRole('link', { name: 'Laporan 2' })).toHaveAttribute('href', '/laporan/kode-2')
    await expect(panel).toContainText('Tanggapan 2')
    await expect(panel).not.toContainText('Catatan internal')
    await panel.getByRole('button', { name: 'Laporan sebelumnya' }).click()
    await expect(panel).toContainText('Tanggapan 1')
    await panel.getByRole('link', { name: 'Laporan Bandung' }).click()
    await expect(page.locator('#pulse select[aria-label="Wilayah"]')).toHaveValue('Bandung')
  })

  test('layout atlas stabil selama loading pada ' + viewport.width + ' px', async ({ page }, info) => {
    await page.setViewportSize(viewport)
    await page.addInitScript(() => {
      const metrics = window as Window & { landingLayoutShift: number }
      metrics.landingLayoutShift = 0
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          const shift = entry as PerformanceEntry & { hadRecentInput: boolean; value: number }
          if (!shift.hadRecentInput) {
            metrics.landingLayoutShift += shift.value
          }
        }
      }).observe({ type: 'layout-shift', buffered: true })
    })
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Network.enable')
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true })
    let releaseData: () => void = () => {}
    let releaseMap: () => void = () => {}
    let dataGate: Promise<void>
    let mapGate: Promise<void>
    let outcome: 'success' | 'empty' | 'error' = 'success'
    await page.route('https://aspirasilens-test.invalid/**', async (route) => {
      if (route.request().url().endsWith('/al_list')) {
        await dataGate
        if (outcome === 'error') {
          return route.fulfill({ status: 503, json: { message: 'Offline' } })
        }
        return route.fulfill({ json: outcome === 'success' ? [report] : [] })
      }
      await route.fulfill({ json: [] })
    })
    await page.route('**/indonesia-dem-lod0.png', async (route) => {
      await mapGate
      await route.abort('failed')
    })

    const hero = page.locator('#atlas.al-home')
    const mapSpace = hero.locator('.ad-map')
    async function checkLayout() {
      const opening = await hero.locator('.ad-copy').boundingBox()
      const heroBox = await hero.boundingBox()
      const figures = await page.locator('.ll-figures').first().boundingBox()
      const journey = await page.locator('#journey').boundingBox()
      const evidence = await page.locator('#evidence').boundingBox()
      expect(opening).not.toBeNull()
      expect(heroBox).not.toBeNull()
      expect(figures).not.toBeNull()
      expect(journey).not.toBeNull()
      expect(evidence).not.toBeNull()
      expect(figures!.y).toBeGreaterThanOrEqual(heroBox!.y + heroBox!.height - 1)
      expect(journey!.y).toBeGreaterThanOrEqual(opening!.y + opening!.height - 1)
      expect(evidence!.y).toBeGreaterThanOrEqual(journey!.y + journey!.height - 1)
      const height = (await mapSpace.boundingBox())!.height
      expect(height).toBeGreaterThanOrEqual(255)
      return height
    }

    for (const result of ['success', 'empty', 'error'] as const) {
      outcome = result
      dataGate = new Promise((resolve) => { releaseData = resolve })
      mapGate = new Promise((resolve) => { releaseMap = resolve })
      try {
        if (result === 'success') await page.goto('/')
        else await page.reload()
        await expect(page.getByRole('status').filter({ hasText: 'Memuat aspirasi publik' })).toBeVisible()
        const height = await checkLayout()
        if (result === 'success') {
          await page.screenshot({ path: info.outputPath('after-rpc-loading.png') })
        }

        releaseData()
        if (result === 'error') {
          await expect(hero.getByRole('alert')).toContainText('Permintaan gagal')
        } else {
          if (result === 'success') {
            await expect(hero.locator('.al-latest')).toContainText(report.title)
            expect(await checkLayout()).toBe(height)
          }
          await expect(hero.locator('canvas')).toBeVisible()
          expect(await checkLayout()).toBe(height)
          if (result === 'success') {
            await page.screenshot({ path: info.outputPath('after-map-loading.png') })
          }
          releaseMap()
          await expect(hero.locator('.ad-map img')).toBeVisible()
          await expect(page.locator('#pulse')).toContainText(
            result === 'success' ? '1 dari 1 laporan' : '0 dari 0 laporan',
          )
        }
        expect(await checkLayout()).toBe(height)
        const cls = await page.evaluate(async () => {
          await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
          return (window as Window & { landingLayoutShift?: number }).landingLayoutShift
        })
        expect(cls).toBeDefined()
        info.annotations.push({ type: 'CLS (cumulative)', description: result + ': ' + cls!.toFixed(4) })
        expect(cls).toBeLessThanOrEqual(0.1)
      } finally {
        releaseData()
        releaseMap()
      }
    }
  })
}

for (const width of [390, 1440]) {
  test('kontrol peta dan laporan publik di beranda ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 })
    const reports = Array.from({ length: 10 }, (_, index) => ({
      ...report, title: 'Jalan rusak', id: 'kode-' + index, region: index ? 'Bandung' : 'Jakarta', stage: 'Ditanggapi',
      history: [
        { kind: 'disetujui', note: 'Catatan internal', date: report.created_at },
        { kind: 'Ditanggapi', note: 'Survei dijadwalkan.', date: report.created_at },
      ],
    }))
    await page.route('https://aspirasilens-test.invalid/**', route =>
      route.fulfill({ json: route.request().url().endsWith('/al_list') ? reports : [] }))
    await page.goto('/')
    await page.locator('summary').filter({ hasText: 'Atur peta' }).click()
    await page.getByLabel('Lapisan peta').selectOption('topography')
    await expect(page.locator('.ad-pin')).toHaveCount(0)
    await page.getByLabel('Lapisan peta').selectOption('aspirasi')
    await expect(page.locator('.ad-pin[data-city="Bandung"]')).toContainText('9')
    await page.keyboard.press('Escape')
    await expect(page.locator('.ad-tools .ad-pop')).toBeHidden()
    await page.getByRole('link', { name: 'Lihat laporan', exact: true }).click()
    const cards = page.locator('.ll-report-grid article')
    await expect(cards).toHaveCount(9)
    await page.getByText('Tampilkan lebih banyak', { exact: true }).click()
    await expect(cards).toHaveCount(10)
    await cards.last().getByRole('link', { name: 'Jalan rusak' }).click()
    await expect(page).toHaveURL(/laporan\/kode-9$/)
    const detail = page.getByRole('main')
    await expect(detail).toContainText('kode-9')
    await expect(detail).toContainText('17.00 WIB')
    await expect(detail).toContainText('Survei dijadwalkan.')
    await expect(detail).not.toContainText('Catatan internal')
    await expect(detail.locator('img')).toHaveJSProperty('complete', true)
    expect(await detail.locator('img').evaluate(img => img.naturalWidth)).toBeGreaterThan(0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    await page.reload()
    await expect(detail.getByRole('heading', { name: 'Jalan rusak' })).toBeVisible()
    await page.getByText('Kembali ke laporan').click()
    await expect(page.locator('#pulse')).toBeInViewport()
    await page.locator('#pulse select[aria-label="Wilayah"]').selectOption('Jakarta')
    await expect(cards).toHaveCount(1)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
  })
}
