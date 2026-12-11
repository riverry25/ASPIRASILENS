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
    let releaseModule: () => void = () => {}
    let releaseMap: () => void = () => {}
    let dataGate: Promise<void>
    let moduleGate: Promise<void>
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
    await page.route('**/src/landing-lab/NationalMap.tsx*', async (route) => {
      await moduleGate
      await route.continue()
    })
    await page.route('**/indonesia-geo.json', async (route) => {
      await mapGate
      await route.abort('failed')
    })

    const hero = page.locator('.ll-map-hero')
    const mapSpace = hero.locator('.ll-map-space')
    async function checkLayout() {
      const opening = await hero.locator('.ll-opening').boundingBox()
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
      moduleGate = new Promise((resolve) => { releaseModule = resolve })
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
            await expect(hero.getByRole('status')).toContainText('Memuat atlas')
            expect(await checkLayout()).toBe(height)
          }
          releaseModule()
          await expect(hero.getByRole('status')).toContainText('Memuat garis pantai')
          expect(await checkLayout()).toBe(height)
          if (result === 'success') {
            await page.screenshot({ path: info.outputPath('after-map-loading.png') })
          }
          releaseMap()
          await expect(hero.getByText('Daftar wilayah tersedia.')).toBeVisible()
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
        releaseModule()
        releaseMap()
      }
    }
  })
}
