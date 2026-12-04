-- Uitjeskaart: één gedeelde kaart met leuke plekken (speeltuinen, speelparken, restaurants, zwembaden, stranden …), elk soort met een eigen pictogram.
-- Iedereen met het vinkje Uitjeskaart kan plekken op de kaart zetten, foto's toevoegen, een duimpje geven
-- en een reactie (kort reviewtje) schrijven. Je eigen foto's en reacties kun je zelf weghalen; een ouder mag alles weghalen.
-- Foto's staan in de privé bucket 'uitjeskaart' (<plek-id>/<foto-id>.jpg en <foto-id>_klein.jpg),
-- de gegevens in schema uitjeskaart (niet in de API). De app praat via functies in public (uitjeskaart_*).
-- Mag vaker gedraaid worden. Neemt eenmalig de oude Uitjes uit de gezinsapp over (tabel public.outings, die blijft staan).

-- 1. Uitjeskaart als onderdeel bij "Wie mag waarbij?" (bestaande onderdelen blijven staan)
do $$
declare v_apps text[];
begin
  select coalesce(array_agg(distinct a), '{}') into v_apps
  from pg_constraint c, regexp_matches(pg_get_constraintdef(c.oid), '''([^'']+)''', 'g') m,
       unnest(case when m[1] like '{%' then m[1]::text[] else array[m[1]] end) a
  where c.conrelid = 'toegang.app_rechten'::regclass and c.conname = 'app_rechten_app_check';
  v_apps := array(select distinct a from unnest(v_apps || array['gezin', 'games', 'leren', 'filmpjes', 'fotoalbum', 'uitjeskaart']) a
                  union select distinct app from toegang.app_rechten);
  alter table toegang.app_rechten drop constraint if exists app_rechten_app_check;
  execute format('alter table toegang.app_rechten add constraint app_rechten_app_check check (app = any (%L::text[]))', v_apps);
end $$;

-- 2. Tabellen
create schema if not exists uitjeskaart;
revoke all on schema uitjeskaart from public, anon, authenticated;

create table if not exists uitjeskaart.plekken (
  id uuid primary key default gen_random_uuid(),
  naam text not null check (char_length(naam) between 1 and 120),
  soort text not null default 'Overig',
  plaats text not null default '' check (char_length(plaats) <= 80),
  omschrijving text not null default '' check (char_length(omschrijving) <= 2000),
  leeftijd_min smallint check (leeftijd_min between 0 and 99),
  leeftijd_max smallint check (leeftijd_max between 0 and 99),
  lat double precision check (lat between -90 and 90),
  lng double precision check (lng between -180 and 180),
  kaart_link text not null default '' check (kaart_link = '' or kaart_link ~ '^https://[^\s"''<>]+$'),
  door uuid references auth.users(id) on delete set null,
  gemaakt timestamptz not null default now(),
  bijgewerkt timestamptz not null default now()
);

-- Link naar een website met meer informatie (bijv. de gemeente), los van de kaartlink
alter table uitjeskaart.plekken add column if not exists info_link text not null default '' check (info_link = '' or info_link ~ '^https://[^\s"''<>]+$');

-- Google-score die iemand zelf overneemt van Google Maps (geen koppeling met Google), met de datum van overnemen
alter table uitjeskaart.plekken add column if not exists google_score numeric(2,1) check (google_score between 1 and 5);
alter table uitjeskaart.plekken add column if not exists google_aantal int check (google_aantal >= 0);
alter table uitjeskaart.plekken add column if not exists google_datum date;
-- "Speelpark" heet sinds versie 6 "Pretpark"
update uitjeskaart.plekken set soort = 'Pretpark' where soort = 'Speelpark';

create table if not exists uitjeskaart.fotos (
  id uuid primary key,
  plek_id uuid not null references uitjeskaart.plekken(id) on delete cascade,
  breed int not null check (breed between 1 and 10000),
  hoog int not null check (hoog between 1 and 10000),
  oud_pad text,                                  -- alleen voor foto's uit de oude Uitjes: pad in de bucket 'fotos'
  door uuid references auth.users(id) on delete set null,
  gemaakt timestamptz not null default now()
);
create index if not exists uk_fotos_plek_idx on uitjeskaart.fotos(plek_id, gemaakt);

create table if not exists uitjeskaart.duimpjes (
  plek_id uuid not null references uitjeskaart.plekken(id) on delete cascade,
  door uuid not null references auth.users(id) on delete cascade,
  gemaakt timestamptz not null default now(),
  primary key (plek_id, door)
);

create table if not exists uitjeskaart.reacties (
  id uuid primary key default gen_random_uuid(),
  plek_id uuid not null references uitjeskaart.plekken(id) on delete cascade,
  tekst text not null check (char_length(tekst) between 1 and 1000),
  door uuid references auth.users(id) on delete set null,
  gemaakt timestamptz not null default now()
);
create index if not exists uk_reacties_plek_idx on uitjeskaart.reacties(plek_id, gemaakt);

alter table uitjeskaart.plekken enable row level security;
alter table uitjeskaart.fotos enable row level security;
alter table uitjeskaart.duimpjes enable row level security;
alter table uitjeskaart.reacties enable row level security;
revoke all on all tables in schema uitjeskaart from public, anon, authenticated;

-- 3. Wie mag wat?
create or replace function public.uitjeskaart_mag() returns boolean
language sql stable security definer set search_path='' as $$ select public.mag_app('uitjeskaart') $$;
create or replace function public.uitjeskaart_ouder() returns boolean
language sql stable security definer set search_path='' as $$ select public.mag_app('uitjeskaart') and toegang.is_ouder() $$;

-- 4. Privé opslag, alleen JPEG, max 8 MB per bestand
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('uitjeskaart', 'uitjeskaart', false, 8388608, array['image/jpeg'])
  on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "uitjeskaart: kijken" on storage.objects;
drop policy if exists "uitjeskaart: uploaden" on storage.objects;
drop policy if exists "uitjeskaart: weghalen" on storage.objects;
create policy "uitjeskaart: kijken" on storage.objects for select to authenticated
  using (bucket_id = 'uitjeskaart' and (select public.uitjeskaart_mag()));
create policy "uitjeskaart: uploaden" on storage.objects for insert to authenticated
  with check (bucket_id = 'uitjeskaart' and (select public.uitjeskaart_mag()));
create policy "uitjeskaart: weghalen" on storage.objects for delete to authenticated
  using (bucket_id = 'uitjeskaart' and (owner_id = (select auth.uid())::text or (select public.uitjeskaart_ouder())));

-- 5. Functies voor de app
create or replace function uitjeskaart.naam(p uuid) returns text
language sql stable security definer set search_path='' as $$
  select coalesce((select naam from toegang.profielen where user_id = p), 'Familie')
$$;

-- Alle plekken met duimpjes, reacties en een voorbeeldfoto
create or replace function public.uitjeskaart_lijst() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare v_ik uuid := (select auth.uid());
begin
  if not public.uitjeskaart_mag() then raise exception 'Je hebt geen toegang tot Uitjeskaart' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object(
      'id', p.id, 'naam', p.naam, 'soort', p.soort, 'plaats', p.plaats, 'omschrijving', p.omschrijving,
      'leeftijd_min', p.leeftijd_min, 'leeftijd_max', p.leeftijd_max, 'lat', p.lat, 'lng', p.lng, 'kaart_link', p.kaart_link, 'info_link', p.info_link,
      'google_score', p.google_score, 'google_aantal', p.google_aantal, 'google_datum', p.google_datum,
      'door', p.door, 'door_naam', uitjeskaart.naam(p.door), 'gemaakt', p.gemaakt,
      'duimpjes', (select count(*) from uitjeskaart.duimpjes d where d.plek_id = p.id),
      'mijn_duim', exists(select 1 from uitjeskaart.duimpjes d where d.plek_id = p.id and d.door = v_ik),
      'reacties', (select count(*) from uitjeskaart.reacties r where r.plek_id = p.id),
      'fotos', (select count(*) from uitjeskaart.fotos f where f.plek_id = p.id),
      'foto', (select jsonb_build_object('id', f.id, 'oud_pad', f.oud_pad) from uitjeskaart.fotos f where f.plek_id = p.id order by f.gemaakt desc limit 1),
      'laatst', greatest(p.bijgewerkt, (select max(f.gemaakt) from uitjeskaart.fotos f where f.plek_id = p.id),
                         (select max(r.gemaakt) from uitjeskaart.reacties r where r.plek_id = p.id))
    ) order by p.gemaakt desc) from uitjeskaart.plekken p), '[]'::jsonb);
end $$;

-- Alles van één plek: foto's, reacties en wie een duimpje gaf
create or replace function public.uitjeskaart_plek(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare v_ik uuid := (select auth.uid()); v_ouder boolean := public.uitjeskaart_ouder();
begin
  if not public.uitjeskaart_mag() then raise exception 'Je hebt geen toegang tot Uitjeskaart' using errcode = '42501'; end if;
  return jsonb_build_object(
    'mag_aanpassen', v_ouder or exists(select 1 from uitjeskaart.plekken where id = p_id and door = v_ik),
    'fotos', coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'oud_pad', f.oud_pad, 'breed', f.breed, 'hoog', f.hoog,
        'door_naam', uitjeskaart.naam(f.door), 'gemaakt', f.gemaakt, 'mag_weg', v_ouder or f.door = v_ik) order by f.gemaakt desc)
      from uitjeskaart.fotos f where f.plek_id = p_id), '[]'::jsonb),
    'reacties', coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'tekst', r.tekst, 'door_naam', uitjeskaart.naam(r.door),
        'gemaakt', r.gemaakt, 'mag_weg', v_ouder or r.door = v_ik) order by r.gemaakt desc)
      from uitjeskaart.reacties r where r.plek_id = p_id), '[]'::jsonb),
    'duimen', coalesce((select jsonb_agg(uitjeskaart.naam(d.door) order by d.gemaakt) from uitjeskaart.duimpjes d where d.plek_id = p_id), '[]'::jsonb)
  );
end $$;

-- Nieuwe plek (p_id null) of een plek aanpassen (alleen wie hem maakte, of een ouder). Geeft de id terug.
-- (p_info_link leeg laten = de bestaande link blijft staan; '' = link weghalen)
drop function if exists public.uitjeskaart_bewaar(uuid, text, text, text, text, int, int, double precision, double precision, text);
create or replace function public.uitjeskaart_bewaar(p_id uuid, p_naam text, p_soort text, p_plaats text, p_omschrijving text,
  p_leeftijd_min int, p_leeftijd_max int, p_lat double precision, p_lng double precision, p_kaart_link text, p_info_link text default null) returns uuid
language plpgsql security definer set search_path='' as $$
declare v_id uuid := p_id; v_ik uuid := (select auth.uid());
begin
  if not public.uitjeskaart_mag() then raise exception 'Je hebt geen toegang tot Uitjeskaart' using errcode = '42501'; end if;
  if char_length(coalesce(trim(p_naam), '')) = 0 then raise exception 'Geef de plek een naam'; end if;
  if (p_lat is null) <> (p_lng is null) then raise exception 'Locatie is niet compleet'; end if;
  if coalesce(p_kaart_link, '') <> '' and p_kaart_link !~ '^https://[^\s"''<>]+$' then raise exception 'De kaartlink moet beginnen met https://'; end if;
  if coalesce(p_info_link, '') <> '' and trim(p_info_link) !~ '^https://[^\s"''<>]+$' then raise exception 'De infolink moet beginnen met https://'; end if;
  if v_id is not null and exists(select 1 from uitjeskaart.plekken where id = v_id) then
    if not (public.uitjeskaart_ouder() or exists(select 1 from uitjeskaart.plekken where id = v_id and door = v_ik)) then
      raise exception 'Alleen wie de plek toevoegde (of een ouder) mag hem aanpassen' using errcode = '42501';
    end if;
    update uitjeskaart.plekken set naam = left(trim(p_naam), 120), soort = left(coalesce(nullif(trim(p_soort), ''), 'Overig'), 40),
      plaats = left(trim(coalesce(p_plaats, '')), 80), omschrijving = left(trim(coalesce(p_omschrijving, '')), 2000),
      leeftijd_min = p_leeftijd_min, leeftijd_max = p_leeftijd_max, lat = p_lat, lng = p_lng,
      kaart_link = coalesce(trim(p_kaart_link), ''), info_link = coalesce(trim(p_info_link), info_link), bijgewerkt = now()
    where id = v_id;
  else
    insert into uitjeskaart.plekken(id, naam, soort, plaats, omschrijving, leeftijd_min, leeftijd_max, lat, lng, kaart_link, info_link, door)
    values (coalesce(v_id, gen_random_uuid()), left(trim(p_naam), 120), left(coalesce(nullif(trim(p_soort), ''), 'Overig'), 40),
      left(trim(coalesce(p_plaats, '')), 80), left(trim(coalesce(p_omschrijving, '')), 2000), p_leeftijd_min, p_leeftijd_max,
      p_lat, p_lng, coalesce(trim(p_kaart_link), ''), coalesce(trim(p_info_link), ''), v_ik)
    returning id into v_id;
  end if;
  return v_id;
end $$;

-- Plek weghalen (wie hem maakte of een ouder). Geeft de foto-id's terug, zodat de app de bestanden opruimt.
create or replace function public.uitjeskaart_weg(p_id uuid) returns uuid[]
language plpgsql security definer set search_path='' as $$
declare v uuid[];
begin
  if not (public.uitjeskaart_ouder() or exists(select 1 from uitjeskaart.plekken where id = p_id and door = (select auth.uid()))) then
    raise exception 'Alleen wie de plek toevoegde (of een ouder) mag hem weghalen' using errcode = '42501';
  end if;
  select coalesce(array_agg(id), '{}') into v from uitjeskaart.fotos where plek_id = p_id and oud_pad is null;
  delete from uitjeskaart.plekken where id = p_id;
  return v;
end $$;

-- Google-score invullen of weghalen (p_score null = weg). Iedereen met het vinkje mag dit.
create or replace function public.uitjeskaart_google(p_id uuid, p_score numeric, p_aantal int) returns void
language plpgsql security definer set search_path='' as $$
begin
  if not public.uitjeskaart_mag() then raise exception 'Je hebt geen toegang tot de Uitjeskaart' using errcode = '42501'; end if;
  if p_score is not null and (p_score < 1 or p_score > 5) then raise exception 'Een Google-score is een getal van 1 tot 5, bijv. 4,6'; end if;
  update uitjeskaart.plekken set google_score = round(p_score, 1), google_aantal = case when p_score is null then null else p_aantal end,
    google_datum = case when p_score is null then null else current_date end
  where id = p_id;
end $$;
revoke all on function public.uitjeskaart_google(uuid, numeric, int) from public, anon;
grant execute on function public.uitjeskaart_google(uuid, numeric, int) to authenticated;

create or replace function public.uitjeskaart_foto_erbij(p_plek uuid, p_id uuid, p_breed int, p_hoog int) returns void
language plpgsql security definer set search_path='' as $$
begin
  if not public.uitjeskaart_mag() then raise exception 'Je hebt geen toegang tot Uitjeskaart' using errcode = '42501'; end if;
  insert into uitjeskaart.fotos(id, plek_id, breed, hoog, door) values (p_id, p_plek, p_breed, p_hoog, (select auth.uid()));
end $$;

create or replace function public.uitjeskaart_foto_weg(p_id uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
  if not (public.uitjeskaart_ouder() or exists(select 1 from uitjeskaart.fotos where id = p_id and door = (select auth.uid()))) then
    raise exception 'Alleen wie de foto toevoegde (of een ouder) mag hem weghalen' using errcode = '42501';
  end if;
  delete from uitjeskaart.fotos where id = p_id;
end $$;

-- Duimpje aan of uit. Geeft terug of het nu aan staat.
create or replace function public.uitjeskaart_duim(p_plek uuid) returns boolean
language plpgsql security definer set search_path='' as $$
declare v_ik uuid := (select auth.uid());
begin
  if not public.uitjeskaart_mag() then raise exception 'Je hebt geen toegang tot Uitjeskaart' using errcode = '42501'; end if;
  delete from uitjeskaart.duimpjes where plek_id = p_plek and door = v_ik;
  if found then return false; end if;
  insert into uitjeskaart.duimpjes(plek_id, door) values (p_plek, v_ik);
  return true;
end $$;

create or replace function public.uitjeskaart_reactie(p_plek uuid, p_tekst text) returns void
language plpgsql security definer set search_path='' as $$
begin
  if not public.uitjeskaart_mag() then raise exception 'Je hebt geen toegang tot Uitjeskaart' using errcode = '42501'; end if;
  if char_length(coalesce(trim(p_tekst), '')) = 0 then raise exception 'Schrijf eerst iets'; end if;
  insert into uitjeskaart.reacties(plek_id, tekst, door) values (p_plek, left(trim(p_tekst), 1000), (select auth.uid()));
end $$;

create or replace function public.uitjeskaart_reactie_weg(p_id uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
  if not (public.uitjeskaart_ouder() or exists(select 1 from uitjeskaart.reacties where id = p_id and door = (select auth.uid()))) then
    raise exception 'Alleen wie de reactie schreef (of een ouder) mag hem weghalen' using errcode = '42501';
  end if;
  delete from uitjeskaart.reacties where id = p_id;
end $$;

revoke all on function uitjeskaart.naam(uuid) from public, anon, authenticated;
revoke all on function public.uitjeskaart_mag(), public.uitjeskaart_ouder(), public.uitjeskaart_lijst(), public.uitjeskaart_plek(uuid),
  public.uitjeskaart_bewaar(uuid, text, text, text, text, int, int, double precision, double precision, text, text), public.uitjeskaart_weg(uuid),
  public.uitjeskaart_foto_erbij(uuid, uuid, int, int), public.uitjeskaart_foto_weg(uuid), public.uitjeskaart_duim(uuid),
  public.uitjeskaart_reactie(uuid, text), public.uitjeskaart_reactie_weg(uuid) from public, anon;
grant execute on function public.uitjeskaart_mag(), public.uitjeskaart_ouder(), public.uitjeskaart_lijst(), public.uitjeskaart_plek(uuid),
  public.uitjeskaart_bewaar(uuid, text, text, text, text, int, int, double precision, double precision, text, text), public.uitjeskaart_weg(uuid),
  public.uitjeskaart_foto_erbij(uuid, uuid, int, int), public.uitjeskaart_foto_weg(uuid), public.uitjeskaart_duim(uuid),
  public.uitjeskaart_reactie(uuid, text), public.uitjeskaart_reactie_weg(uuid) to authenticated;

-- 6. Eenmalig: de oude Uitjes uit de gezinsapp overnemen (zelfde id, dus nooit dubbel). Foto blijft in de bucket 'fotos'.
do $$
begin
  if to_regclass('public.outings') is null then return; end if;
  insert into uitjeskaart.plekken(id, naam, soort, plaats, omschrijving, leeftijd_min, leeftijd_max, kaart_link, gemaakt)
    select o.id, left(o.title, 120), case o.kind when 'Fiesta' then 'Overig' else coalesce(o.kind, 'Overig') end,
      left(o.place, 80), left(o.description, 2000), o.age_min, o.age_max,
      case when o.map_url ~ '^https://[^\s"''<>]+$' then o.map_url else '' end, coalesce(o.created_at, now())
    from public.outings o
    on conflict (id) do nothing;
  insert into uitjeskaart.fotos(id, plek_id, breed, hoog, oud_pad, gemaakt)
    select gen_random_uuid(), o.id, 1600, 1200, o.photo, coalesce(o.created_at, now())
    from public.outings o
    where o.photo is not null and not exists(select 1 from uitjeskaart.fotos f where f.oud_pad = o.photo);
  -- Wat we ervan vonden wordt de eerste reactie
  insert into uitjeskaart.reacties(plek_id, tekst, gemaakt)
    select o.id, left(trim(case when o.rating > 0 then repeat('★', o.rating) || ' ' else '' end || o.review), 1000), coalesce(o.visited_on::timestamptz, o.created_at, now())
    from public.outings o
    where (o.review <> '' or o.rating > 0)
      and not exists(select 1 from uitjeskaart.reacties r where r.plek_id = o.id and r.door is null);
end $$;

-- 7. Vinkje Uitjeskaart aan voor de ouders (kinderen kun je zelf aanvinken bij "Wie mag waarbij?")
insert into toegang.app_rechten(user_id, app)
  select p.user_id, 'uitjeskaart' from toegang.profielen p where p.rol = 'ouder'
  on conflict do nothing;

-- 8. Openbare zwembaden in de Axarquía en Rincón de la Victoria (december 2026, uit de sites van de gemeenten en het nieuws).
--    Zonder locatie: de app zoekt ze bij het openen één keer op naam en plaats op de kaart. Zonder foto (rechten).
--    Vaste id's, dus vaker draaien maakt ze niet dubbel en overschrijft geen aanpassingen.
insert into uitjeskaart.plekken(id, naam, soort, plaats, omschrijving, info_link) values
  ('5a0b0001-0000-4000-8000-000000000001', 'Piscina municipal de Cómpeta', 'Zwembad', 'Calle Artes, Cómpeta',
   'Openluchtzwembad van de gemeente, alleen in de zomer open. Kijk voor openingstijden en prijzen op de site van de gemeente.',
   'https://www.competa.es/9246/com1_md3_cd-44326/piscina'),
  ('5a0b0001-0000-4000-8000-000000000002', 'Piscina municipal de Sayalonga', 'Zwembad', 'Calle Nueva, Sayalonga',
   'Gemeentelijk zwembad, open in het zomerseizoen.', 'https://www.sayalonga.es/servicios/'),
  ('5a0b0001-0000-4000-8000-000000000003', 'Piscina municipal de Frigiliana', 'Zwembad', 'Frigiliana',
   'Gemeentelijk openluchtzwembad, open vanaf begin juni tot het eind van de zomer.', 'https://frigiliana.es/el-3-de-junio-de-2023-abre-la-piscina-municipal/'),
  ('5a0b0001-0000-4000-8000-000000000004', 'Piscina municipal de Algarrobo', 'Zwembad', 'Algarrobo',
   'Gemeentelijk zomerzwembad (vanaf 1 juli). Vrij zwemmen doordeweeks ''s middags, in het weekend vanaf 12:00; ''s ochtends zwemlessen.',
   'https://www.axarquiaplus.es/la-piscina-municipal-de-algarrobo-reabrira-el-proximo-1-de-julio/'),
  ('5a0b0001-0000-4000-8000-000000000005', 'Piscina municipal María Peláez', 'Zwembad', 'Torrox',
   'Overdekt gemeentelijk zwembad, het hele jaar open, met een apart kinderbad. Zwemles voor kinderen en volwassenen en aquagym.', ''),
  ('5a0b0001-0000-4000-8000-000000000006', 'Piscina cubierta municipal de Nerja', 'Zwembad', 'Nerja',
   'Overdekt gemeentelijk zwembad (bij het sportpaviljoen). Vrij zwemmen en cursussen, ook voor baby''s vanaf 6 maanden en kinderen. Seizoen van september tot de zomer.',
   'https://www.nerja.es/la-piscina-cubierta-municipal-inicia-nueva-temporada/'),
  ('5a0b0001-0000-4000-8000-000000000007', 'Piscina cubierta J. Eduardo Hernández', 'Zwembad', 'Calle Lucero, Torre del Mar',
   'Overdekt gemeentelijk zwembad: wedstrijdbad van 25 m en een klein instructiebad. Ma–vr 7:00–23:00, za 10:00–14:00; in juli en augustus kortere tijden, half augustus dicht.',
   'https://deportes.velezmalaga.es/instalaciones/piscina-j-eduardo-hernandez-torre-del-mar'),
  ('5a0b0001-0000-4000-8000-000000000008', 'Piscina cubierta de Vélez-Málaga', 'Zwembad', 'Calle Alcalde Manuel Reyna, Vélez-Málaga',
   'Overdekt sportcomplex met een 25 m-bad en een leerbad. Ma–vr 7:00–23:00, za 10:00–14:00; in de zomer kortere tijden, 1–15 augustus dicht.',
   'https://deportes.velezmalaga.es/instalaciones/complejo-deportivo-piscina-cubierta-velez-malaga'),
  ('5a0b0001-0000-4000-8000-000000000009', 'Piscina municipal de verano Rincón de la Victoria', 'Zwembad', 'Calle Malvaloca, Rincón de la Victoria',
   'Openluchtzwembad van de gemeente, van eind juni tot begin september. Ma–vr 15:30–19:30, weekend 12:00–19:30. Kinderen vanaf € 2 (inwoners). Zwemles voor baby''s, kinderen en volwassenen.',
   'https://rinconaldia.es/las-piscinas-municipales-de-rincon-de-la-victoria-y-benagalbon-abren-hoy-sus-instalaciones-para-la-temporada-estival/'),
  ('5a0b0001-0000-4000-8000-00000000000a', 'Piscina municipal de verano Benagalbón', 'Zwembad', 'Benagalbón',
   'Openluchtzwembad van de gemeente Rincón de la Victoria, van eind juni tot begin september, elke dag 12:00–19:30.',
   'https://rinconaldia.es/las-piscinas-municipales-de-rincon-de-la-victoria-y-benagalbon-abren-hoy-sus-instalaciones-para-la-temporada-estival/'),
  ('5a0b0001-0000-4000-8000-00000000000b', 'Piscina municipal cubierta Rincón de la Victoria', 'Zwembad', 'Camino Viejo de Vélez, Rincón de la Victoria',
   'Overdekt gemeentelijk zwembad (beheerd door BeOne), het hele jaar open.', ''),
  ('5a0b0001-0000-4000-8000-00000000000c', 'Piscina municipal Los Romanes', 'Zwembad', 'Los Romanes, La Viñuela',
   'Gemeentelijk zwembad in Los Romanes, bij het meer van La Viñuela.', ''),
  ('5a0b0001-0000-4000-8000-00000000000d', 'Piscina municipal de Riogordo', 'Zwembad', 'Calle Pablo Picasso, Riogordo',
   'Gemeentelijk zwembad van Riogordo.', '')
on conflict (id) do nothing;

-- 9. Pretparken en restaurants met een echte kinderhoek (december 2026). Zelfde aanpak: vaste id's, zonder foto, zonder locatie.
insert into uitjeskaart.plekken(id, naam, soort, plaats, omschrijving, info_link) values
  ('5a0b0002-0000-4000-8000-000000000001', 'Aquavelis', 'Pretpark', 'Torre del Mar',
   'Waterpark met glijbanen (o.a. de Kamikaze), een golfslagbad en een kinderdeel. Alleen in de zomer open.', 'https://www.aquavelis.com/'),
  ('5a0b0002-0000-4000-8000-000000000002', 'Tivoli World', 'Pretpark', 'Benalmádena',
   'Klassiek pretpark met attracties voor kleine en grote kinderen, shows en eetgelegenheden.', 'https://www.tivoli.es/'),
  ('5a0b0002-0000-4000-8000-000000000003', 'Aqualand Torremolinos', 'Pretpark', 'Torremolinos',
   'Waterpark met snelle glijbanen, een kinderzone en een golfslagbad voor het hele gezin. Alleen in de zomer.', 'https://www.aqualand.es/'),
  ('5a0b0002-0000-4000-8000-000000000004', 'Aquamijas', 'Pretpark', 'Las Lagunas, Mijas',
   'Rustiger waterpark, fijn voor jonge kinderen: kinderbaden en een kinderdeel, plus een paar wilde glijbanen. Alleen in de zomer.', 'https://www.aquamijas.com/'),
  ('5a0b0002-0000-4000-8000-000000000005', 'Selwo Marina', 'Dieren', 'Benalmádena',
   'Dolfijnen, zeeleeuwen, pinguïns en shows. Ligt naast de kabelbaan van Benalmádena.', 'https://www.selwomarina.es/'),
  ('5a0b0002-0000-4000-8000-000000000006', 'Selwo Aventura', 'Dieren', 'Estepona',
   'Safaripark met wilde dieren, een rit door het park en avonturen zoals hangbruggen.', 'https://www.selwo.es/'),
  ('5a0b0002-0000-4000-8000-000000000007', 'Bioparc Fuengirola', 'Dieren', 'Fuengirola',
   'Dierentuin met tropische natuur, midden in Fuengirola. Ook leuk met warm weer, veel schaduw.', 'https://www.bioparcfuengirola.es/'),
  ('5a0b0002-0000-4000-8000-000000000011', 'Parada en la Granja', 'Restaurant met speelhoek', 'Torre de Benagalbón',
   'Restaurant met een grote speelplek met toezicht: zandbak, glijbaan, tipi, muziekinstrumenten en een boerderijtje.',
   'https://blog.visitacostadelsol.com/es/restaurantes-familiares-terraza-ninos'),
  ('5a0b0002-0000-4000-8000-000000000012', 'Riosol', 'Restaurant met speelhoek', 'Rincón de la Victoria',
   'Restaurant met een kinderdeel van meer dan 1000 m²: springkussens, schommels en in het weekend een clown en spelletjes.',
   'https://blog.visitacostadelsol.com/es/restaurantes-familiares-terraza-ninos')
on conflict (id) do nothing;

-- 10. Dieren (dierentuinen en kinderboerderij) en Zorg (huisarts, apotheek, ziekenhuis), december 2026.
--     Zonder locatie: de app zoekt de plek één keer op naam op. Telefoonnummers zijn openbare praktijknummers.
--     Was dit bestand al eerder gedraaid, dan zet deze regel de drie dierenparken van Pretpark naar Dieren.
update uitjeskaart.plekken set soort = 'Dieren'
 where id in ('5a0b0002-0000-4000-8000-000000000005', '5a0b0002-0000-4000-8000-000000000006', '5a0b0002-0000-4000-8000-000000000007')
   and soort = 'Pretpark';
insert into uitjeskaart.plekken(id, naam, soort, plaats, omschrijving, info_link) values
  ('5a0b0003-0000-4000-8000-000000000001', 'Parque Ornitológico Loro Sexi', 'Dieren', 'Almuñécar',
   'Vogelpark met papegaaien en andere tropische vogels, onder het kasteel van Almuñécar. Klein en goed te doen met jonge kinderen.',
   'https://andalucia.org/en/almunecar-leisure-and-fun-leisure-parks-parque-ornitologico-loro-sexi'),
  ('5a0b0003-0000-4000-8000-000000000002', 'Crocodile Park', 'Dieren', 'Torremolinos',
   'Krokodillenpark met honderden krokodillen, ook hele grote, en uitleg tijdens een rondleiding.',
   'https://www.malagacar.com/sp/informacion/malaga/torremolinos-parque-cocodrilos.htm'),
  ('5a0b0003-0000-4000-8000-000000000003', 'Sea Life Benalmádena', 'Dieren', 'Benalmádena',
   'Aquarium bij de jachthaven van Benalmádena, met haaien, roggen en een tunnel onder water. Fijn als het regent of te heet is.',
   'https://www.visitsealife.com/benalmadena/en/find'),
  ('5a0b0003-0000-4000-8000-000000000004', 'Mariposario de Benalmádena', 'Dieren', 'Benalmádena',
   'Vlindertuin met honderden tropische vlinders die vrij rondvliegen. Kort bezoek, leuk te combineren met de kabelbaan of Selwo Marina.',
   'https://www.andalucia.org/en/benalmadena-leisure-and-fun-leisure-parks-mariposario-de-benalmadena'),
  ('5a0b0003-0000-4000-8000-000000000005', 'Lobo Park', 'Dieren', 'Antequera',
   'Wolvenpark in de bergen bij Antequera (A-343), met rondleidingen langs de wolven en een boerderijtje. Mooi te combineren met El Torcal.',
   'https://www.andalucia.com/entertainment/wildlife-parks/lobo-park.htm'),
  ('5a0b0003-0000-4000-8000-000000000006', 'LD Farm Granja Educativa', 'Dieren', 'Alhaurín el Grande',
   'Kinderboerderij waar kinderen de dieren mogen voeren. Vooraf reserveren via de website. In de zomer (eind juli tot september) dicht.',
   'https://www.ldfarmgranja.com'),
  ('5a0b0004-0000-4000-8000-000000000001', 'Centro de Salud Cómpeta', 'Zorg', 'Cómpeta',
   'Huisarts van het dorp (gezondheidscentrum), Plaza España, naast de gemeentelijke parkeergarage. Telefoon 951 28 97 91. Spoed: 112.',
   'https://turismocompeta.com/en/services/address-phones'),
  ('5a0b0004-0000-4000-8000-000000000002', 'Farmacia Lisbona', 'Zorg', 'Cómpeta',
   'Apotheek, Calle San Antonio 19. Telefoon 952 51 60 31.',
   'https://turismocompeta.com/en/services/address-phones'),
  ('5a0b0004-0000-4000-8000-000000000003', 'Farmacia Lechuga', 'Zorg', 'Cómpeta',
   'Apotheek, Plaza Pantaleón Romero 3b. Telefoon 952 55 34 01.',
   'https://turismocompeta.com/en/services/address-phones'),
  ('5a0b0004-0000-4000-8000-000000000004', 'Hospital Comarcal de la Axarquía', 'Zorg', 'Vélez-Málaga',
   'Het ziekenhuis van de streek, met spoedeisende hulp (urgencias). Finca El Tomillar. Telefoon 951 06 70 00.',
   'https://www.andalucia.com/health/hospitals/hospitals_malaga.htm'),
  ('5a0b0004-0000-4000-8000-000000000005', 'Hospital Materno Infantil', 'Zorg', 'Málaga',
   'Kinderziekenhuis van Málaga (bij het Hospital Regional), met spoedeisende hulp voor kinderen. Avenida Arroyo de los Ángeles. Telefoon 951 03 02 00.',
   'https://www.andalucia.com/health/hospitals/hospitals_malaga.htm')
on conflict (id) do nothing;
