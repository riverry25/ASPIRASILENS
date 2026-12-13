import { test, expect, chromium, type Page } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import { canonicalPaths } from '../src/routes'

const id = '12345678-0000-4000-8000-000000000001'
const record = {
  id, title: 'Akses pasar Bandung', body: 'Jalur perlu diperiksa.',
  region: 'Bandung', category: 'Infrastruktur', publication: 'disetujui',
  stage: 'Diterima', created_at: '2026-12-04T10:00:00Z', history: [],
}
const roles = ['Pengunjung', 'Masyarakat', 'Instansi', 'Moderator', 'Administrator'] as const
type Role = typeof roles[number]
const email = 'akun@example.invalid'
const demoTitle = { factcheck: 'AI FactCheck', assistant: 'AI Assistant · Demo' }
const shots = '../docs/audits/single-application-screenshots'

async function mock(page: Page, initialRole: Role) {
  let role = initialRole
  let activeId = id
  let signed = false
  const requests: string[] = []
  await page.route('**/api/factcheck/model-info', async (route) => {
    await route.fulfill({
      json: {
        model_version: '2026.12.13-v1',
        preprocess_version: 'id-clean-v1',
        dataset_version: 'seed-id-v1',
        sample_count: 120,
        limitations: 'Baseline TF-IDF + Calibrated Linear SVM.',
        models: {
          claim_type: { model_id: 'claim-svm', method: 'tfidf_calibrated_linear_svm', metrics: { holdout: { accuracy: 0.77, macro_f1: 0.75 } } },
          hoax_risk: { model_id: 'hoax-svm', method: 'tfidf_calibrated_linear_svm', metrics: { holdout: { accuracy: 1, macro_f1: 1 } } },
        },
        connectors: { supabase_corpus: true, google_factcheck_api: false, youtube_api: false, gemini_verifier: false },
      },
    })
  })
  await page.route('**/api/factcheck/verify', async (route) => {
    await route.fulfill({
      json: {
        id: '77777777-7777-4777-8777-777777777777',
        persisted: false,
        persistence_note: null,
        input_mode: 'text',
        redacted_input: 'Delapan ruas Jalur Rimbun tercatat selesai pada semester kedua.',
        source_url: null,
        extracted_source: null,
        claim_type: 'factual_claim',
        verdict: 'Belum Cukup Bukti',
        direct_answer: 'Belum cukup bukti untuk memastikan apakah pernyataan ini benar atau hoaks.',
        verdict_reason: 'Belum ditemukan bukti yang relevan pada korpus uji.',
        limitations: 'Pengujian antarmuka sintetis.',
        hoax_assessment: {
          level: 'Tidak Dinilai',
          label: 'Belum Dapat Dipastikan (Bukti Kurang)',
          explanation: 'Belum ditemukan bukti yang cukup kuat.',
        },
        needs_human_review: true,
        verifier_mode: 'abstention_no_evidence',
        nlp_signals: {
          claim_type: 'factual_claim',
          claim_confidence: 0.9,
          hoax_risk_label: 'neutral_claim',
          hoax_risk_score: 0.05,
          model_id: 'claim-svm',
          method: 'tfidf_calibrated_linear_svm',
          model_version: '2026.12.13-v1',
          preprocess_version: 'id-clean-v1',
          dataset_version: 'seed-id-v1',
          segments: ['Delapan ruas Jalur Rimbun tercatat selesai pada semester kedua'],
        },
        evidences: [],
        stages: [{ name: 'Verifikasi bukti & putusan', status: 'done', detail: 'Putusan: Belum Cukup Bukti.' }],
      },
    })
  })
  await page.route('https://aspirasilens-test.invalid/**', async (route) => {
    const url = new URL(route.request().url())
    const method = url.pathname.split('/').at(-1)!
    requests.push(method)
    const args = route.request().method() === 'POST' ? route.request().postDataJSON() : null
    if (method === 'logout') signed = false
    if (method === 'token') {
      if (args?.email && roles.some((r) => args.email === r + '@example.invalid')) {
        role = roles.find((r) => args.email === r + '@example.invalid')!
        activeId = id.slice(0, -1) + roles.indexOf(role)
      }
      signed = true
      return route.fulfill({ json: {
        access_token: 'fixture-access', refresh_token: 'fixture-refresh', expires_in: 3600, token_type: 'bearer',
        user: { id: activeId, email, aud: 'authenticated', app_metadata: {}, user_metadata: {} },
      } })
    }
    return route.fulfill({ json:
      method === 'al_account' ? { role: signed ? role : 'Pengunjung', alias: signed ? 'Akun Uji' : null, region: signed && role === 'Instansi' ? 'Bandung' : null }
        : method === 'al_dashboard' ? [{ stage: 'Diterima', total: 1 }]
        : method === 'al_list' && (args?.p_scope === 'publik' || (signed && args?.p_scope === 'saya')) ? [record]
        : [],
    })
  })
  return requests
}

const nav = (page: Page) => page.getByRole('navigation', { name: 'Navigasi data terhubung' })
const path = (page: Page) => new URL(page.url()).pathname
async function menu(page: Page, name: string, target: string) {
  await nav(page).getByRole('link', { name, exact: true }).click()
  await expect.poll(() => path(page)).toBe(target)
}

async function expectCanonicalLinks(page: Page) {
  const departures = await page.locator('a[href]').evaluateAll((links) =>
    links.map((link) => (link as HTMLAnchorElement).getAttribute('href')!)
      .filter((href) => ['demo', 'uji', 'review'].includes(new URL(href, location.href).pathname.split('/')[1])))
  expect(departures).toEqual([])
}

test('alur publik, simulasi, katalog, pencarian, history, dan alias tetap kanonis', async ({ page }) => {
  const requests = await mock(page, 'Pengunjung')
  mkdirSync(shots, { recursive: true })
  await page.goto('/')
  await expect(page.getByText('1 dari 1 laporan pada arsip publik')).toBeVisible()
  await expectCanonicalLinks(page)
  await expect(page.getByRole('link', { name: /Sampaikan aspirasi/i }).first()).toHaveAttribute('href', '/aspirasi/baru')
  await page.getByRole('button', { name: 'Buka menu navigasi' }).click()
  await page.getByRole('link', { name: /Dasbor terhubung/ }).click()
  await expect(page.locator('.kpi-val').first()).toHaveText('1')
  const shell = page.locator('[data-app-shell="main"]')
  await shell.evaluate((node) => node.setAttribute('data-test-persisted', 'yes'))
  const allMenu = await nav(page).getByRole('link').evaluateAll((links) => links.map((a) => a.getAttribute('href')))
  expect(allMenu).toEqual(Object.entries(canonicalPaths).filter(([scope]) =>
    !['baru', 'saya', 'notifikasi', 'moderasi', 'instansi'].includes(scope)).map(([, url]) => url))
  await expect(page.getByRole('button', { name: 'Tutup sidebar' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Analisis', exact: true })).toHaveCount(0)
  await expect(page.locator('.cmd-deck')).toHaveCount(0)
  await expect(page.locator('.ld-window')).toBeVisible()
  await page.screenshot({ path: shots + '/dashboard.png' })
  for (const [name, target] of [
    ['Aspirasi Publik', '/aspirasi'], ['Analisis Kebutuhan', '/kebutuhan'], [demoTitle.factcheck, '/factcheck'],
  ]) {
    await menu(page, name, target)
    await expectCanonicalLinks(page)
  }
  await expect(shell).toHaveAttribute('data-test-persisted', 'yes')
  await expect(page.getByRole('button', { name: 'Tutup sidebar' })).toBeVisible()
  await expect.poll(() => requests.includes('al_factcheck_list')).toBe(true)
  const beforeFeature = requests.length
  await page.getByLabel('Pertanyaan atau klaim yang ingin diperiksa').fill('Delapan ruas Jalur Rimbun tercatat selesai pada semester kedua.')
  await page.getByRole('button', { name: 'Periksa klaim' }).click()
  await expect(page.getByRole('button', { name: 'Periksa klaim' })).toBeEnabled()
  expect(requests).toHaveLength(beforeFeature)
  await page.screenshot({ path: shots + '/factcheck.png' })

  await menu(page, 'Aspirasi Publik', '/aspirasi')
  await expect(page.getByRole('heading', { name: record.title })).toBeVisible()
  await menu(page, demoTitle.assistant, '/assistant')
  await page.getByRole('button', { name: 'Bagaimana cara menyampaikan aspirasi?' }).click()
  const formLink = page.getByRole('link', { name: /Formulir aspirasi/ }).first()
  await expect(formLink).toHaveAttribute('href', canonicalPaths.baru)
  await expectCanonicalLinks(page)
  await page.screenshot({ path: shots + '/assistant.png' })
  await formLink.click()
  await expect.poll(() => path(page)).toBe(canonicalPaths.baru)
  await expect(page.getByRole('heading', { name: 'Masuk untuk menyampaikan aspirasi' })).toBeVisible()

  await menu(page, 'Dashboard', '/dashboard')
  await expect(page.locator('.kpi-val').first()).toHaveText('1')
  await menu(page, demoTitle.assistant, '/assistant')
  for (const [name, target] of [
    ['Program Pemerintah', '/program'], ['Informasi Publik', '/informasi'],
    ['Transparansi Data', '/transparansi'], ['Akun', '/akun'],
  ]) {
    await menu(page, name, target)
    await expectCanonicalLinks(page)
    if (target === '/transparansi') {
      await expect(page.getByText(/Seluruh angka pada Dashboard/)).toBeVisible()
      await page.screenshot({ path: shots + '/transparansi.png' })
    }
  }
  await expect(shell).toHaveAttribute('data-test-persisted', 'yes')
  await page.getByRole('button', { name: 'Buka pencarian cepat' }).click()
  await page.getByRole('searchbox', { name: 'Cari halaman' }).fill('FactCheck')
  await page.getByRole('button', { name: /AI FactCheck/ }).click()
  await expect.poll(() => path(page)).toBe('/factcheck')
  await page.goBack()
  await expect.poll(() => path(page)).toBe('/akun')
  await page.goForward()
  await expect.poll(() => path(page)).toBe('/factcheck')
  await page.goto('/TERHUBUNG/FACTCHECK/?contoh=sample#main-content')
  await expect.poll(() => new URL(page.url()).pathname + new URL(page.url()).search + new URL(page.url()).hash)
    .toBe('/factcheck?contoh=sample#main-content')
  await page.reload()
  await expect(shell).toBeVisible()
  await page.goto('/terhubung/assistant#main-content')
  await expect.poll(() => path(page)).toBe('/assistant')
  expect(requests).not.toContain('aspirasi_uji')
})

for (const role of roles) {
  test('otorisasi tetap konsisten saat membuka simulasi: ' + role, async ({ page }) => {
    const requests = await mock(page, role)
    await page.goto('/akun')
    if (role !== 'Pengunjung') {
      await page.getByLabel('Email', { exact: true }).fill(email)
      await page.getByLabel('Kata sandi').fill('contoh-fixture-test')
      await page.getByRole('button', { name: 'Masuk', exact: true }).click()
      await expect(page.locator('.user-pill')).toContainText('Akun Uji')
    }
    await expect(nav(page).getByRole('link', { name: 'Dashboard', exact: true })).toBeVisible()
    const before = await nav(page).getByRole('link').evaluateAll((links) => links.map((a) => a.getAttribute('href')))
    const guarded = {
      '/aspirasi/saya': role === 'Masyarakat',
      '/instansi': role === 'Instansi',
      '/moderasi': role === 'Administrator' || role === 'Moderator',
    }
    for (const [url, allowed] of Object.entries(guarded)) expect(before.includes(url)).toBe(allowed)
    if (role === 'Masyarakat') {
      await menu(page, 'Aspirasi Saya', '/aspirasi/saya')
      await expect(page.getByRole('heading', { name: record.title })).toBeVisible()
    }
    for (const [feature, target] of [[demoTitle.factcheck, '/factcheck'], [demoTitle.assistant, '/assistant']]) {
      await menu(page, feature, target)
      await expect(page.locator('[data-app-shell="main"]')).toBeVisible()
      expect(await nav(page).getByRole('link').evaluateAll((links) => links.map((a) => a.getAttribute('href')))).toEqual(before)
      if (role !== 'Pengunjung') await expect(page.locator('.user-pill')).toContainText(role === 'Instansi' ? 'Akun Uji · Bandung' : 'Akun Uji')
      else await expect(page.locator('.user-pill')).toHaveCount(0)
    }
    await menu(page, 'Akun', '/akun')
    if (role === 'Masyarakat') {
      await expect(page.locator('.user-pill')).toContainText('Akun Uji')
      mkdirSync(shots, { recursive: true })
      await page.screenshot({ path: shots + '/akun.png' })
      await menu(page, 'Aspirasi Saya', '/aspirasi/saya')
      await expect(page.getByRole('heading', { name: record.title })).toBeVisible()
      await page.evaluate(() => {
        history.pushState(null, '', '/demo/admin')
        dispatchEvent(new PopStateEvent('popstate'))
      })
      await page.getByRole('button', { name: 'Coba sebagai Administrator' }).click()
      await page.goBack()
      await expect(page.locator('.user-pill')).toContainText('Akun Uji')
      await expect(page.getByRole('heading', { name: record.title })).toBeVisible()
      await expect(nav(page).getByRole('link', { name: 'Moderasi', exact: true })).toHaveCount(0)
    }
    expect(requests.filter((name) => name === 'token')).toHaveLength(role === 'Pengunjung' ? 0 : 1)
  })
}

test('drawer seluler dan perpindahan developer eksplisit mempertahankan batas data', async ({ page }) => {
  const requests = await mock(page, 'Pengunjung')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/factcheck')
  await page.getByRole('button', { name: 'Buka navigasi' }).click()
  const drawer = page.getByRole('dialog')
  await drawer.getByRole('link', { name: demoTitle.assistant }).click()
  await expect.poll(() => path(page)).toBe('/assistant')
  await expect(drawer).toHaveCount(0)
  const beforeDemo = requests.length
  await page.goto('/demo/admin')
  await page.getByRole('button', { name: 'Coba sebagai Administrator' }).click()
  await expect(page.locator('[data-app-shell="main"]')).toHaveCount(0)
  expect(requests).toHaveLength(beforeDemo)
  await page.goto('/aspirasi?id=ASP-1201&sumber=supabase#main-content')
  await expect.poll(() => path(page)).toBe('/aspirasi')
  await expect(page.locator('[data-app-shell="main"]')).toBeVisible()
  expect(requests).not.toContain('aspirasi_uji')
  await page.goto('/dashboard')
  await expect(page.locator('.kpi-val').first()).toHaveText('1')
})

const layoutShots = '../docs/audits/sidebar-screenshots'
for (const compact of [true, false]) {
  const mode = compact ? 'compact' : 'expanded'
  test('layout di Portal Instansi tetap ' + mode, async ({ page }) => {
    await mock(page, 'Instansi')
    await page.goto('/dashboard')
    if (compact) await page.getByRole('button', { name: 'Tutup sidebar' }).click()
    await menu(page, 'Akun', '/akun')
    const rail = page.locator('aside.sidebar')
    const width = (await rail.boundingBox())!.width
    expect(width).toBe(compact ? 64 : 228)
    const control = rail.locator('.desktop-toggle')
    await expect(control).toHaveAttribute('title', compact ? 'Buka sidebar' : 'Tutup sidebar')
    const header = (await rail.locator('.v4-nav-brand').boundingBox())!
    const bar = (await page.locator('.topbar').boundingBox())!
    expect(Math.abs(header.height - bar.height)).toBeLessThanOrEqual(1)
    const box = (await control.boundingBox())!
    if (compact) {
      const mark = control.locator('img')
      await expect(mark).toHaveCSS('opacity', '1')
      await control.hover()
      await expect(mark).toHaveCSS('opacity', '0')
      await page.mouse.move(600, 300)
      await expect(mark).toHaveCSS('opacity', '1')
      await page.keyboard.press('Tab')
      await control.focus()
      await expect(control.locator('svg')).toHaveCSS('opacity', '1')
      await page.keyboard.press('Enter')
      await expect(control).toHaveAccessibleName('Tutup sidebar')
      await page.keyboard.press('Enter')
      expect(Math.abs(box.x + box.width / 2 - width / 2)).toBeLessThan(2)
    } else {
      const brand = (await rail.locator('.brand').boundingBox())!
      expect(box.x).toBeGreaterThanOrEqual(brand.x + brand.width)
    }
    const check = async () => {
      await expect.poll(async () => (await rail.boundingBox())?.width).toBe(width)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()
    }
    const shot = (label: string) => page.screenshot({ path: layoutShots + '/' + label + '-' + mode + '.png' })
    await shot('pengunjung')
    await page.getByLabel('Email', { exact: true }).fill(email)
    await page.getByLabel('Kata sandi').fill('isolated-password')
    await page.getByRole('button', { name: 'Masuk', exact: true }).click()
    await expect.poll(() => path(page)).toBe('/instansi')
    await expect(page.locator('.user-pill')).toContainText('Bandung')
    await check()
    await shot('instansi')
    for (const [name, target] of [[demoTitle.factcheck, '/factcheck'], [demoTitle.assistant, '/assistant']]) {
      await menu(page, name, target)
      await check()
      await shot(target.slice(1))
    }
    await menu(page, 'Akun', '/akun')
    await shot('sebelum-keluar')
    await page.getByRole('button', { name: 'Keluar', exact: true }).click()
    await expect(page.getByLabel('Kata sandi')).toBeVisible()
    await expect(nav(page).locator('a[href="/instansi"]')).toHaveCount(0)
    await check()
    await shot('sesudah-keluar')
    await page.reload()
    await check()
    await page.goto('/kebutuhan')
    await check()
    for (const viewport of [800, 390]) {
      await page.setViewportSize({ width: viewport, height: 844 })
      await page.getByRole('button', { name: 'Buka navigasi' }).click()
      await expect(page.getByRole('dialog')).toBeVisible()
      if (viewport === 390) await shot('drawer')
      await page.setViewportSize({ width: 1440, height: 960 })
      await expect(page.getByRole('dialog')).toHaveCount(0)
      await check()
    }
  })
}

const travel = ['/dashboard', '/aspirasi', '/kebutuhan', '/factcheck', '/assistant', '/program', '/informasi', '/transparansi', '/akun', '/dashboard']
for (const compact of [true, false]) {
  test('navigasi, pergantian akun, pembaruan dan kedaluwarsa sesi ' + compact, async ({ page }) => {
    test.setTimeout(120000)
    await mock(page, 'Pengunjung')
    await page.goto('/akun')
    const rail = page.locator('#main-sidebar')
    const shell = page.locator('[data-app-shell="main"]')
    const toggle = page.locator('#main-sidebar .desktop-toggle')
    if (!compact) await toggle.click()
    const width = compact ? 64 : 228
    const check = async () => {
      await expect.poll(async () => (await rail.boundingBox())?.width).toBe(width)
      await expect(toggle).toHaveAttribute('aria-expanded', String(!compact))
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    }
    await shell.evaluate(node => node.setAttribute('data-continuity', 'yes'))
    for (const role of roles) {
      if (role !== 'Pengunjung') {
        await page.getByLabel('Email', { exact: true }).fill(role + '@example.invalid')
        await page.getByLabel('Kata sandi').fill('isolated-password')
        await page.getByRole('button', { name: 'Masuk', exact: true }).click()
        await expect(page.locator('.user-pill')).toContainText('Akun Uji')
        const privatePath = role === 'Masyarakat' ? '/aspirasi/saya' : role === 'Instansi' ? '/instansi' : '/moderasi'
        await expect(rail.locator('a[href="' + privatePath + '"]')).toBeVisible()
      }
      for (const url of travel) {
        await rail.locator('a[href="' + url + '"]').click()
        await expect.poll(() => path(page)).toBe(url)
        await check()
        await toggle.focus()
        await page.keyboard.press('Enter')
        await expect.poll(async () => (await rail.boundingBox())?.width).toBe(compact ? 228 : 64)
        await page.keyboard.press('Enter')
        await check()
      }
      await page.goBack()
      await expect.poll(() => path(page)).toBe('/akun')
      await page.goForward()
      await expect.poll(() => path(page)).toBe('/dashboard')
      await check()
      await rail.locator('a[href="/assistant"]').click()
      const marker = 'Percakapan privat ' + role
      await expect(page.getByRole('log')).not.toContainText('Percakapan privat')
      if (role !== 'Pengunjung') {
        await page.getByLabel('Pesan Anda').fill(marker)
        await page.getByLabel('Pesan Anda').press('Enter')
        await expect(page.getByRole('log')).toContainText(marker)
        const refresh = () => page.evaluate(async () => {
          const modulePath = '/src/connected/api.ts'
          const { database } = await import(modulePath)
          return (await database().auth.refreshSession()).error?.message ?? null
        })
        if (role === 'Instansi') {
          await page.route('**/rpc/al_account', route => route.fulfill({ json: {
            role: 'Moderator', alias: 'Akun Uji', region: null,
          } }), { times: 1 })
        }
        expect(await refresh()).toBeNull()
        if (role === 'Instansi') {
          await expect(rail.locator('a[href="/moderasi"]')).toBeVisible()
          await expect(rail.locator('a[href="/instansi"]')).toHaveCount(0)
        }
        await expect(page.getByRole('log')).toContainText(marker)
        await check()
        if (role === 'Administrator') {
          await page.clock.setFixedTime(new Date(Date.now() + 7200000))
          await page.route('**/token?grant_type=refresh_token', route => route.fulfill({
            status: 400, json: { error_code: 'refresh_token_not_found', message: 'Expired test session' },
          }))
          expect(await refresh()).toBeTruthy()
        } else {
          await page.getByRole('button', { name: 'Keluar', exact: true }).click()
        }
        await expect(page.locator('.user-pill')).toHaveCount(0)
        await expect(page.getByRole('log')).not.toContainText(marker)
        await expect(rail.locator('a[href="/instansi"],a[href="/moderasi"],a[href="/aspirasi/saya"]')).toHaveCount(0)
        await check()
      }
      await rail.locator('a[href="/akun"]').click()
    }
    await expect(shell).toHaveAttribute('data-continuity', 'yes')
  })
}

test('profil Chrome mengingat lebar saat dibuka kembali dan saat otorisasi tertunda', async ({ baseURL }, info) => {
  const profile = info.outputPath('chrome-profile')
  const options = { ...info.project.use.launchOptions, baseURL, reducedMotion: 'reduce' as const,
    viewport: { width: 1440, height: 960 } }
  for (const compact of [true, false]) {
    const first = await chromium.launchPersistentContext(profile, options)
    try {
      const page = await first.newPage()
      await mock(page, 'Instansi')
      await page.goto('/akun')
      await page.getByRole('button', { name: compact ? 'Tutup sidebar' : 'Buka sidebar' }).click()
    } finally { await first.close() }
    const reopened = await chromium.launchPersistentContext(profile, options)
    try {
      const page = await reopened.newPage()
      await mock(page, 'Instansi')
      await page.goto('/akun')
      const rail = page.locator('#main-sidebar')
      const check = () => expect.poll(async () => (await rail.boundingBox())?.width).toBe(compact ? 64 : 228)
      await check()
      const cdp = await reopened.newCDPSession(page)
      await cdp.send('Network.enable')
      await cdp.send('Network.setCacheDisabled', { cacheDisabled: true })
      await Promise.all([page.waitForEvent('load'), cdp.send('Page.reload', { ignoreCache: true })])
      await check()
      let release!: () => void
      const pending = new Promise<void>(resolve => { release = resolve })
      await page.route('**/rpc/al_account', async route => {
        await pending
        await route.fallback()
      })
      await page.getByLabel('Email', { exact: true }).fill(email)
      await page.getByLabel('Kata sandi').fill('isolated-password')
      await page.getByRole('button', { name: 'Masuk', exact: true }).click()
      try {
        await expect(page.getByRole('status').filter({ hasText: 'Memeriksa akses' })).toBeVisible()
        await check()
        await expect(rail.locator('a[href="/instansi"]')).toHaveCount(0)
      } finally { release() }
      await expect.poll(() => path(page)).toBe('/instansi')
      await check()
    } finally { await reopened.close() }
  }
})

test('kanvas, grafik, tabel dan inspektor mengikuti lebar konten', async ({ page }) => {
  await mock(page, 'Pengunjung')
  await page.goto('/dashboard')
  const toggle = page.locator('#main-sidebar .desktop-toggle')
  await page.route('**/rpc/al_list', route => route.fulfill({ json: [
    record, { ...record, id: 'second', category: 'Transportasi' },
  ] }))
  const within = async (selector: string) => {
    const element = page.locator(selector).first()
    await expect(element).toBeVisible()
    await expect.poll(() => element.evaluate(node => {
      const box = node.getBoundingClientRect()
      const rail = document.querySelector('#main-sidebar')!.getBoundingClientRect()
      return box.width > 0 && box.left >= rail.right - 1 && box.right <= innerWidth + 1
    })).toBe(true)
  }
  for (const mode of ['compact', 'expanded']) {
    if (mode === 'expanded') await toggle.click()
    await within('.ld-window')
    await expect.poll(() => page.locator('.maplibregl-canvas').evaluate(canvas =>
      Math.abs(canvas.getBoundingClientRect().width - canvas.closest('.ld-window')!.clientWidth))).toBeLessThanOrEqual(1)
  }
  await menu(page, 'Analisis Kebutuhan', '/kebutuhan')
  for (const selector of ['.recharts-responsive-container', '.heatmap-table']) {
    await within(selector)
    await toggle.click()
    await within(selector)
  }
  await page.getByRole('link', { name: 'Jejaring', exact: true }).click()
  for (const viewport of [1440, 800, 390, 1440]) {
    await page.setViewportSize({ width: viewport, height: 900 })
    await within('.stn-svg')
    await within('.stn-inspector')
  }
})
