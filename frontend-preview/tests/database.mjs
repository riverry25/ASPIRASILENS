import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'

const db = new PGlite()
try {
  await db.exec(`create role anon; create role authenticated;
 create schema auth; create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;`)
  const sql = await readFile(new URL('../supabase/001_integrasi.sql', import.meta.url), 'utf8')
  await db.exec(sql)
  const users = Array.from({ length: 6 }, (_, i) => '11111111-1111-4111-8111-00000000000' + i)
  for (const u of users) await db.query('insert into auth.users values($1)', [u])
  for (const [i, role, region] of [
    [2, 'Moderator', null],
    [3, 'Instansi', 'Bandung'],
    [4, 'Instansi', 'Medan'],
    [5, 'Administrator', null],
  ])
    await db.query('insert into al_core.members values($1,$2,$3)', [users[i], role, region])
  const as = async (i) => {
    await db.exec('reset role')
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [users[i] ?? ''])
    await db.exec('set role ' + (users[i] ? 'authenticated' : 'anon'))
  }
  const query = (q, args = []) => db.query(q, args).then((r) => r.rows)
  const list = (scope) => query('select * from public.al_list($1)', [scope])
  const id = '22222222-2222-4222-8222-222222222222'
  const submit = () =>
    query('select public.al_submit($1,$2,$3,$4,$5)', [
      id,
      'Lampu penyeberangan',
      'Mohon periksa lampu penyeberangan pada area pasar.',
      'Bandung',
      'Infrastruktur',
    ])
  const action = (status) =>
    query('select public.al_action($1,$2,$3)', [id, status, 'Catatan sintetis untuk pengujian.'])
  await as(-1)
  await assert.rejects(submit)
  assert.equal((await list('publik')).length, 0)
  await as(0)
  await submit()
  await submit()
  assert.equal((await list('saya')).length, 1)
  await query("select public.al_profile('Warga contoh')")
  assert.equal((await query('select public.al_account() a'))[0].a.alias, 'Warga contoh')
  await as(1)
  assert.deepEqual(await list('saya'), [])
  await assert.rejects(() => action('disetujui'))
  await as(2)
  assert.equal((await list('moderasi')).length, 1)
  await action('disetujui')
  await assert.rejects(() => action('ditolak'))
  await as(-1)
  assert.equal((await list('publik'))[0].history.length, 0)
  await as(4)
  assert.deepEqual(await list('instansi'), [])
  await assert.rejects(() => action('Ditanggapi'))
  await as(3)
  await action('Ditanggapi')
  await assert.rejects(() => action('Diselesaikan'))
  await action('Ditindaklanjuti')
  await action('Diselesaikan')
  await as(0)
  assert.equal((await query('select * from public.al_notifications()')).length, 5)
  const publish = () =>
    query("select public.al_publish($1,'artikel','Berita contoh','Artikel sintetis untuk pengujian.')", [id])
  await assert.rejects(publish)
  await as(5)
  await publish()
  const programId = '33333333-3333-4333-8333-333333333333'
  const publishProgram = (target) =>
    query(
      "select public.al_publish($1,'program','Jalur terang','Laporan pekerjaan fiktif.',$2,3,'ruas','Semester II')",
      [programId, target],
    )
  await assert.rejects(() => publishProgram(0))
  await publishProgram(5)
  assert.equal(Number((await query("select * from public.al_content('program')"))[0].target), 5)
  await as(-1)
  assert.equal((await query("select * from public.al_content('artikel')")).length, 1)
  assert.equal((await query('select * from public.al_dashboard()'))[0].stage, 'Diselesaikan')
  await assert.rejects(() => query('select * from al_core.aspirations'))
  await db.exec('reset role')
  await assert.rejects(() => db.exec(sql))
  await db.exec('rollback')
  assert.equal((await query('select count(*) n from al_core.aspirations'))[0].n, 1)

  // Task 1: Uji migrasi aditif 002_factcheck.sql
  const sqlFactcheck = await readFile(new URL('../supabase/002_factcheck.sql', import.meta.url), 'utf8')
  await db.exec(sqlFactcheck)

  // Tambahkan 1 aspirasi privat (status menunggu) untuk memastikan tidak bocor ke korpus FactCheck
  const privateAspId = '44444444-4444-4444-8444-444444444444'
  await as(0)
  await query('select public.al_submit($1,$2,$3,$4,$5)', [
    privateAspId,
    'Rahasia jalur terang privat',
    'Laporan privat jalur terang yang belum disetujui publikasi tidak boleh muncul.',
    'Bandung',
    'Infrastruktur',
  ])

  // Pencarian korpus oleh pengunjung: harus menemukan program & artikel publik, TIDAK menemukan aspirasi menunggu
  await as(-1)
  const corpus = await query("select * from public.al_factcheck_search_corpus('jalur terang lampu penyeberangan', 10)")
  assert.ok(corpus.some((row) => row.source_kind === 'program' && row.title === 'Jalur terang'))
  assert.ok(corpus.some((row) => row.source_kind === 'aspirasi_publik' && row.source_ref_id === id))
  assert.ok(!corpus.some((row) => row.source_ref_id === privateAspId), 'Aspirasi privat tidak boleh bocor ke korpus')

  // Simpan pemeriksaan FactCheck secara atomik dengan 1 bukti
  const runId = '55555555-5555-4555-8555-555555555555'
  await as(0)
  const saved = await query(
    `select public.al_factcheck_save($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10::jsonb,$11) as id`,
    [
      runId,
      'text',
      'Program Jalur terang sudah menyelesaikan tiga dari lima ruas pada Semester II.',
      null,
      'factual_claim',
      'Didukung',
      'Data register program mencatat realisasi 3 dari 5 ruas pada Semester II.',
      'Verifikasi terbatas pada korpus internal terpublikasi.',
      JSON.stringify({ model_id: 'claim-svm-v1', method: 'tfidf_linear_svm' }),
      JSON.stringify([
        {
          source_kind: 'program',
          source_ref_id: programId,
          title: 'Jalur terang',
          publisher: 'Register Program AspirasiLens',
          url: '/program',
          published_at: null,
          excerpt: 'Target 5 ruas, realisasi 3 ruas pada Semester II.',
          relation: 'Pendukung',
          relevance_score: 0.91,
          scope_note: 'Data indikator program pemerintah di Supabase.',
        },
      ]),
      true,
    ],
  )
  assert.equal(saved[0].id, runId)

  // Pengunjung bisa membaca detail & riwayat tanpa UUID pribadi
  await as(-1)
  const listFc = await query('select * from public.al_factcheck_list(0, false)')
  assert.equal(listFc.length, 1)
  assert.equal(listFc[0].review_status, 'menunggu_tinjauan')
  const detailFc = (await query('select public.al_factcheck_detail($1) as d', [runId]))[0].d
  assert.equal(detailFc.verdict, 'Didukung')
  assert.equal(detailFc.evidences.length, 1)
  assert.equal(detailFc.requester_id, undefined)

  // Non-moderator ditolak meninjau atau melihat antrean moderasi
  await assert.rejects(() => query("select public.al_factcheck_review($1,'terverifikasi','Sudah diperiksa publik.')", [runId]))
  assert.deepEqual(await query('select * from public.al_factcheck_list(0, true)'), [])

  // Moderator dapat melihat antrean tinjauan dan memverifikasi hasil
  await as(2)
  assert.equal((await query('select * from public.al_factcheck_list(0, true)')).length, 1)
  await query("select public.al_factcheck_review($1,'terverifikasi','Cocok dengan register program Semester II.',null)", [runId])
  const reviewedFc = (await query('select public.al_factcheck_detail($1) as d', [runId]))[0].d
  assert.equal(reviewedFc.review_status, 'terverifikasi')

  // Akses langsung ke tabel privat al_core.factcheck_runs harus ditolak
  await assert.rejects(() => query('select * from al_core.factcheck_runs'))

  // Pengulangan migrasi 002_factcheck.sql harus gagal aman (atomik)
  await db.exec('reset role')
  await assert.rejects(() => db.exec(sqlFactcheck))
  await db.exec('rollback')
  assert.equal((await query('select count(*) n from al_core.factcheck_runs'))[0].n, 1)

  console.log(
    'PASS: migration 001+002, grants, identity, publication, jurisdiction, history, catalog, factcheck corpus/review and safe repeat.',
  )
} finally {
  await db.close()
}
