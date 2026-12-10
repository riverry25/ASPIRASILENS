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
  console.log(
    'PASS: migration, grants, identity, publication, jurisdiction, history, catalog, aggregate and safe repeat.',
  )
} finally {
  await db.close()
}
