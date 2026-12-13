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
  await expect(page.getByRole('button', { name: 'Analisis', exact: true })).toHaveCount(0)
  await expect(page.locator('.cmd-deck')).toHaveCount(0)
  await expect(page.locator('.ld-total')).toBeInViewport({ ratio: 0.75 })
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

test('AI FactCheck terhubung menjalankan verifikasi dinamis, menampilkan bukti, riwayat, dan tinjauan moderator', async ({ page }) => {
  let reviewSubmitted: Record<string, unknown> | undefined
  const runId = '66666666-6666-4666-8666-666666666666'
  const verifyPayload = {
    id: runId,
    persisted: true,
    persistence_note: null,
    input_mode: 'text',
    redacted_input: 'Delapan dari 12 ruas Jalur Rimbun tercatat selesai pada Semester II.',
    source_url: null,
    extracted_source: null,
    claim_type: 'factual_claim',
    verdict: 'Didukung',
    direct_answer: 'Ya, sejalan dengan bukti yang ditemukan: Register program mencatat realisasi 8 dari 12 ruas pada Semester II.',
    verdict_reason: 'Register program mencatat realisasi 8 dari 12 ruas pada Semester II.',
    limitations: 'Verifikasi terbatas pada korpus publik yang tersedia.',
    hoax_assessment: {
      level: 'Rendah',
      label: 'Sesuai Bukti Rujukan',
      explanation: 'Tidak ditemukan indikasi hoaks terhadap bukti yang tersedia.',
    },
    needs_human_review: true,
    verifier_mode: 'local_deterministic',
    nlp_signals: {
      claim_type: 'factual_claim',
      claim_confidence: 0.91,
      hoax_risk_label: 'neutral_claim',
      hoax_risk_score: 0.08,
      model_id: 'claim_type-svm-2026.12.13-v1',
      method: 'tfidf_calibrated_linear_svm',
      model_version: '2026.12.13-v1',
      preprocess_version: 'id-clean-v1',
      dataset_version: 'seed-id-v1',
      segments: ['Delapan dari 12 ruas Jalur Rimbun tercatat selesai pada Semester II'],
      model_note: 'Model baseline TF-IDF + Calibrated Linear SVM.',
    },
    evidences: [
      {
        source_kind: 'program',
        source_ref_id: '33333333-3333-4333-8333-333333333333',
        title: 'Jalur Rimbun',
        publisher: 'Register Program AspirasiLens',
        url: '/program',
        published_at: '2026-12-06T00:00:00Z',
        excerpt: 'Target: 12 ruas, Realisasi: 8 ruas, Periode: Semester II.',
        relation: 'Pendukung',
        relevance_score: 0.92,
        scope_note: 'Indikator program pemerintah terpublikasi.',
      },
    ],
    stages: [{ name: 'Verifikasi bukti & putusan', status: 'done', detail: 'Putusan: Didukung.' }],
  }

  await page.route('**/api/factcheck/model-info', async (route) => {
    await route.fulfill({
      json: {
        model_version: '2026.12.13-v1',
        preprocess_version: 'id-clean-v1',
        dataset_version: 'seed-id-v1',
        sample_count: 120,
        limitations: 'Baseline TF-IDF + Linear SVM.',
        models: {
          claim_type: { model_id: 'claim_type-svm', method: 'tfidf_calibrated_linear_svm', metrics: { holdout: { accuracy: 0.77, macro_f1: 0.75 } } },
          hoax_risk: { model_id: 'hoax_risk-svm', method: 'tfidf_calibrated_linear_svm', metrics: { holdout: { accuracy: 1, macro_f1: 1 } } },
        },
        connectors: { supabase_corpus: true, google_factcheck_api: false, youtube_api: false, gemini_verifier: false },
      },
    })
  })
  await page.route('**/api/factcheck/verify', async (route) => {
    await route.fulfill({ json: verifyPayload })
  })
  await page.route('**/auth/v1/**', async (route) => {
    await route.fulfill({
      json: {
        access_token: 'mod-token',
        refresh_token: 'mod-refresh',
        token_type: 'bearer',
        expires_in: 3600,
        user: { id: '22222222-2222-4222-8222-222222222222', email: 'mod@example.invalid', aud: 'authenticated', app_metadata: {}, user_metadata: {} },
      },
    })
  })
  let signedIn = false
  await page.route('**/rest/v1/rpc/**', async (route) => {
    const name = new URL(route.request().url()).pathname.split('/').pop()
    if (name === 'al_factcheck_review') {
      reviewSubmitted = route.request().postDataJSON()
      return route.fulfill({ json: null })
    }
    if (name === 'al_account') return route.fulfill({ json: { role: signedIn ? 'Moderator' : 'Pengunjung', alias: signedIn ? 'Moderator Uji' : null, region: null } })
    if (name === 'al_factcheck_list') {
      return route.fulfill({
        json: [
          {
            id: runId,
            input_mode: 'text',
            input_text: verifyPayload.redacted_input,
            claim_type: 'factual_claim',
            verdict: 'Didukung',
            review_status: reviewSubmitted ? 'terverifikasi' : 'menunggu_tinjauan',
            evidence_count: 1,
            created_at: '2026-12-13T06:00:00Z',
          },
        ],
      })
    }
    if (name === 'al_factcheck_detail') {
      return route.fulfill({
        json: {
          ...verifyPayload,
          input_text: verifyPayload.redacted_input,
          review_status: reviewSubmitted ? 'terverifikasi' : 'menunggu_tinjauan',
          review_note: reviewSubmitted?.p_note ?? null,
          created_at: '2026-12-13T06:00:00Z',
        },
      })
    }
    return route.fulfill({ json: [] })
  })

  await page.goto('/akun')
  await page.getByLabel('Email', { exact: true }).fill('mod@example.invalid')
  await page.getByLabel('Kata sandi').fill('sandi-moderator-uji')
  signedIn = true
  await page.getByRole('button', { name: 'Masuk', exact: true }).click()
  await expect(page.locator('.user-pill')).toContainText('Moderator Uji')
  await page.getByRole('navigation', { name: 'Navigasi data terhubung' }).getByRole('link', { name: 'AI FactCheck', exact: true }).click()

  await expect(page.getByText(/tfidf_calibrated_linear_svm/).first()).toBeVisible()
  await page.getByLabel('Pertanyaan atau klaim yang ingin diperiksa').fill(verifyPayload.redacted_input)
  await page.getByRole('button', { name: 'Periksa klaim' }).click()

  await expect(page.getByRole('heading', { name: 'Didukung' })).toBeVisible()
  await expect(page.getByText('Risiko Hoaks: Rendah')).toBeVisible()
  await expect(page.getByText('Register Program AspirasiLens', { exact: true })).toBeVisible()
  await page.getByLabel('Alasan tinjauan (8–1500 karakter)').fill('Sudah cocok dengan register program resmi Semester II.')
  await page.getByRole('button', { name: 'Tandai terverifikasi' }).click()
  await expect(page.getByText('Hasil pemeriksaan ditandai terverifikasi.')).toBeVisible()
  expect(reviewSubmitted?.p_status).toBe('terverifikasi')
})

test('AI FactCheck tetap stabil dengan pesan jujur saat layanan backend lokal belum berjalan', async ({ page }) => {
  await page.route('**/api/factcheck/**', (route) => route.abort('connectionrefused'))
  await page.route('**/rest/v1/rpc/**', async (route) => {
    const name = new URL(route.request().url()).pathname.split('/').pop()
    if (name === 'al_account') return route.fulfill({ json: { role: 'Pengunjung', alias: null, region: null } })
    if (name === 'al_factcheck_list') return route.fulfill({ status: 404, json: { code: 'PGRST202' } })
    return route.fulfill({ json: [] })
  })
  await page.goto('/factcheck')
  await expect(page.getByText(/Backend Python AI FactCheck belum terdeteksi/)).toBeVisible()
  await expect(page.getByText(/002_factcheck\.sql/)).toBeVisible()
})

test('AI FactCheck menyaring komentar keluhan YouTube via NLP dan mendukung input gabungan teks + URL', async ({ page }) => {
  let lastVerifyPayload: Record<string, unknown> | undefined
  await page.route('**/api/factcheck/model-info', async (route) => {
    await route.fulfill({
      json: {
        model_version: '2026.12.13-v2',
        preprocess_version: 'id-clean-v1',
        dataset_version: 'seed-id-v1',
        sample_count: 120,
        complaints_sample_count: 100,
        limitations: 'Baseline TF-IDF + Calibrated Linear SVM.',
        models: {
          claim_type: { model_id: 'claim-svm', method: 'tfidf_calibrated_linear_svm', metrics: { holdout: { accuracy: 0.77, macro_f1: 0.75 } } },
          hoax_risk: { model_id: 'hoax-svm', method: 'tfidf_calibrated_linear_svm', metrics: { holdout: { accuracy: 1, macro_f1: 1 } } },
          comment_intent: { model_id: 'comp-svm', method: 'tfidf_calibrated_linear_svm', metrics: { holdout: { accuracy: 0.88, macro_f1: 0.88 } } },
        },
        connectors: { wikipedia_id: true, google_news_id: true, supabase_corpus: true, google_factcheck_api: false, youtube_api: true, gemini_verifier: false },
      },
    })
  })
  await page.route('**/api/factcheck/youtube-preview', async (route) => {
    await route.fulfill({
      json: {
        video_id: 'dQw4w9WgXcQ',
        canonical_url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        title: 'Kang Dedi Tinjau Jalan Provinsi di Jawa Barat',
        channel: 'Kanal Jawa Barat',
        description_excerpt: 'Kunjungan perbaikan infrastruktur.',
        total_scanned_comments: 20,
        filtered_complaint_count: 1,
        used_api_key: true,
        comments: [
          {
            comment_id: 'c1',
            author_masked: 'Warga #1',
            text: 'Kang Dedi jalanan di daerah Bandung rusak banyak sudah berbulan-bulan',
            like_count: 35,
            is_complaint: true,
            complaint_score: 0.95,
            topic_hint: 'Infrastruktur',
          },
        ],
      },
    })
  })
  await page.route('**/api/factcheck/verify', async (route) => {
    lastVerifyPayload = route.request().postDataJSON()
    await route.fulfill({
      json: {
        id: '88888888-8888-4888-8888-888888888888',
        persisted: false,
        input_mode: 'youtube',
        redacted_input: String(lastVerifyPayload?.selected_comment || lastVerifyPayload?.claim_text || ''),
        source_url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        claim_type: 'factual_claim',
        verdict: 'Bukti Sebagian',
        direct_answer: 'Sebagian terkonfirmasi: berdasarkan Kompas.com, perbaikan beberapa ruas jalan di Bandung sedang dikerjakan.',
        verdict_reason: 'Terdapat 1 berita media terkait kondisi jalan di Bandung.',
        limitations: 'Perlu verifikasi titik lokasi rinci.',
        hoax_assessment: {
          level: 'Sedang',
          label: 'Sebagian Terkonfirmasi · Perlu Konteks',
          explanation: 'Berita media mengonfirmasi sebagian laporan jalan rusak di Bandung.',
        },
        needs_human_review: true,
        verifier_mode: 'local_deterministic',
        nlp_signals: {
          claim_type: 'factual_claim',
          claim_confidence: 0.95,
          hoax_risk_label: 'neutral_claim',
          hoax_risk_score: 0.04,
          model_id: 'claim-svm',
          method: 'tfidf_calibrated_linear_svm',
          model_version: '2026.12.13-v2',
          preprocess_version: 'id-clean-v1',
          dataset_version: 'seed-id-v1',
          segments: ['Kang Dedi jalanan di daerah Bandung rusak banyak sudah berbulan-bulan'],
        },
        evidences: [
          {
            source_kind: 'berita_web',
            title: 'Perbaikan Jalan Rusak Bandung',
            publisher: 'Kompas.com',
            url: 'https://kompas.com/contoh',
            excerpt: 'Sejumlah ruas jalan di Bandung sedang diperbaiki.',
            relation: 'Sebagian',
            relevance_score: 0.83,
            scope_note: 'Indeks Google News Indonesia.',
          },
        ],
        stages: [{ name: 'Penelusuran bukti terbuka & internal', status: 'done', detail: '1 Berita Media Indonesia.' }],
      },
    })
  })
  await page.route('**/rest/v1/rpc/**', async (route) => {
    const name = new URL(route.request().url()).pathname.split('/').pop()
    if (name === 'al_account') return route.fulfill({ json: { role: 'Pengunjung', alias: null, region: null } })
    return route.fulfill({ json: [] })
  })

  await page.goto('/factcheck')
  await page.getByLabel(/Tautan video YouTube/).fill('https://www.youtube.com/watch?v=dQw4w9WgXcQ')
  await page.getByRole('button', { name: 'Muat video & saring keluhan warga' }).click()
  await expect(page.getByText(/NLP menyaring 1 keluhan warga dari 20 komentar/)).toBeVisible()
  await expect(page.getByText(/Infrastruktur/)).toBeVisible()

  await page.getByRole('button', { name: 'Cek fakta komentar ini' }).click()
  await expect(page.getByRole('heading', { name: 'Bukti Sebagian' })).toBeVisible()
  await expect(page.getByText('Risiko Hoaks: Sedang')).toBeVisible()
  await expect(page.getByText(/Sebagian terkonfirmasi: berdasarkan Kompas.com/)).toBeVisible()
  expect(lastVerifyPayload?.source_url).toBe('https://www.youtube.com/watch?v=dQw4w9WgXcQ')
  expect(lastVerifyPayload?.selected_comment).toContain('Bandung rusak banyak')
})
