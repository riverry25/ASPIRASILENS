import { test, expect, type Page } from '@playwright/test'

function parseRgb(str: string | null): [number, number, number] | null {
  const m = str?.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/)
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null
}

function relLum([r, g, b]: [number, number, number]): number {
  const f = (c: number) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
}

function contrastRatio(fg: string | null, bg: string | null): number {
  const a = parseRgb(fg)
  const b = parseRgb(bg)
  if (!a || !b) return 0
  const l1 = relLum(a)
  const l2 = relLum(b)
  return Number(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2))
}

const THREE_WAY_TIE_ROWS = [
  {
    id: 'reg-tie-1',
    title: 'Perbaikan drainase jalan utama Cicendo',
    body: 'Saluran air di depan pasar tersumbat saat hujan deras sehingga menghambat pejalan kaki.',
    region: 'Bandung',
    category: 'Infrastruktur',
    publication: 'disetujui',
    stage: 'Diteruskan',
    created_at: '2026-12-02T08:00:00Z',
    history: [{ kind: 'Diteruskan', date: '2026-12-03T09:30:00Z', note: 'Diteruskan ke Dinas PU Bandung.' }],
  },
  {
    id: 'reg-tie-2',
    title: 'Penambahan jadwal layanan puskesmas sore',
    body: 'Warga pekerja kesulitan mengakses pemeriksaan dasar karena loket tutup pukul 14.00.',
    region: 'Semarang',
    category: 'Kesehatan',
    publication: 'disetujui',
    stage: 'Ditanggapi',
    created_at: '2026-12-04T10:15:00Z',
    history: [{ kind: 'Ditanggapi', date: '2026-12-05T11:00:00Z', note: 'Evaluasi jam operasional puskesmas.' }],
  },
  {
    id: 'reg-tie-3',
    title: 'Kejelasan jadwal bus pengumpan koridor timur',
    body: 'Penumpang menunggu lebih dari 40 menit tanpa papan informasi kedatangan.',
    region: 'Surabaya',
    category: 'Transportasi',
    publication: 'disetujui',
    stage: 'Ditindaklanjuti',
    created_at: '2026-12-06T07:45:00Z',
    history: [{ kind: 'Ditindaklanjuti', date: '2026-12-07T14:20:00Z', note: 'Uji coba papan jadwal digital.' }],
  },
]

async function mockRpc(
  page: Page,
  {
    rows = THREE_WAY_TIE_ROWS,
    authenticated = false,
  }: { rows?: typeof THREE_WAY_TIE_ROWS; authenticated?: boolean } = {},
) {
  const uid = '11111111-1111-4111-8111-111111111100'
  const user = {
    id: uid,
    aud: 'authenticated',
    email: 'warga@example.invalid',
    app_metadata: {},
    user_metadata: {},
    created_at: '2026-12-01T00:00:00Z',
  }
  await page.route('**/auth/v1/**', async (route) => {
    const isToken = route.request().url().includes('/token')
    await route.fulfill({
      json: isToken
        ? { access_token: 'fixture-test', refresh_token: 'fixture-refresh', token_type: 'bearer', expires_in: 3600, user }
        : user,
    })
  })
  await page.route('**/rest/v1/rpc/**', async (route) => {
    const name = new URL(route.request().url()).pathname.split('/').pop()
    const payload =
      name === 'al_account'
        ? { role: authenticated ? 'Masyarakat' : 'Pengunjung', alias: authenticated ? 'Warga Bandung Selatan' : null, region: null }
        : name === 'al_dashboard'
          ? rows.map((r) => ({ stage: r.stage, total: 1 }))
          : name === 'al_list'
            ? rows
            : []
    await route.fulfill({ json: payload })
  })
}

test('AL-01, AL-02, AL-16: Analisis Kebutuhan menangani seri 3 kategori secara jujur dan memenuhi kontras tema terang', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await mockRpc(page, { rows: THREE_WAY_TIE_ROWS })
  await page.goto('/kebutuhan')

  // AL-02: Never falsely declare "Infrastruktur" as sole dominant on a 3-way tie
  const lead = page.locator('.needs-summary-calm')
  await expect(lead.locator('h2')).toContainText('3 kategori setara')
  await expect(lead).toContainText('Infrastruktur, Kesehatan, dan Transportasi')
  await expect(lead).toContainText('n = 3')
  await expect(lead).toContainText('bukan survei representatif')

  // AL-01: Result count contrast on light canvas >= 4.5:1
  const countColors = await page.evaluate(() => {
    const el = document.querySelector('.v4-needs-count')
    const strong = document.querySelector('.v4-needs-count strong')
    const ws = document.querySelector('.workspace')
    return {
      textFg: el ? getComputedStyle(el).color : null,
      strongFg: strong ? getComputedStyle(strong).color : null,
      bg: ws ? getComputedStyle(ws).backgroundColor : null,
    }
  })
  expect(contrastRatio(countColors.strongFg, countColors.bg)).toBeGreaterThanOrEqual(7)
  expect(contrastRatio(countColors.textFg, countColors.bg)).toBeGreaterThanOrEqual(4.5)

  // AL-16: BarChart Y-axis tick text contrast on light card >= 4.5:1
  await expect(page.locator('.recharts-cartesian-axis-tick-value').first()).toBeVisible()
  const chartTick = await page.evaluate(() => {
    const tick = document.querySelector('.recharts-cartesian-axis-tick-value')
    const card = document.querySelector('.v3-chart-frame')
    return {
      fg: tick ? getComputedStyle(tick).fill : null,
      bg: card ? getComputedStyle(card).backgroundColor : null,
    }
  })
  expect(contrastRatio(chartTick.fg, chartTick.bg)).toBeGreaterThanOrEqual(4.5)
})

test('Analisis Kebutuhan memakai tema terang dan peta Dashboard dengan filter lintas tab', async ({ page }) => {
  await mockRpc(page, { rows: THREE_WAY_TIE_ROWS })
  await page.goto('/kebutuhan?kategori=Infrastruktur')
  const tabs = page.getByRole('navigation', { name: 'Tampilan analisis' })
  await expect(page.locator('[data-app-shell="main"]')).toHaveAttribute('data-workspace-theme', 'editorial')
  await expect(page.locator('.needs-summary-calm')).toHaveCSS('background-color', 'rgb(255, 255, 255)')
  await tabs.getByText('Peta').click()
  await expect(page.locator('.ld-window canvas')).toBeVisible()
  await expect(page.locator('.ld-total')).toContainText('1 aspirasi publik')
  await page.getByRole('button', { name: 'Satelit 2D' }).click()
  await page.getByRole('button', { name: 'Relief 3D' }).click()
  await page.getByRole('button', { name: 'Daftar wilayah' }).click()
  await page.locator('.ld-list button').filter({ hasText: 'Bandung' }).click()
  await tabs.getByText('Jejaring').click()
  await expect(page.locator('.stn-studio')).toHaveCSS('color-scheme', 'light')
  await expect(page.locator('.stn-inspector')).toHaveCSS('background-color', 'rgb(255, 255, 255)')
  await tabs.getByText('Peta').click()
  await page.getByRole('button', { name: 'Peta 3D' }).click()
  await expect(page.locator('.ld-window canvas')).toHaveCount(1)
  await expect(page.locator('.ld-heading h2')).toHaveText('Bandung')
  await expect(page.locator('.ld-heading')).toContainText('Infrastruktur')
  await page.getByRole('button', { name: 'Reset filter' }).click()
  await expect(page.locator('.ld-total')).toContainText('3 aspirasi publik')
})

test('AL-04, AL-05, AL-07, AL-11: Sidebar awal diperluas, laporan di atas KPI, progressive disclosure peta, dan kontras Diteruskan >= 4.5:1', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await mockRpc(page)
  await page.goto('/dashboard')

  // AL-04: First-visit desktop sidebar is expanded with visible labels
  const sidebarWidth = await page.locator('#main-sidebar').evaluate((el) => Math.round(el.getBoundingClientRect().width))
  expect(sidebarWidth).toBeGreaterThanOrEqual(200)
  await expect(page.getByRole('button', { name: 'Tutup sidebar' })).toBeVisible()

  await expect(page.getByRole('button', { name: 'Analisis', exact: true })).toHaveCount(0)
  await expect(page.locator('.cmd-deck')).toHaveCount(0)
  await expect(page.locator('.ld-trend')).toHaveJSProperty('open', false)
  // AL-05 & AL-11 on /aspirasi
  await page.goto('/aspirasi')
  await expect(page.locator('.v41-live-inbox')).toBeVisible()
  const order = await page.evaluate(() => {
    const inbox = document.querySelector('.v41-live-inbox')?.getBoundingClientRect().top ?? 0
    const kpi = document.querySelector('.scope-strip')?.getBoundingClientRect().top ?? 0
    return { inbox, kpi }
  })
  expect(order.inbox).toBeLessThan(order.kpi)

  const badgeColors = await page.evaluate(() => {
    const badge = Array.from(document.querySelectorAll('.v3-status-badge')).find((el) =>
      el.textContent?.includes('Diteruskan'),
    )
    if (!badge) return null
    const cs = getComputedStyle(badge)
    return { fg: cs.color, bg: cs.backgroundColor }
  })
  expect(badgeColors).not.toBeNull()
  expect(contrastRatio(badgeColors!.fg, badgeColors!.bg)).toBeGreaterThanOrEqual(4.5)
})

test('AL-06, AL-08, AL-12, AL-14: Laporan awal di beranda, hierarki judul kosong & login, dan batas kontrol >= 3:1', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await mockRpc(page)

  // AL-06: Landing page surfaces an actual report early
  await page.goto('/')
  await expect(page.getByRole('complementary', { name: 'Laporan publik terbaru' }).getByRole('link')).toBeVisible()

  // AL-08: Empty state heading smaller than page h1
  await page.goto('/informasi')
  await expect(page.locator('.v41-publication-empty h2')).toBeVisible()
  const sizes = await page.evaluate(() => ({
    h1: parseFloat(getComputedStyle(document.querySelector('.live-page-head h1')!).fontSize),
    emptyH2: parseFloat(getComputedStyle(document.querySelector('.v41-publication-empty h2')!).fontSize),
  }))
  expect(sizes.emptyH2).toBeLessThan(sizes.h1)

  // AL-12 & AL-14: Login hierarchy & input border contrast >= 3:1
  await page.goto('/akun')
  await expect(page.locator('.auth-card-focused h2')).toBeVisible()
  const loginCheck = await page.evaluate(() => {
    const formH2 = parseFloat(getComputedStyle(document.querySelector('.auth-card-focused h2')!).fontSize)
    const asideHead = parseFloat(getComputedStyle(document.querySelector('.v41-account-context h3')!).fontSize)
    const input = document.querySelector('.auth-card-focused input[type="email"]')!
    const card = document.querySelector('.auth-card-focused')!
    return {
      formH2,
      asideHead,
      border: getComputedStyle(input).borderTopColor,
      bg: getComputedStyle(card).backgroundColor,
    }
  })
  expect(loginCheck.asideHead).toBeLessThan(loginCheck.formH2)
  expect(contrastRatio(loginCheck.border, loginCheck.bg)).toBeGreaterThanOrEqual(3)
})

test('AL-03: Banner panduan moderasi memenuhi kontras >= 4.5:1', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/demo/moderasi')
  await page.getByRole('button', { name: /Coba sebagai Moderator/ }).click()
  await expect(page.locator('.cm-dark-feature')).toBeVisible()
  const colors = await page.evaluate(() => {
    const box = document.querySelector('.cm-dark-feature')!
    const overline = box.querySelector('.cm-overline')!
    const p = box.querySelector('p')!
    return {
      bg: getComputedStyle(box).backgroundColor,
      overlineFg: getComputedStyle(overline).color,
      pFg: getComputedStyle(p).color,
    }
  })
  expect(contrastRatio(colors.overlineFg, colors.bg)).toBeGreaterThanOrEqual(4.5)
  expect(contrastRatio(colors.pFg, colors.bg)).toBeGreaterThanOrEqual(4.5)
})

test('AL-10 & AL-13: Tidak ada horizontal overflow pada 360px dan 320px (Pengunjung & Masyarakat)', async ({ page }) => {
  await mockRpc(page, { authenticated: false })
  for (const width of [360, 320]) {
    await page.setViewportSize({ width, height: 800 })
    for (const route of ['/', '/dashboard', '/aspirasi', '/kebutuhan', '/akun']) {
      await page.goto(route)
      await page.waitForTimeout(200)
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      expect(overflow, `Public overflow on ${route} at ${width}px`).toBeLessThanOrEqual(0)
    }
  }

  // Authenticated citizen routes at 360px and 320px
  await mockRpc(page, { authenticated: true })
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto('/akun')
  await page.getByLabel('Email', { exact: true }).fill('warga@example.invalid')
  await page.getByLabel('Kata sandi').fill('contoh-fixture-test')
  await page.getByRole('button', { name: 'Masuk', exact: true }).click()
  await page.waitForTimeout(500)
  for (const width of [360, 320]) {
    await page.setViewportSize({ width, height: 800 })
    for (const route of ['/aspirasi/baru', '/aspirasi/saya', '/notifikasi', '/akun']) {
      await page.goto(route)
      await page.waitForTimeout(200)
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      expect(overflow, `Authenticated overflow on ${route} at ${width}px`).toBeLessThanOrEqual(0)
    }
  }
})
