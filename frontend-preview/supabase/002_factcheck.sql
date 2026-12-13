-- AspirasiLens v2 — Ekstensi Aditif AI FactCheck Berbasis Bukti.
-- Jalankan satu kali setelah 001_integrasi.sql sebagai pemilik proyek.
-- Tidak mengubah atau menghapus tabel/data dari 001_integrasi.sql.
begin;

create table al_core.factcheck_runs (
  id uuid primary key,
  requester_id uuid references auth.users(id) on delete set null,
  input_mode text not null check (input_mode in ('text', 'url', 'youtube')),
  input_text text not null check (length(trim(input_text)) between 8 and 2000),
  source_url text check (
    source_url is null
    or (length(trim(source_url)) between 10 and 1000 and source_url ~ '^https?://')
  ),
  claim_type text not null check (claim_type in ('factual_claim', 'opinion', 'ambiguous')),
  verdict text not null check (
    verdict in ('Didukung', 'Bertentangan', 'Bukti Sebagian', 'Belum Cukup Bukti', 'Bukan Klaim Faktual')
  ),
  verdict_reason text not null check (length(trim(verdict_reason)) between 8 and 2000),
  limitations text not null check (length(trim(limitations)) between 8 and 2000),
  nlp_signals jsonb not null default '{}'::jsonb,
  review_status text not null default 'otomatis' check (
    review_status in ('otomatis', 'menunggu_tinjauan', 'terverifikasi', 'dikoreksi')
  ),
  reviewer_id uuid references auth.users(id) on delete set null,
  review_note text check (review_note is null or length(trim(review_note)) between 8 and 1500),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create index on al_core.factcheck_runs (created_at desc, id);
create index on al_core.factcheck_runs (requester_id, created_at desc);
create index on al_core.factcheck_runs (review_status, created_at desc);

create table al_core.factcheck_evidences (
  id bigint generated always as identity primary key,
  run_id uuid not null references al_core.factcheck_runs(id) on delete cascade,
  source_kind text not null check (
    source_kind in ('program', 'artikel', 'aspirasi_publik', 'web_eksternal', 'factcheck_eksternal', 'youtube_context')
  ),
  source_ref_id uuid,
  title text not null check (length(trim(title)) between 2 and 300),
  publisher text not null check (length(trim(publisher)) between 2 and 200),
  url text check (url is null or length(trim(url)) between 1 and 1000),
  published_at timestamptz,
  retrieved_at timestamptz not null default now(),
  excerpt text not null check (length(trim(excerpt)) between 4 and 2000),
  relation text not null check (relation in ('Pendukung', 'Bertentangan', 'Sebagian', 'Tidak memadai')),
  relevance_score real not null default 0 check (relevance_score >= 0 and relevance_score <= 1),
  scope_note text not null default ''
);

create index on al_core.factcheck_evidences (run_id, relevance_score desc, id);

create table al_core.model_registry (
  model_id text primary key,
  task text not null,
  method text not null,
  model_version text not null,
  dataset_version text not null,
  dataset_hash text not null,
  artifact_hash text not null,
  metrics jsonb not null default '{}'::jsonb,
  status text not null check (status in ('candidate', 'approved', 'retired')),
  trained_at timestamptz not null default now()
);

-- Indeks Full-Text Search (simple config agar kata negasi bahasa Indonesia tetap utuh)
create index al_core_content_fts_idx
  on al_core.content
  using gin (to_tsvector('simple', coalesce(title, '') || ' ' || coalesce(body, '') || ' ' || coalesce(period, '')));

create index al_core_aspirations_fts_idx
  on al_core.aspirations
  using gin (to_tsvector('simple', coalesce(title, '') || ' ' || coalesce(body, '') || ' ' || coalesce(region, '') || ' ' || coalesce(category, '')));

-- Default-deny RLS pada seluruh tabel baru di skema privat al_core
alter table al_core.factcheck_runs enable row level security;
alter table al_core.factcheck_evidences enable row level security;
alter table al_core.model_registry enable row level security;
revoke all on table al_core.factcheck_runs, al_core.factcheck_evidences, al_core.model_registry from public, anon, authenticated;

-- 1. Pencarian korpus bukti internal yang HANYA membaca data publik terotorisasi
create function public.al_factcheck_search_corpus(p_query text, p_limit integer default 6)
returns table (
  source_kind text,
  source_ref_id uuid,
  title text,
  publisher text,
  excerpt text,
  published_at timestamptz,
  scope_note text,
  rank real
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_tokens text;
  v_tsq tsquery;
  v_lim integer := least(greatest(coalesce(p_limit, 6), 1), 12);
begin
  select string_agg(tok, ' | ')
  into v_tokens
  from (
    select distinct lower(tok) as tok
    from regexp_split_to_table(regexp_replace(coalesce(p_query, ''), '[^a-zA-Z0-9]+', ' ', 'g'), '\s+') as tok
    where length(tok) >= 3
      and lower(tok) not in ('yang', 'dan', 'untuk', 'dengan', 'dari', 'pada', 'atau', 'ini', 'itu', 'adalah', 'dalam', 'oleh', 'akan', 'sudah', 'telah', 'bahwa')
    limit 16
  ) t;

  if v_tokens is null or length(v_tokens) = 0 then
    return;
  end if;

  v_tsq := to_tsquery('simple', v_tokens);

  return query
  with content_hits as (
    select
      c.kind as source_kind,
      c.id as source_ref_id,
      c.title,
      case when c.kind = 'program' then 'Register Program AspirasiLens' else 'Jurnal Informasi Publik AspirasiLens' end as publisher,
      case
        when c.kind = 'program' then
          left(
            trim(c.body) || ' (Target: ' || c.target::text || ' ' || c.unit || ', Realisasi: ' || c.realized::text || ' ' || c.unit || ', Periode: ' || c.period || ')',
            600
          )
        else left(trim(c.body), 600)
      end as excerpt,
      c.updated_at as published_at,
      case
        when c.kind = 'program' then 'Indikator program pemerintah terpublikasi (periode ' || coalesce(c.period, '-') || ').'
        else 'Artikel informasi publik terpublikasi di database AspirasiLens.'
      end as scope_note,
      ts_rank_cd(
        to_tsvector('simple', coalesce(c.title, '') || ' ' || coalesce(c.body, '') || ' ' || coalesce(c.period, '')),
        v_tsq
      )::real as rank
    from al_core.content c
    where to_tsvector('simple', coalesce(c.title, '') || ' ' || coalesce(c.body, '') || ' ' || coalesce(c.period, '')) @@ v_tsq
  ),
  aspiration_hits as (
    select
      'aspirasi_publik'::text as source_kind,
      a.id as source_ref_id,
      a.title,
      'Aspirasi Publik Wilayah ' || a.region as publisher,
      left(
        trim(a.body) || coalesce(
          (
            select ' — Tanggapan instansi (' || e.kind || '): ' || e.note
            from al_core.events e
            where e.aspiration_id = a.id and e.public_event = true
            order by e.id desc
            limit 1
          ),
          ''
        ),
        600
      ) as excerpt,
      a.created_at as published_at,
      'Aspirasi warga yang telah lolos moderasi publik (tahap layanan: ' || a.stage || ', kategori: ' || a.category || ').' as scope_note,
      ts_rank_cd(
        to_tsvector('simple', coalesce(a.title, '') || ' ' || coalesce(a.body, '') || ' ' || coalesce(a.region, '') || ' ' || coalesce(a.category, '')),
        v_tsq
      )::real as rank
    from al_core.aspirations a
    where a.publication = 'disetujui'
      and to_tsvector('simple', coalesce(a.title, '') || ' ' || coalesce(a.body, '') || ' ' || coalesce(a.region, '') || ' ' || coalesce(a.category, '')) @@ v_tsq
  )
  select *
  from (
    select * from content_hits
    union all
    select * from aspiration_hits
  ) combined
  order by combined.rank desc, combined.published_at desc
  limit v_lim;
end $$;

-- 2. Simpan hasil pemeriksaan FactCheck beserta daftar bukti secara atomik
create function public.al_factcheck_save(
  p_id uuid,
  p_input_mode text,
  p_input_text text,
  p_source_url text,
  p_claim_type text,
  p_verdict text,
  p_verdict_reason text,
  p_limitations text,
  p_nlp_signals jsonb,
  p_evidences jsonb,
  p_needs_review boolean default false
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_item jsonb;
  v_review text := case when coalesce(p_needs_review, false) then 'menunggu_tinjauan' else 'otomatis' end;
begin
  insert into al_core.factcheck_runs (
    id, requester_id, input_mode, input_text, source_url,
    claim_type, verdict, verdict_reason, limitations, nlp_signals, review_status
  )
  values (
    p_id,
    auth.uid(),
    p_input_mode,
    trim(p_input_text),
    nullif(trim(coalesce(p_source_url, '')), ''),
    p_claim_type,
    p_verdict,
    trim(p_verdict_reason),
    trim(p_limitations),
    coalesce(p_nlp_signals, '{}'::jsonb),
    v_review
  )
  on conflict (id) do nothing;

  if found and p_evidences is not null and jsonb_typeof(p_evidences) = 'array' then
    for v_item in select * from jsonb_array_elements(p_evidences) loop
      insert into al_core.factcheck_evidences (
        run_id, source_kind, source_ref_id, title, publisher, url,
        published_at, excerpt, relation, relevance_score, scope_note
      )
      values (
        p_id,
        coalesce(v_item->>'source_kind', 'web_eksternal'),
        case
          when (v_item->>'source_ref_id') ~ '^[0-9a-fA-F-]{36}$' then (v_item->>'source_ref_id')::uuid
          else null
        end,
        left(trim(coalesce(v_item->>'title', 'Sumber rujukan')), 300),
        left(trim(coalesce(v_item->>'publisher', 'Sumber eksternal')), 200),
        nullif(trim(coalesce(v_item->>'url', '')), ''),
        case
          when nullif(trim(coalesce(v_item->>'published_at', '')), '') is not null
            then (v_item->>'published_at')::timestamptz
          else null
        end,
        left(trim(coalesce(v_item->>'excerpt', 'Kutipan tidak tersedia.')), 2000),
        coalesce(v_item->>'relation', 'Tidak memadai'),
        least(greatest(coalesce((v_item->>'relevance_score')::real, 0), 0), 1),
        left(coalesce(v_item->>'scope_note', ''), 500)
      );
    end loop;
  end if;

  return p_id;
end $$;

-- 3. Daftar riwayat pemeriksaan (tanpa mengekspos UUID pemilik/reviewer)
create function public.al_factcheck_list(p_page integer default 0, p_only_review_queue boolean default false)
returns table (
  id uuid,
  input_mode text,
  input_text text,
  source_url text,
  claim_type text,
  verdict text,
  review_status text,
  evidence_count bigint,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    r.id,
    r.input_mode,
    r.input_text,
    r.source_url,
    r.claim_type,
    r.verdict,
    r.review_status,
    (select count(*) from al_core.factcheck_evidences e where e.run_id = r.id) as evidence_count,
    r.created_at
  from al_core.factcheck_runs r
  where
    case
      when coalesce(p_only_review_queue, false) then
        al_core.role_name() in ('Moderator', 'Administrator')
        and r.review_status = 'menunggu_tinjauan'
      else true
    end
  order by r.created_at desc, r.id
  limit 25 offset greatest(coalesce(p_page, 0), 0)::bigint * 25
$$;

-- 4. Detail satu pemeriksaan beserta seluruh bukti dan catatan tinjauan
create function public.al_factcheck_detail(p_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', r.id,
    'input_mode', r.input_mode,
    'input_text', r.input_text,
    'source_url', r.source_url,
    'claim_type', r.claim_type,
    'verdict', r.verdict,
    'verdict_reason', r.verdict_reason,
    'limitations', r.limitations,
    'nlp_signals', r.nlp_signals,
    'review_status', r.review_status,
    'review_note', r.review_note,
    'reviewed_at', r.reviewed_at,
    'created_at', r.created_at,
    'evidences', coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'id', e.id,
            'source_kind', e.source_kind,
            'source_ref_id', e.source_ref_id,
            'title', e.title,
            'publisher', e.publisher,
            'url', e.url,
            'published_at', e.published_at,
            'retrieved_at', e.retrieved_at,
            'excerpt', e.excerpt,
            'relation', e.relation,
            'relevance_score', e.relevance_score,
            'scope_note', e.scope_note
          )
          order by e.relevance_score desc, e.id asc
        )
        from al_core.factcheck_evidences e
        where e.run_id = r.id
      ),
      '[]'::jsonb
    )
  )
  from al_core.factcheck_runs r
  where r.id = p_id
$$;

-- 5. Tinjauan & koreksi hasil FactCheck khusus Moderator / Administrator
create function public.al_factcheck_review(
  p_id uuid,
  p_status text,
  p_note text,
  p_verdict text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if al_core.role_name() not in ('Moderator', 'Administrator') then
    raise exception 'Peran Moderator atau Administrator diperlukan';
  end if;

  if p_status not in ('terverifikasi', 'dikoreksi') then
    raise exception 'Status tinjauan harus terverifikasi atau dikoreksi';
  end if;

  if length(trim(coalesce(p_note, ''))) not between 8 and 1500 then
    raise exception 'Catatan tinjauan harus 8–1500 karakter';
  end if;

  update al_core.factcheck_runs
  set
    review_status = p_status,
    review_note = trim(p_note),
    reviewer_id = auth.uid(),
    reviewed_at = now(),
    verdict = case
      when p_status = 'dikoreksi' and p_verdict is not null then p_verdict
      else verdict
    end
  where id = p_id;

  if not found then
    raise exception 'Pemeriksaan tidak ditemukan';
  end if;
end $$;

-- Atur hak EXECUTE secara ketat (default-deny terlebih dahulu)
do $$
declare f regprocedure;
begin
  foreach f in array array[
    'public.al_factcheck_search_corpus(text,integer)'::regprocedure,
    'public.al_factcheck_save(uuid,text,text,text,text,text,text,text,jsonb,jsonb,boolean)'::regprocedure,
    'public.al_factcheck_list(integer,boolean)'::regprocedure,
    'public.al_factcheck_detail(uuid)'::regprocedure,
    'public.al_factcheck_review(uuid,text,text,text)'::regprocedure
  ] loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;

-- Pengunjung publik (anon) boleh mencari korpus publik, menyimpan pemeriksaan, dan membaca riwayat/detail publik;
-- tetapi TIDAK boleh memanggil al_factcheck_review.
grant execute on function
  public.al_factcheck_search_corpus(text, integer),
  public.al_factcheck_save(uuid, text, text, text, text, text, text, text, jsonb, jsonb, boolean),
  public.al_factcheck_list(integer, boolean),
  public.al_factcheck_detail(uuid)
to anon;

notify pgrst, 'reload schema';
commit;
