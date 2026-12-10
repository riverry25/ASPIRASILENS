import { chromium } from '@playwright/test'
import { existsSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const [pass, address] = process.argv.slice(2)
if (!['before', 'after', 'matrix', 'product'].includes(pass) || !address) {
  throw new Error('Penggunaan: node scripts/review-v41.mjs <before|after|matrix|product> <origin localhost>')
}
const origin = new URL(address).origin
if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)) {
  throw new Error('Pemeriksaan hanya dijalankan terhadap server lokal.')
}
const browserPath = resolve(process.env.PROGRAMFILES ?? '', 'Google/Chrome/Application/chrome.exe')
const browser = await chromium.launch(existsSync(browserPath) ? { executablePath: browserPath } : {})
if (pass === 'product') {
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 960 }, reducedMotion: 'reduce' })
    await page.route('**/*', (route) =>
      new URL(route.request().url()).origin === origin ? route.continue() : route.abort('blockedbyclient'),
    )
    await page.goto(origin + '/kebutuhan?tampilan=jejaring')
    await page.locator('.stn-studio .stn-svg').waitFor()
    await page.evaluate(() => document.fonts.ready)
    await page.locator('.stn-studio .stn-body').screenshot({
      path: resolve('public/preview-jejaring-v41.jpg'),
      quality: 84,
      animations: 'disabled',
    })
  } finally {
    await browser.close()
  }
  process.exit(0)
}
const output = resolve('review/v41', pass)
const publicRoutes = [
  '/', '/dashboard', '/aspirasi', '/aspirasi/saya', '/aspirasi/baru', '/kebutuhan',
  '/instansi', '/moderasi', '/factcheck', '/assistant', '/program', '/informasi',
  '/transparansi', '/laboratorium', '/social-listening', '/admin', '/profil',
  '/pengaturan', '/login', '/registrasi', '/lupa-sandi', '/reset-sandi', '/preview-guide',
]
const connectedRoutes = [
  '', 'dashboard', 'publik', 'baru', 'saya', 'notifikasi', 'kebutuhan', 'program',
  'artikel', 'transparansi', 'moderasi', 'instansi', 'akun', 'factcheck', 'assistant', 'laboratorium',
]
const routes = [...publicRoutes, ...connectedRoutes.map((route) => '/terhubung' + (route ? '/' + route : ''))]
  .map((path) => [path === '/' ? 'beranda' : path.slice(1).replaceAll('/', '-'), path])
routes.push(
  ['peta', '/kebutuhan?tampilan=peta', '.cmd-deck'],
  ['jejaring', '/kebutuhan?tampilan=jejaring', '.stn-studio'],
  ['terhubung-peta', '/terhubung/kebutuhan?tampilan=peta', '.cmd-deck'],
  ['terhubung-jejaring', '/terhubung/kebutuhan?tampilan=jejaring', '.stn-studio'],
  ['aspirasi-peta', '/aspirasi?vista=Peta', '.cmd-deck'],
)

const fixtures = {
  al_account: { role: 'Pengunjung', alias: null, region: null },
  al_list: [
    { id: 'uji-1', title: 'Jalur pejalan kaki', body: 'Perbaikan jalur menuju pasar.', region: 'Bandung', category: 'Infrastruktur', publication: 'disetujui', stage: 'Ditanggapi', created_at: '2026-12-04', history: [] },
    { id: 'uji-2', title: 'Jalur pejalan kaki dekat sekolah', body: 'Usulan jalur menuju sekolah.', region: 'Semarang', category: 'Infrastruktur', publication: 'disetujui', stage: 'Ditindaklanjuti', created_at: '2026-12-05', history: [] },
    { id: 'uji-3', title: 'Jadwal layanan kesehatan', body: 'Usulan informasi jadwal layanan.', region: 'Yogyakarta', category: 'Kesehatan', publication: 'disetujui', stage: 'Diteruskan', created_at: '2026-12-06', history: [] },
  ],
  al_dashboard: [
    { stage: 'Ditanggapi', total: 1 },
    { stage: 'Ditindaklanjuti', total: 1 },
    { stage: 'Diteruskan', total: 1 },
  ],
  al_content: [],
}
const dimensions = [[1920, 1080], [1440, 900], [1280, 800], [768, 1024], [390, 844]]
await mkdir(output, { recursive: true })
const observations = []

try {
  await Promise.all(dimensions.map(async ([width, height]) => {
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', serviceWorkers: 'block' })
    await context.route('**/*', async (route) => {
      const request = new URL(route.request().url())
      if (request.origin === origin) return route.continue()
      if (request.origin !== 'http://127.0.0.1:54129') return route.abort('blockedbyclient')
      const rpc = request.pathname.match(/^\/rest\/v1\/rpc\/([^/]+)$/)
      if (!rpc || !Object.hasOwn(fixtures, rpc[1])) return route.abort('blockedbyclient')
      return route.fulfill({
        json: fixtures[rpc[1]],
        headers: { 'access-control-allow-origin': origin, 'access-control-allow-headers': '*' },
      })
    })
    for (const [name, path, focus] of routes) {
      const page = await context.newPage()
      const runtimeErrors = []
      page.on('pageerror', (error) => runtimeErrors.push(error.message))
      page.on('response', (response) => {
        const resource = new URL(response.url())
        if (
          resource.origin === origin &&
          response.status() >= 400 &&
          ['font', 'script', 'stylesheet'].includes(response.request().resourceType())
        ) {
          runtimeErrors.push(`HTTP ${response.status()} ${response.request().resourceType()} ${resource.pathname}`)
        }
      })
      try {
        await page.goto(origin + path, { waitUntil: 'domcontentloaded' })
        await page.locator(name === 'transparansi' ? 'main .r-ledger' : 'h1').first().waitFor()
        if (!path.startsWith('/terhubung')) {
          if (['laboratorium', 'social-listening', 'admin', 'aspirasi-baru', 'aspirasi-saya', 'instansi', 'moderasi'].includes(name)) {
            const role = page.getByRole('button', { name: /^Coba sebagai/ })
            await role.waitFor({ timeout: 12000 })
          }
          const demoRole = page.getByRole('button', { name: /^Coba sebagai/ })
          if (await demoRole.isVisible()) await demoRole.click()
        }
        if (path.startsWith('/terhubung') && !path.endsWith('/akun')) {
          await page.getByText('Memeriksa akses…', { exact: true }).waitFor({ state: 'hidden' })
          if (await page.getByText('Permintaan gagal.', { exact: false }).count()) {
            throw new Error('Respons fixture gagal dimuat.')
          }
        }
        const stableView = {
          aspirasi: '.cm-explore-grid',
          'terhubung-publik': '.md-grid',
          'terhubung-kebutuhan': '.needs-views',
          'terhubung-akun': '.auth-card-focused',
          factcheck: '.v4-factcheck',
          assistant: '.v4-assistant',
          laboratorium: '.v4-lab',
          'terhubung-factcheck': '.v4-factcheck',
          'terhubung-assistant': '.v4-assistant',
          'terhubung-laboratorium': '.v4-lab, .access-gate-card',
        }[name]
        if (stableView) await page.locator(stableView).first().waitFor({ timeout: 12000 })
        await page.getByText(/^Memuat (ruang publik|modul|data simulasi|data?|sesi)/).first().waitFor({ state: 'hidden' })
        if (name === 'beranda') {
          await page.locator('.atlas-v3-brand').waitFor()
          await page.waitForFunction(() => {
            const atlas = document.querySelector('.atlas-v3-webgl')
            return atlas ? getComputedStyle(atlas).opacity === '1' : Boolean(document.querySelector('.atlas-v3-fallback'))
          }, null, { timeout: 12000 })
        }
        if (['dashboard', 'terhubung', 'terhubung-dashboard', 'peta', 'terhubung-peta', 'aspirasi-peta'].includes(name)) {
          await page.getByRole('region', { name: 'AspirasiLens Geo Intelligence Command Deck' }).waitFor()
          await page.locator('.geo-busy').first().waitFor({ state: 'hidden', timeout: 12000 })
        }
        if (focus) await page.locator(focus).first().scrollIntoViewIfNeeded()
        await page.evaluate(() => document.fonts.ready)
        const layout = await page.evaluate(() => {
          const bounds = (selector) => Math.round(document.querySelector(selector)?.getBoundingClientRect().width ?? 0)
          return {
            overflow: document.documentElement.scrollWidth - window.innerWidth,
            scrollHeight: document.documentElement.scrollHeight,
            filterWidth: bounds('.v41-geo .cmd-left-rail'),
            mapWidth: bounds('.v41-geo .cmd-map-frame'),
            inspectorWidth: bounds('.v41-geo .cmd-right-panel'),
          }
        })
        observations.push({ width, height, route: name, path, ...layout, runtimeErrors })
        if (pass !== 'matrix') {
          await page.screenshot({
            path: resolve(output, `${width}-${name}.jpg`),
            quality: 78,
            fullPage: ['beranda', 'laboratorium', 'terhubung-laboratorium', 'transparansi', 'terhubung-transparansi'].includes(name),
            animations: 'disabled',
            style: path.startsWith('/terhubung') ? `
              body::after { content: 'BUKTI QA · DATA UJI LOKAL'; position: fixed; right: 8px;
                bottom: 8px; z-index: 99999; color: #fff; background: #142137;
                padding: 4px 8px; font: 700 10px system-ui; pointer-events: none; }
            ` : undefined,
          })
        }
      } catch (error) {
        observations.push({ width, route: name, error: error.message })
      } finally {
        await page.close()
      }
    }
    await context.close()
  }))
} finally {
  await browser.close()
}
observations.sort((a, b) => b.width - a.width || a.route.localeCompare(b.route))
await writeFile(resolve(output, 'observations.json'), JSON.stringify(observations, null, 2) + '\n')
const issues = observations.filter((entry) => entry.error || entry.overflow > 1 || entry.runtimeErrors?.length)
console.log(JSON.stringify({ pass, checked: observations.length, issues }, null, 2))
if (issues.length) process.exitCode = 1
