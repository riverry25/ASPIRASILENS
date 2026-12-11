import { test, expect } from '@playwright/test'

test('Halaman terhubung memakai hasil RPC, menampilkan kesalahan, dan membatasi menu pengunjung', async ({ page }) => {
  let ready = false
  await page.route('**/rest/v1/rpc/**', async (route) => {
    const name = new URL(route.request().url()).pathname.split('/').pop()
    const fixtures: Record<string, unknown> = {
      al_account: { role: 'Pengunjung', alias: null, region: null },
      al_list: [
        {
          id: 'uji-1',
          title: 'Jalur pejalan kaki',
          body: 'Perbaikan jalur menuju pasar.',
          region: 'Bandung',
          category: 'Infrastruktur',
          publication: 'disetujui',
          stage: 'Ditanggapi',
          created_at: '2026-12-04',
          history: [],
        },
      ],
      al_dashboard: [{ stage: 'Ditanggapi', total: 1 }],
    }
    const failure = name === 'al_list' && !ready
    await route.fulfill({
      status: failure ? 503 : 200,
      contentType: 'application/json',
      body: JSON.stringify(failure ? { message: 'Gangguan simulasi' } : fixtures[name ?? '']),
    })
  })
  await page.goto('/terhubung/dashboard')
  await expect(page.getByRole('heading', { name: '1 aspirasi publik' })).toBeVisible({ timeout: 20000 })
  await expect(page.getByRole('link', { name: 'Moderasi', exact: true })).toHaveCount(0)
  await page.getByRole('link', { name: 'Aspirasi Publik', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('Permintaan gagal')
  ready = true
  await page.getByRole('button', { name: 'Muat ulang' }).click()
  await page.getByText('Jalur pejalan kaki', { exact: true }).first().click()
  await expect(page.getByText('Perbaikan jalur menuju pasar.')).toBeVisible()
  await page.goto('/terhubung/dashboard')
  const metrics = page.getByRole('region', { name: 'Ringkasan statistik aspirasi' })
  await expect(metrics.getByRole('button', { name: /Total Aspirasi Publik/ })).toBeInViewport({ ratio: 0.75 })
  await expect(page.getByLabel('Kecepatan waktu')).toHaveCount(0)
  await page.goto('/terhubung/moderasi')
  await expect(page.getByText('Halaman ini tidak tersedia untuk peran Pengunjung.')).toBeVisible()
})

test('Pendaftaran, login warga, pengiriman dan pelacakan lewat antarmuka Supabase', async ({ page }) => {
  let submitted: Record<string, string> | undefined
  let signedIn = false
  const uid = '11111111-1111-4111-8111-111111111100'
  const user = {
    id: uid,
    aud: 'authenticated',
    email: 'warga@example.invalid',
    app_metadata: {},
    user_metadata: {},
    created_at: new Date().toISOString(),
  }
  await page.route('**/auth/v1/**', async (route) => {
    const login = route.request().url().includes('/token')
    signedIn = login
    const token = login
      ? {
          access_token: 'fixture-test-only',
          refresh_token: 'fixture-refresh-only',
          token_type: 'bearer',
          expires_in: 3600,
          user,
        }
      : user
    await route.fulfill({ json: token })
  })
  await page.route('**/rest/v1/rpc/**', async (route) => {
    const name = new URL(route.request().url()).pathname.split('/').pop()
    if (name === 'al_submit') submitted = route.request().postDataJSON()
    const data =
      name === 'al_account'
        ? { role: signedIn ? 'Masyarakat' : 'Pengunjung', alias: null, region: null }
        : name === 'al_submit'
          ? submitted?.p_id
          : submitted
            ? [
                {
                  id: submitted.p_id,
                  title: submitted.p_title,
                  body: submitted.p_body,
                  region: submitted.p_region,
                  category: submitted.p_category,
                  stage: 'Diterima',
                  publication: 'menunggu',
                  history: [],
                },
              ]
            : []
    await route.fulfill({ json: data })
  })
  await page.goto('/terhubung/akun')
  await page.getByRole('button', { name: 'Buat akun warga' }).click()
  const fillAccount = async () => {
    await page.getByLabel('Email', { exact: true }).fill(user.email)
    await page.getByLabel('Kata sandi').fill('contoh-fixture-test')
  }
  await fillAccount()
  await page.getByRole('button', { name: 'Daftar', exact: true }).click()
  await expect(page.getByRole('status')).toContainText('Permintaan pendaftaran diproses')
  await page.getByRole('button', { name: 'Sudah punya akun' }).click()
  await fillAccount()
  await page.getByRole('button', { name: 'Masuk', exact: true }).click()
  await page.getByRole('link', { name: 'Sampaikan Aspirasi' }).click()
  await page.getByLabel('Judul').fill('Penerangan area pasar')
  await page.getByLabel('Wilayah layanan').fill('Bandung')
  await page.getByLabel('Isi aspirasi').fill('Mohon tinjau penerangan pada area pasar contoh.')
  await page.getByRole('button', { name: 'Kirim untuk ditinjau' }).click()
  await page.getByRole('link', { name: 'Lacak aspirasi saya' }).click()
  await expect(page.getByRole('heading', { name: 'Penerangan area pasar', exact: true })).toBeVisible()
  expect(submitted?.p_region).toBe('Bandung')
})

test('Pencarian publik membuka data di halaman kedua dan mempertahankan batas baca publik', async ({ page }) => {
  const rows = Array.from({ length: 26 }, (_, i) => ({
    id: '12345678-0000-4000-8000-' + String(i).padStart(12, '0'),
    title: i === 25 ? 'Lampu taman contoh' : 'Catatan ' + i,
    body: 'Catatan pengujian antarmuka.',
    region: i === 25 ? 'Bandung' : 'Medan',
    category: 'Lingkungan',
    stage: 'Diterima',
    publication: 'disetujui',
    history: [],
  }))
  const scopes = new Set<string>()
  await page.route('**/rest/v1/rpc/**', async (route) => {
    const method = new URL(route.request().url()).pathname.split('/').pop()
    const args = route.request().postDataJSON()
    if (method === 'al_list') scopes.add(args.p_scope)
    const data =
      method === 'al_account'
        ? { role: 'Pengunjung', alias: null, region: null }
        : method === 'al_list'
          ? rows.slice(args.p_page * 25, (args.p_page + 1) * 25)
          : []
    await route.fulfill({ json: data })
  })
  await page.goto('/terhubung/publik')
  await page.getByRole('button', { name: 'Buka pencarian cepat' }).click()
  await page.getByRole('searchbox', { name: 'Cari halaman' }).fill('lampu')
  await page.getByRole('button', { name: /Lampu taman contoh/ }).click()
  await expect(page).toHaveURL(/aspirasi\?id=12345678-0000-4000-8000-000000000025/)
  await expect(page.getByRole('heading', { name: 'Lampu taman contoh' })).toBeVisible()
  await page.getByRole('button', { name: 'Lepas filter tautan' }).click()
  await expect(page).toHaveURL(/aspirasi$/)
  await page.getByRole('searchbox', { name: 'Cari aspirasi' }).fill('lampu')
  await expect(page.getByRole('heading', { name: 'Lampu taman contoh' })).toBeVisible()
  expect([...scopes]).toEqual(['publik'])
})

test('register program dan jurnal membuka publikasi tanpa riwayat aspirasi', async ({ page }) => {
  const program = {
    id: 'uji-program',
    title: 'Program uji jalur pejalan kaki',
    body: 'Keterangan program sintetis.',
    period: '2026',
    target: 10,
    realized: 4,
    unit: 'lokasi',
  }
  const article = {
    id: 'uji-artikel',
    title: 'Jurnal uji layanan',
    body: 'Isi publikasi sintetis.',
    updated_at: '2026-12-04',
  }
  await page.route('**/rest/v1/rpc/al_account', (route) =>
    route.fulfill({ json: { role: 'Pengunjung', alias: null, region: null } }),
  )
  await page.route('**/rest/v1/rpc/al_content', (route) =>
    route.fulfill({ json: [route.request().postDataJSON().p_kind === 'program' ? program : article] }),
  )
  await page.goto('/terhubung/program')
  await expect(page.getByRole('rowheader', { name: /Program uji jalur pejalan kaki/ })).toBeVisible()
  await expect(page.getByText('40% dari target')).toBeVisible()
  await expect(page.getByRole('columnheader')).toHaveCount(4)

  await page.goto('/terhubung/artikel')
  await expect(page.getByRole('heading', { name: article.title })).toBeVisible()
  await expect(page.locator('article time')).toHaveAttribute('datetime', article.updated_at)
  await expect(page.getByRole('table')).toHaveCount(0)
})
