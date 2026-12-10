-- AspirasiLens v1. Jalankan sebagai pemilik proyek, satu kali. Konflik nama membatalkan transaksi.
begin;
create schema al_core;
revoke all on schema al_core from public, anon, authenticated;
create table al_core.members (
  uid uuid primary key references auth.users(id) on delete cascade,
  role_name text not null check (role_name in ('Moderator','Instansi','Administrator')),
  region text,
  check ((role_name = 'Instansi' and region is not null and length(trim(region)) > 0)
    or (role_name <> 'Instansi' and region is null))
);
create table al_core.profiles (
  uid uuid primary key references auth.users(id) on delete cascade,
  alias text not null check (length(trim(alias)) between 1 and 60)
);
create table al_core.aspirations (
  id uuid primary key,
  owner_id uuid references auth.users(id) on delete set null,
  title text not null check(length(trim(title)) between 8 and 160),
  body text not null check(length(trim(body)) between 24 and 4000),
  region text not null check(length(trim(region)) between 1 and 100),
  category text not null check(length(trim(category)) between 1 and 80),
  publication text not null default 'menunggu' check(publication in ('menunggu','disetujui','revisi','ditolak','eskalasi')),
  stage text not null default 'Diterima' check(stage in ('Diterima','Diteruskan','Ditanggapi','Ditindaklanjuti','Diselesaikan')),
  created_at timestamptz not null default now()
);
create index on al_core.aspirations(owner_id,created_at desc);
create index on al_core.aspirations(publication,region,created_at desc);
create table al_core.events (
  id bigint generated always as identity primary key,
  aspiration_id uuid not null references al_core.aspirations(id),
  actor uuid references auth.users(id) on delete set null,
  kind text not null, note text not null, public_event boolean not null default false,
  created_at timestamptz not null default now()
);
create index on al_core.events(aspiration_id,id);
create table al_core.content (
  id uuid primary key, kind text not null check(kind in ('program','artikel')),
  title text not null check(length(trim(title)) between 3 and 160),
  body text not null check(length(trim(body)) between 10 and 8000),
  target numeric, realized numeric, unit text, period text,
  check (kind='artikel' or (target is not null and target>0 and realized is not null and realized>=0
    and unit is not null and length(trim(unit)) between 1 and 60
    and period is not null and length(trim(period)) between 1 and 80)),
  updated_at timestamptz not null default now()
);

-- RPC adalah satu-satunya antarmuka klien. Tabel berada di skema privat, RLS default-deny.
alter table al_core.members enable row level security;
alter table al_core.profiles enable row level security;
alter table al_core.aspirations enable row level security;
alter table al_core.events enable row level security;
alter table al_core.content enable row level security;
revoke all on all tables in schema al_core from public, anon, authenticated;

create function al_core.role_name() returns text language sql stable set search_path='' as $$
 select case when auth.uid() is null then 'Pengunjung' else
 coalesce((select role_name from al_core.members where uid=auth.uid()),'Masyarakat') end
$$;

create function public.al_account() returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('role',al_core.role_name(),'alias',(select alias from al_core.profiles where uid=auth.uid()),
 'region',(select region from al_core.members where uid=auth.uid()))
$$;
create function public.al_profile(p_alias text) returns void language sql security definer set search_path='' as $$
 insert into al_core.profiles values(auth.uid(),trim(p_alias))
 on conflict(uid) do update set alias=excluded.alias
$$;

create function public.al_submit(p_id uuid,p_title text,p_body text,p_region text,p_category text)
returns uuid language plpgsql security definer set search_path='' as $$
begin
 if al_core.role_name()<>'Masyarakat' then raise exception 'Peran warga diperlukan'; end if;
 insert into al_core.aspirations(id,owner_id,title,body,region,category)
 values(p_id,auth.uid(),trim(p_title),trim(p_body),trim(p_region),trim(p_category)) on conflict(id) do nothing;
 if found then
   insert into al_core.events(aspiration_id,actor,kind,note) values(p_id,auth.uid(),'Diterima','Menunggu peninjauan publikasi.');
 elsif not exists(select from al_core.aspirations where id=p_id and owner_id=auth.uid() and
   (title,body,region,category)=(trim(p_title),trim(p_body),trim(p_region),trim(p_category))) then
   raise exception 'Nomor permintaan sudah digunakan';
 end if;
 return p_id;
end $$;

create function public.al_action(p_id uuid,p_action text,p_note text) returns void
language plpgsql security definer set search_path='' as $$
declare a al_core.aspirations; service boolean := false;
begin
 if length(trim(coalesce(p_note,''))) not between 8 and 1500 then raise exception 'Alasan harus 8–1500 karakter'; end if;
 select * into a from al_core.aspirations where id=p_id for update;
 if al_core.role_name() in ('Moderator','Administrator') and
   a.publication in ('menunggu','eskalasi') and p_action in ('disetujui','ditolak','revisi','eskalasi')
   and a.publication<>p_action then
   update al_core.aspirations set publication=p_action,stage=case when p_action='disetujui' then 'Diteruskan' else stage end where id=p_id;
 elsif al_core.role_name()='Instansi' and a.publication='disetujui'
   and a.region=(select region from al_core.members where uid=auth.uid())
   and p_action=(case a.stage when 'Diteruskan' then 'Ditanggapi' when 'Ditanggapi' then 'Ditindaklanjuti' when 'Ditindaklanjuti' then 'Diselesaikan' end)
 then
   service:=true;
   update al_core.aspirations set stage=p_action where id=p_id;
 else raise exception 'Tindakan tidak tersedia'; end if;
 insert into al_core.events(aspiration_id,actor,kind,note,public_event) values(p_id,auth.uid(),p_action,trim(p_note),service);
end $$;

create function public.al_list(p_scope text,p_page integer default 0)
returns table(id uuid,title text,body text,region text,category text,publication text,stage text,created_at timestamptz,history jsonb)
language sql stable security definer set search_path='' as $$
 select a.id,a.title,a.body,a.region,a.category,a.publication,a.stage,a.created_at,
 coalesce((select jsonb_agg(jsonb_build_object('kind',e.kind,'note',e.note,'date',e.created_at) order by e.id)
   from al_core.events e where e.aspiration_id=a.id and
   (e.public_event or a.owner_id=auth.uid() or (p_scope='moderasi' and al_core.role_name() in ('Moderator','Administrator')))),'[]'::jsonb)
 from al_core.aspirations a where case p_scope
 when 'publik' then a.publication='disetujui'
 when 'saya' then a.owner_id=auth.uid()
 when 'moderasi' then al_core.role_name() in ('Moderator','Administrator') and a.publication in ('menunggu','eskalasi')
 when 'instansi' then al_core.role_name()='Instansi' and a.publication='disetujui'
 and a.region=(select m.region from al_core.members m where m.uid=auth.uid())
 else false end order by a.created_at desc,a.id limit 25 offset greatest(p_page,0)::bigint*25
$$;
create function public.al_dashboard() returns table(stage text,total bigint) language sql stable security definer set search_path='' as $$
 select a.stage,count(*) from al_core.aspirations a where a.publication='disetujui' group by a.stage order by a.stage
$$;
create function public.al_notifications(p_page integer default 0) returns table(title text,kind text,note text,created_at timestamptz)
language sql stable security definer set search_path='' as $$
 select a.title,e.kind,e.note,e.created_at from al_core.events e join al_core.aspirations a on a.id=e.aspiration_id
 where a.owner_id=auth.uid() order by e.id desc limit 25 offset greatest(p_page,0)::bigint*25
$$;
create function public.al_content(p_kind text,p_page integer default 0) returns table(id uuid,title text,body text,updated_at timestamptz,target numeric,realized numeric,unit text,period text)
language sql stable security definer set search_path='' as $$
 select c.id,c.title,c.body,c.updated_at,c.target,c.realized,c.unit,c.period from al_core.content c where kind=p_kind order by c.updated_at desc,c.id
 limit 25 offset greatest(p_page,0)::bigint*25
$$;
create function public.al_publish(p_id uuid,p_kind text,p_title text,p_body text,p_target numeric default null,p_realized numeric default null,p_unit text default null,p_period text default null) returns void
language plpgsql security definer set search_path='' as $$
begin
 if al_core.role_name()<>'Administrator' then raise exception 'Administrator diperlukan'; end if;
 insert into al_core.content(id,kind,title,body,target,realized,unit,period)
 values(p_id,p_kind,trim(p_title),trim(p_body),p_target,p_realized,trim(p_unit),trim(p_period))
 on conflict(id) do update set title=excluded.title,body=excluded.body,target=excluded.target,realized=excluded.realized,
 unit=excluded.unit,period=excluded.period,updated_at=now() where al_core.content.kind=excluded.kind;
 if not found then raise exception 'Jenis konten berbeda'; end if;
end $$;

-- Cabut hak EXECUTE bawaan untuk seluruh RPC paket sebelum transaksi terlihat.
do $$
declare f regprocedure;
begin
 foreach f in array array[
 'public.al_account()'::regprocedure,'public.al_profile(text)'::regprocedure,
 'public.al_submit(uuid,text,text,text,text)'::regprocedure,'public.al_action(uuid,text,text)'::regprocedure,
 'public.al_list(text,integer)'::regprocedure,'public.al_dashboard()'::regprocedure,
 'public.al_notifications(integer)'::regprocedure,'public.al_content(text,integer)'::regprocedure,
 'public.al_publish(uuid,text,text,text,numeric,numeric,text,text)'::regprocedure] loop
 execute format('revoke all on function %s from public, anon, authenticated',f);
 execute format('grant execute on function %s to authenticated',f);
 end loop;
end $$;
grant execute on function public.al_account(),public.al_list(text,integer),public.al_dashboard(),public.al_content(text,integer) to anon;
notify pgrst,'reload schema';
commit;

