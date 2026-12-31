-- کارۆش سیستەم: هەموو شتێک لە سکیمای ks دایە، جیا لە هەر بەرنامەیەکی تر.
-- خشتەکان لە دەرەوە ناگیرێن. تەنیا لە ڕێگەی ئەم فەنکشنانەوە: public.ks_*
create extension if not exists pgcrypto with schema extensions;
create schema if not exists ks;
revoke all on schema ks from public, anon, authenticated;

create table ks.studios (id uuid primary key default gen_random_uuid(), name text not null, bytes bigint not null default 0, created_at timestamptz not null default now());
create table ks.accounts (id uuid primary key default gen_random_uuid(), username text not null unique check (username = lower(username) and username ~ '^[a-z0-9._-]{3,32}$'), pass text not null, name text not null, studio_id uuid not null references ks.studios on delete cascade, role text not null default 'staff' check (role in ('owner','staff')), access text not null default 'full' check (access in ('full','normal','lim')), privs text[] not null default '{}', resource_id text, super boolean not null default false, disabled boolean not null default false, fails int not null default 0, locked_until timestamptz, created_at timestamptz not null default now());
create index on ks.accounts (studio_id);
create table ks.sessions (hash bytea primary key, account_id uuid not null references ks.accounts on delete cascade, device text, created_at timestamptz not null default now(), seen_at timestamptz not null default now(), expires_at timestamptz not null default now() + interval '60 days');
create index on ks.sessions (account_id);
create table ks.invites (hash bytea primary key, studio_id uuid references ks.studios on delete cascade, reset_account uuid references ks.accounts on delete cascade, name text, access text not null default 'full', privs text[] not null default '{}', resource_id text, super boolean not null default false, expires_at timestamptz not null default now() + interval '7 days', created_by uuid references ks.accounts on delete set null);
create sequence ks.seq;
create table ks.records (studio_id uuid not null references ks.studios on delete cascade, id text not null, t text not null, data jsonb not null, u bigint not null, seq bigint not null default nextval('ks.seq'), by_account uuid, primary key (studio_id, id));
create index records_pull on ks.records (studio_id, seq);
create table ks.portal (token text primary key check (length(token) between 30 and 80), studio_id uuid not null references ks.studios on delete cascade, doc_id text not null, kind text not null, payload jsonb not null, open boolean not null default true, expires date, updated_at timestamptz not null default now());
create index on ks.portal (studio_id);
create table ks.submissions (id bigint generated always as identity primary key, studio_id uuid not null references ks.studios on delete cascade, token text not null, doc_id text not null, kind text not null, payload jsonb not null, slot_day date, slot_from int, slot_to int, taken boolean not null default false, taken_at timestamptz, at timestamptz not null default now());
create index on ks.submissions (studio_id, taken); create index on ks.submissions (token, at);
alter table ks.studios enable row level security; alter table ks.accounts enable row level security; alter table ks.sessions enable row level security; alter table ks.invites enable row level security; alter table ks.records enable row level security; alter table ks.portal enable row level security; alter table ks.submissions enable row level security;
revoke all on all tables in schema ks from public, anon, authenticated;

create function ks.h(x text) returns bytea language sql immutable set search_path = '' as $$ select extensions.digest(coalesce(x,''), 'sha256') $$;

create function ks.auth(p_session text) returns ks.accounts language plpgsql security definer set search_path = '' as $$
declare a ks.accounts;
begin
  select x.* into a from ks.sessions s join ks.accounts x on x.id = s.account_id where s.hash = ks.h(p_session) and s.expires_at > now() and not x.disabled;
  if a.id is null then raise exception 'ks_auth' using errcode = 'P0001'; end if;
  update ks.sessions set seen_at = now(), expires_at = now() + interval '60 days' where hash = ks.h(p_session) and seen_at < now() - interval '1 hour';
  return a;
end $$;

create function ks.me(a ks.accounts) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', a.id, 'username', a.username, 'name', a.name, 'role', a.role, 'access', a.access, 'privs', to_jsonb(a.privs), 'resource', a.resource_id, 'super', a.super, 'studio', a.studio_id, 'studioName', (select name from ks.studios where id = a.studio_id)) $$;

create function ks.new_session(p_account uuid, p_device text) returns text language plpgsql security definer set search_path = '' as $$
declare s text := encode(extensions.gen_random_bytes(32), 'hex');
begin
  delete from ks.sessions where expires_at < now();
  insert into ks.sessions (hash, account_id, device) values (ks.h(s), p_account, left(p_device, 120)); return s;
end $$;

-- ڕێگەپێدان لە سێرڤەریش جێبەجێ دەکرێت، نەک تەنیا لە ڕووکار
create function ks.can(a ks.accounts, p_t text, d jsonb, w boolean) returns boolean language plpgsql immutable set search_path = '' as $$
declare k text := p_t; need text;
begin
  if a.role = 'owner' or a.access = 'full' then return true; end if;
  if a.access = 'normal' then return not (w and p_t = 'resource'); end if;
  if p_t in ('log','task','msg') then k := coalesce(d->>'lt', 'shoot'); end if;
  if p_t = 'doc' and d->>'kind' in ('invoice','proposal') then k := 'sale'; end if;
  if p_t = 'inbox' and d->>'kind' in ('invoice','proposal') then k := 'sale'; end if;
  need := case when k in ('sale','quote','payment','purchase','voucher','mileage','taxReport') then 'money' when k = 'contact' then 'contacts'
    when k in ('shoot','appointment','calitem','task','log','msg','doc','inbox') then 'shoots' when k in ('query','layout','report') then null
    when k in ('shootType','priceList') then 'prices' else 'prefs' end;
  if w and not 'edit' = any(a.privs) then return false; end if;
  if w and p_t = 'resource' then return false; end if;
  if need is null then return true; end if;
  if need in ('prefs','prices') and not w then return p_t <> 'priceList' or 'money' = any(a.privs) or 'prefs' = any(a.privs) or 'prices' = any(a.privs); end if;
  return need = any(a.privs) or need = 'prices' and 'prefs' = any(a.privs);
end $$;

create function public.ks_login(p_username text, p_password text, p_device text default '') returns jsonb language plpgsql security definer set search_path = '' as $$
declare a ks.accounts;
begin
  select * into a from ks.accounts where username = lower(trim(p_username)) for update;
  if a.id is null then perform extensions.crypt(left(p_password, 72), extensions.gen_salt('bf', 10)); return jsonb_build_object('error', 'bad'); end if;
  if a.locked_until > now() then return jsonb_build_object('error', 'locked'); end if;
  if a.pass <> extensions.crypt(left(p_password, 72), a.pass) then
    update ks.accounts set fails = fails + 1, locked_until = case when fails + 1 >= 8 then now() + interval '15 minutes' end where id = a.id;
    if a.fails + 1 >= 8 then update ks.accounts set fails = 0 where id = a.id; end if;
    return jsonb_build_object('error', 'bad'); end if;
  if a.disabled then return jsonb_build_object('error', 'disabled'); end if;
  update ks.accounts set fails = 0, locked_until = null where id = a.id;
  return jsonb_build_object('session', ks.new_session(a.id, p_device), 'me', ks.me(a));
end $$;

-- کۆدی بانگهێشت: ئەکاونتی نوێ، ستۆدیۆی نوێ، یان گۆڕینی وشەی نهێنیی لەبیرکراو
create function public.ks_join(p_code text, p_username text, p_password text, p_name text, p_studio text default '', p_device text default '') returns jsonb language plpgsql security definer set search_path = '' as $$
declare i ks.invites; a ks.accounts; s uuid; un text := lower(trim(p_username)); hsh text;
begin
  select * into i from ks.invites where hash = ks.h(upper(trim(p_code))) and expires_at > now() for update;
  if i.hash is null then return jsonb_build_object('error', 'code'); end if;
  if length(coalesce(p_password, '')) < 8 then return jsonb_build_object('error', 'weak'); end if;
  hsh := extensions.crypt(left(p_password, 72), extensions.gen_salt('bf', 10));
  if i.reset_account is not null then
    update ks.accounts set pass = hsh, fails = 0, locked_until = null where id = i.reset_account returning * into a;
    delete from ks.sessions where account_id = a.id;
  else
    if un !~ '^[a-z0-9._-]{3,32}$' then return jsonb_build_object('error', 'username'); end if;
    if exists (select 1 from ks.accounts where username = un) then return jsonb_build_object('error', 'taken'); end if;
    s := i.studio_id;
    if s is null then insert into ks.studios (name) values (left(coalesce(nullif(trim(p_studio), ''), i.name, nullif(trim(p_name), ''), un), 80)) returning id into s; end if;
    insert into ks.accounts (username, pass, name, studio_id, role, access, privs, resource_id, super)
    values (un, hsh, left(coalesce(nullif(trim(p_name), ''), i.name, un), 80), s, case when i.studio_id is null then 'owner' else 'staff' end, case when i.studio_id is null then 'full' else i.access end, i.privs, i.resource_id, i.super) returning * into a;
  end if;
  delete from ks.invites where hash = i.hash;
  return jsonb_build_object('session', ks.new_session(a.id, p_device), 'me', ks.me(a));
end $$;

create function public.ks_logout(p_session text) returns void language sql security definer set search_path = '' as $$ delete from ks.sessions where hash = ks.h(p_session) $$;

create function public.ks_password(p_session text, p_old text, p_new text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a ks.accounts := ks.auth(p_session);
begin
  if a.locked_until > now() then return jsonb_build_object('error', 'locked'); end if;
  if a.pass <> extensions.crypt(left(p_old, 72), a.pass) then update ks.accounts set fails = fails + 1, locked_until = case when fails + 1 >= 8 then now() + interval '15 minutes' end where id = a.id; return jsonb_build_object('error', 'bad'); end if;
  if length(coalesce(p_new, '')) < 8 then return jsonb_build_object('error', 'weak'); end if;
  update ks.accounts set pass = extensions.crypt(left(p_new, 72), extensions.gen_salt('bf', 10)), fails = 0 where id = a.id;
  delete from ks.sessions where account_id = a.id and hash <> ks.h(p_session);
  return jsonb_build_object('ok', true);
end $$;

-- بەڕێوەبردنی ئەکاونت: خاوەن ستۆدیۆ بۆ ستافی خۆی، و بەڕێوەبەری گشتی بۆ ستۆدیۆی نوێ
create function public.ks_team(p_session text, p_action text, p jsonb default '{}') returns jsonb language plpgsql security definer set search_path = '' as $$
declare a ks.accounts := ks.auth(p_session); x ks.accounts; code text; pr text[];
begin
  if a.role <> 'owner' and a.access <> 'full' then raise exception 'ks_denied'; end if;
  pr := coalesce(array(select jsonb_array_elements_text(coalesce(p->'privs', '[]'))), '{}');
  if p ? 'access' and p->>'access' not in ('full','normal','lim') then raise exception 'ks_bad'; end if;
  if p_action = 'list' then
    return jsonb_build_object('members', (select coalesce(jsonb_agg(ks.me(m) || jsonb_build_object('disabled', m.disabled, 'seen', (select max(seen_at) from ks.sessions where account_id = m.id)) order by m.created_at), '[]') from ks.accounts m where m.studio_id = a.studio_id),
      'studios', case when a.super then (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name, 'mb', round(s.bytes / 1048576.0, 1), 'owner', o.username, 'ownerId', o.id, 'disabled', o.disabled) order by s.created_at), '[]') from ks.studios s left join lateral (select * from ks.accounts z where z.studio_id = s.id and z.role = 'owner' order by z.created_at limit 1) o on true) end,
      'mb', (select round(sum(bytes) / 1048576.0, 1) from ks.studios));
  end if;
  if p_action in ('invite', 'studio', 'reset') then
    code := upper(encode(extensions.gen_random_bytes(8), 'hex'));
    delete from ks.invites where expires_at < now();
    if (select count(*) from ks.invites where created_by = a.id) >= 50 then raise exception 'ks_limit'; end if;
    if p_action = 'studio' then
      if not a.super then raise exception 'ks_denied'; end if;
      insert into ks.invites (hash, name, created_by) values (ks.h(code), left(p->>'name', 80), a.id);
    elsif p_action = 'invite' then
      insert into ks.invites (hash, studio_id, name, access, privs, resource_id, created_by) values (ks.h(code), a.studio_id, left(p->>'name', 80), coalesce(p->>'access', 'full'), pr, p->>'resource', a.id);
    else
      select * into x from ks.accounts where id = (p->>'id')::uuid;
      if x.id is null or not (x.studio_id = a.studio_id or a.super) or (x.role = 'owner' and x.id <> a.id and not a.super) then raise exception 'ks_denied'; end if;
      insert into ks.invites (hash, reset_account, created_by, expires_at) values (ks.h(code), x.id, a.id, now() + interval '1 day');
    end if;
    return jsonb_build_object('code', code);
  end if;
  if p_action = 'set' then
    select * into x from ks.accounts where id = (p->>'id')::uuid for update;
    if x.id is null or x.id = a.id or not ((x.studio_id = a.studio_id and x.role <> 'owner') or a.super) then raise exception 'ks_denied'; end if;
    update ks.accounts set access = case when x.role = 'owner' then 'full' else coalesce(p->>'access', access) end, privs = case when p ? 'privs' then pr else privs end, resource_id = case when p ? 'resource' then p->>'resource' else resource_id end, disabled = coalesce((p->>'disabled')::boolean, disabled) where id = x.id;
    if coalesce((p->>'disabled')::boolean, false) then delete from ks.sessions where account_id = x.id; end if;
    return jsonb_build_object('ok', true);
  end if;
  raise exception 'ks_bad';
end $$;

create function public.ks_push(p_session text, p_records jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a ks.accounts := ks.auth(p_session); r jsonb; o ks.records; ok text[] := '{}'; back jsonb := '[]'; sz bigint; delta bigint := 0;
begin
  if jsonb_typeof(p_records) <> 'array' or jsonb_array_length(p_records) > 500 then raise exception 'ks_bad'; end if;
  perform pg_advisory_xact_lock(hashtextextended(a.studio_id::text, 7));
  if (select sum(bytes) from ks.studios) > 330 * 1048576::bigint then raise exception 'ks_full'; end if;
  for r in select * from jsonb_array_elements(p_records) loop
    sz := length(r::text);
    if coalesce(r->>'id', '') !~ '^[a-zA-Z0-9_-]{1,64}$' or coalesce(r->>'t', '') !~ '^[a-zA-Z]{1,24}$' or jsonb_typeof(r->'u') is distinct from 'number' or sz > 4000000 then continue; end if;
    select * into o from ks.records where studio_id = a.studio_id and id = r->>'id';
    if not ks.can(a, r->>'t', r, true) or (o.id is not null and not ks.can(a, o.t, o.data, true)) then
      if o.id is not null and ks.can(a, o.t, o.data, false) then back := back || o.data; else back := back || jsonb_build_object('id', r->>'id', 't', r->>'t', 'u', 0, 'del', 1); end if; continue; end if;
    ok := ok || (r->>'id');
    if o.id is not null and o.u >= (r->>'u')::bigint then if o.u > (r->>'u')::bigint then back := back || o.data; end if; continue; end if;
    insert into ks.records (studio_id, id, t, data, u, by_account) values (a.studio_id, r->>'id', r->>'t', r, least((r->>'u')::bigint, (extract(epoch from now()) * 1000)::bigint + 300000), a.id)
      on conflict (studio_id, id) do update set t = excluded.t, data = excluded.data, u = excluded.u, by_account = excluded.by_account, seq = nextval('ks.seq');
    delta := delta + sz - coalesce(length(o.data::text), 0);
  end loop;
  update ks.studios set bytes = greatest(0, bytes + delta) where id = a.studio_id;
  return jsonb_build_object('ok', to_jsonb(ok), 'back', back);
end $$;

create function public.ks_pull(p_session text, p_since bigint default 0) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a ks.accounts := ks.auth(p_session); res jsonb; mx bigint; n int;
begin
  with q as (select seq, t, data, sum(length(data::text)) over (order by seq) sz, row_number() over (order by seq) rn from ks.records where studio_id = a.studio_id and seq > p_since order by seq limit 400),
  w as (select * from q where rn = 1 or sz < 3000000)
  select coalesce(jsonb_agg(data order by seq) filter (where ks.can(a, t, data, false)), '[]'), max(seq), count(*) into res, mx, n from w;
  return jsonb_build_object('records', res, 'seq', coalesce(mx, p_since), 'more', exists (select 1 from ks.records where studio_id = a.studio_id and seq > coalesce(mx, p_since)), 'me', ks.me(a),
    'subs', case when a.access = 'full' or a.role = 'owner' or a.access = 'normal' or 'shoots' = any(a.privs) and 'edit' = any(a.privs) then (select count(*) from ks.submissions where studio_id = a.studio_id and not taken) else 0 end);
end $$;

-- پەڕەکانی کڕیار
create function public.ks_publish(p_session text, p_token text, p_doc text, p_kind text, p_payload jsonb, p_open boolean default true, p_expires date default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a ks.accounts := ks.auth(p_session);
begin
  if not ks.can(a, 'doc', jsonb_build_object('kind', p_kind), true) then raise exception 'ks_denied'; end if;
  if length(p_payload::text) > 4000000 or p_kind not in ('contract','form','proposal','invoice','booking') then raise exception 'ks_bad'; end if;
  if (select count(*) from ks.portal where studio_id = a.studio_id) > 5000 then raise exception 'ks_limit'; end if;
  insert into ks.portal (token, studio_id, doc_id, kind, payload, open, expires) values (p_token, a.studio_id, p_doc, p_kind, p_payload, p_open, p_expires)
    on conflict (token) do update set payload = excluded.payload, open = excluded.open, expires = excluded.expires, updated_at = now() where ks.portal.studio_id = a.studio_id;
  if not found then raise exception 'ks_denied'; end if;
  return jsonb_build_object('ok', true);
end $$;

create function public.ks_portal_get(p_token text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare p ks.portal;
begin
  select * into p from ks.portal where token = p_token;
  if p.token is null then return jsonb_build_object('error', 'none'); end if;
  if not p.open then return jsonb_build_object('error', 'closed'); end if;
  if p.expires < (now() at time zone 'Asia/Baghdad')::date then return jsonb_build_object('error', 'expired'); end if;
  return jsonb_build_object('kind', p.kind, 'payload', p.payload, 'held', case when p.kind = 'booking' or p.payload ? 'cal' then (select coalesce(jsonb_agg(jsonb_build_object('d', slot_day, 's', slot_from, 'e', slot_to)), '[]') from ks.submissions where studio_id = p.studio_id and (not taken or taken_at > now() - interval '10 minutes') and slot_day is not null) end);
end $$;

create function public.ks_portal_submit(p_token text, p_payload jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare p ks.portal; many boolean; d date; f int; e int;
begin
  select * into p from ks.portal where token = p_token for update;
  if p.token is null or not p.open or p.expires < (now() at time zone 'Asia/Baghdad')::date then return jsonb_build_object('error', 'closed'); end if;
  if jsonb_typeof(p_payload) <> 'object' or length(p_payload::text) > 1500000 then return jsonb_build_object('error', 'bad'); end if;
  many := p.kind in ('booking', 'invoice') or coalesce((p.payload->>'pub')::boolean, false);
  if (select count(*) from ks.submissions where token = p_token and at > now() - interval '1 hour') >= (case when many then 40 else 3 end) then return jsonb_build_object('error', 'busy'); end if;
  if (select count(*) from ks.submissions where studio_id = p.studio_id and not taken) >= 500 then return jsonb_build_object('error', 'busy'); end if;
  if p_payload ? 'slot' then
    d := (p_payload->'slot'->>'d')::date; f := (p_payload->'slot'->>'s')::int; e := (p_payload->'slot'->>'e')::int;
    if d is null or f is null or e is null or f < 0 or e <= f or e > 2880 then return jsonb_build_object('error', 'bad'); end if;
    perform pg_advisory_xact_lock(hashtextextended(p.studio_id::text, 8));
    if exists (select 1 from ks.submissions where studio_id = p.studio_id and (not taken or taken_at > now() - interval '10 minutes') and slot_day = d and slot_from < e and f < slot_to) or exists (select 1 from jsonb_array_elements(coalesce(p.payload->'busy', '[]')) b where (b->>'d')::date = d and (b->>'s')::int < e and f < (b->>'e')::int) then return jsonb_build_object('error', 'slot'); end if;
  end if;
  insert into ks.submissions (studio_id, token, doc_id, kind, payload, slot_day, slot_from, slot_to) values (p.studio_id, p_token, p.doc_id, p.kind, p_payload, d, f, e);
  if not many then update ks.portal set open = false where token = p_token; end if;
  return jsonb_build_object('ok', true);
exception when invalid_text_representation or datetime_field_overflow or invalid_datetime_format or numeric_value_out_of_range then return jsonb_build_object('error', 'bad');
end $$;

create function public.ks_subs(p_session text, p_taken bigint[] default '{}') returns jsonb language plpgsql security definer set search_path = '' as $$
declare a ks.accounts := ks.auth(p_session);
begin
  if not ks.can(a, 'inbox', '{}', true) then return '[]'; end if;
  update ks.submissions set taken = true, taken_at = now() where studio_id = a.studio_id and id = any(p_taken) and ks.can(a, 'inbox', jsonb_build_object('kind', kind), true);
  delete from ks.submissions where studio_id = a.studio_id and taken and at < now() - interval '30 days';
  return (select coalesce(jsonb_agg(jsonb_build_object('id', q.id, 'doc', q.doc_id, 'kind', q.kind, 'payload', q.payload, 'at', q.at) order by q.id), '[]') from (select * from ks.submissions s where studio_id = a.studio_id and not taken and ks.can(a, 'inbox', jsonb_build_object('kind', s.kind), true) order by s.id limit 20) q);
end $$;

revoke all on all functions in schema ks from public, anon, authenticated;
do $$ declare f regprocedure; begin
  for f in select p.oid::regprocedure from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'ks\_%' loop
    execute format('revoke all on function %s from public, authenticated', f); execute format('grant execute on function %s to anon', f);
  end loop; end $$;
