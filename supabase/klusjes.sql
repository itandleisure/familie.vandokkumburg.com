-- Klusjes: kinderen zien hun klusjes als grote pictogrammen (met stap-pictogrammen in volgorde),
-- tikken "klaar", en een ouder keurt goed in Beheer. Per klus een beloning: zakgeld (in centen) en/of speeltijdminuten.
-- Speeltijd gaat bij goedkeuren naar het bestaande speeltijdtegoed van vandaag (speeltijd.dagen.extra_min).
-- Zakgeld komt op een spaarpotje per kind (klusjes.saldo); een ouder kan uitbetalen of bijstellen.
-- De tegel Klusjes zie je pas als een ouder bij "Wie mag waarbij?" het vinkje Klusjes aanzet.
-- Alles staat in schema klusjes (niet in de API). De apps praten via functies in public.
-- Mag vaker gedraaid worden.

-- 1. Klusjes als onderdeel bij "Wie mag waarbij?" (bestaande onderdelen blijven staan, ook als er intussen nieuwe zijn bijgekomen)
do $$
declare v_apps text[];
begin
  -- de huidige lijst uit de controle halen: ARRAY['gezin'::text, ...] of '{gezin,...}'::text[]
  select coalesce(array_agg(distinct a), '{}') into v_apps
  from pg_constraint c, regexp_matches(pg_get_constraintdef(c.oid), '''([^'']+)''', 'g') m,
       unnest(case when m[1] like '{%' then m[1]::text[] else array[m[1]] end) a
  where c.conrelid = 'toegang.app_rechten'::regclass and c.conname = 'app_rechten_app_check';
  v_apps := array(select distinct a from unnest(v_apps || array['gezin', 'games', 'leren', 'filmpjes', 'fotoalbum', 'klusjes']) a
                  union select distinct app from toegang.app_rechten);
  alter table toegang.app_rechten drop constraint if exists app_rechten_app_check;
  execute format('alter table toegang.app_rechten add constraint app_rechten_app_check check (app = any (%L::text[]))', v_apps);
end $$;

-- 2. Tabellen
create schema if not exists klusjes;
revoke all on schema klusjes from public, anon, authenticated;

create table if not exists klusjes.klussen (
  id uuid primary key default gen_random_uuid(),
  icoon text not null check (char_length(icoon) between 1 and 16),          -- groot pictogram (emoji)
  stappen text[] not null default '{}' check (cardinality(stappen) <= 8),   -- stap-pictogrammen in volgorde
  naam text not null default '' check (char_length(naam) <= 60),            -- kleine tekst als steuntje voor ouders
  zakgeld_cent int not null default 0 check (zakgeld_cent between 0 and 10000),
  speeltijd_min int not null default 0 check (speeltijd_min between 0 and 240),
  volgorde int not null default 0,
  gemaakt timestamptz not null default now()
);

create table if not exists klusjes.voor_kind (
  klus_id uuid not null references klusjes.klussen(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  primary key (klus_id, user_id)
);

-- Elke keer dat een kind "klaar" tikt. De beloning wordt vastgelegd op het moment van melden.
create table if not exists klusjes.gedaan (
  id uuid primary key default gen_random_uuid(),
  klus_id uuid references klusjes.klussen(id) on delete set null,
  user_id uuid not null references auth.users(id) on delete cascade,
  datum date not null,
  icoon text not null,
  naam text not null default '',
  zakgeld_cent int not null default 0,
  speeltijd_min int not null default 0,
  status text not null default 'wacht' check (status in ('wacht', 'goed', 'afgekeurd')),
  gemeld timestamptz not null default now(),
  beoordeeld timestamptz,
  door uuid references auth.users(id) on delete set null
);
-- Per klus per kind per dag één keer (een afgekeurde mag opnieuw)
create unique index if not exists gedaan_een_per_dag on klusjes.gedaan(klus_id, user_id, datum) where status <> 'afgekeurd';
create index if not exists gedaan_status on klusjes.gedaan(status, gemeld);

-- Spaarpotje: elke plus (goedgekeurde klus, bijgeven) en min (uitbetaald) is een regel. Saldo = som.
create table if not exists klusjes.saldo (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  cent int not null check (cent between -100000 and 100000),
  omschrijving text not null default '' check (char_length(omschrijving) <= 80),
  gedaan_id uuid references klusjes.gedaan(id) on delete set null,
  wanneer timestamptz not null default now(),
  door uuid references auth.users(id) on delete set null
);
create index if not exists saldo_user on klusjes.saldo(user_id, wanneer desc);

alter table klusjes.klussen enable row level security;
alter table klusjes.voor_kind enable row level security;
alter table klusjes.gedaan enable row level security;
alter table klusjes.saldo enable row level security;
revoke all on all tables in schema klusjes from public, anon, authenticated;

create or replace function klusjes.vandaag() returns date language sql stable set search_path='' as $$
  select (now() at time zone 'Europe/Amsterdam')::date
$$;
create or replace function klusjes.saldo_van(p_user uuid) returns int language sql stable security definer set search_path='' as $$
  select coalesce(sum(cent), 0)::int from klusjes.saldo where user_id = p_user
$$;
create or replace function klusjes.mag() returns boolean language sql stable security definer set search_path='' as $$
  select exists (select 1 from toegang.app_rechten r where r.user_id = (select auth.uid()) and r.app = 'klusjes')
$$;
revoke all on function klusjes.vandaag(), klusjes.saldo_van(uuid), klusjes.mag() from public, anon, authenticated;

-- 3. Voor het kind: mijn klusjes van vandaag, wat ik heb verdiend en mijn spaarpotje
create or replace function public.klusjes_mijn() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare ik uuid := (select auth.uid());
begin
  if ik is null or not klusjes.mag() then raise exception 'Geen toegang tot Klusjes' using errcode = '42501'; end if;
  return jsonb_build_object(
    'saldo_cent', klusjes.saldo_van(ik),
    'klussen', coalesce((select jsonb_agg(jsonb_build_object(
        'id', k.id, 'icoon', k.icoon, 'stappen', to_jsonb(k.stappen), 'naam', k.naam,
        'zakgeld_cent', k.zakgeld_cent, 'speeltijd_min', k.speeltijd_min,
        'status', (select g.status from klusjes.gedaan g where g.klus_id = k.id and g.user_id = ik and g.datum = klusjes.vandaag()
                   order by g.gemeld desc limit 1)
      ) order by k.volgorde, k.gemaakt)
      from klusjes.klussen k where exists (select 1 from klusjes.voor_kind v where v.klus_id = k.id and v.user_id = ik)), '[]'::jsonb),
    'vandaag', jsonb_build_object(
      'zakgeld_cent', (select coalesce(sum(zakgeld_cent), 0) from klusjes.gedaan where user_id = ik and datum = klusjes.vandaag() and status = 'goed'),
      'speeltijd_min', (select coalesce(sum(speeltijd_min), 0) from klusjes.gedaan where user_id = ik and datum = klusjes.vandaag() and status = 'goed'))
  );
end $$;

-- Kind tikt "klaar": de klus wacht op een ouder
create or replace function public.klusjes_klaar(p_klus uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare ik uuid := (select auth.uid()); k klusjes.klussen;
begin
  if ik is null or not klusjes.mag() then raise exception 'Geen toegang tot Klusjes' using errcode = '42501'; end if;
  select * into k from klusjes.klussen where id = p_klus
    and exists (select 1 from klusjes.voor_kind v where v.klus_id = p_klus and v.user_id = ik);
  if k.id is null then raise exception 'Deze klus is niet voor jou'; end if;
  insert into klusjes.gedaan(klus_id, user_id, datum, icoon, naam, zakgeld_cent, speeltijd_min)
    values (k.id, ik, klusjes.vandaag(), k.icoon, k.naam, k.zakgeld_cent, k.speeltijd_min)
    on conflict (klus_id, user_id, datum) where status <> 'afgekeurd' do nothing;
  return public.klusjes_mijn();
end $$;

-- Kind tikt per ongeluk "klaar": terugdraaien zolang een ouder nog niet heeft gekeken
create or replace function public.klusjes_terug(p_klus uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare ik uuid := (select auth.uid());
begin
  if ik is null or not klusjes.mag() then raise exception 'Geen toegang tot Klusjes' using errcode = '42501'; end if;
  delete from klusjes.gedaan where klus_id = p_klus and user_id = ik and datum = klusjes.vandaag() and status = 'wacht';
  return public.klusjes_mijn();
end $$;

-- 4. Voor ouders (Beheer)
create or replace function public.klusjes_overzicht() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if not toegang.is_ouder() then raise exception 'Alleen een ouder mag dit zien' using errcode = '42501'; end if;
  return jsonb_build_object(
    'kinderen', coalesce((select jsonb_agg(jsonb_build_object('user_id', p.user_id, 'naam', p.naam, 'rol', p.rol,
        'mag', exists (select 1 from toegang.app_rechten r where r.user_id = p.user_id and r.app = 'klusjes'),
        'saldo_cent', klusjes.saldo_van(p.user_id)) order by p.rol = 'ouder', p.naam)
      from toegang.profielen p where p.rol in ('kind', 'ouder')), '[]'::jsonb),
    'klussen', coalesce((select jsonb_agg(jsonb_build_object('id', k.id, 'icoon', k.icoon, 'stappen', to_jsonb(k.stappen), 'naam', k.naam,
        'zakgeld_cent', k.zakgeld_cent, 'speeltijd_min', k.speeltijd_min,
        'kinderen', coalesce((select jsonb_agg(v.user_id) from klusjes.voor_kind v where v.klus_id = k.id), '[]'::jsonb)) order by k.volgorde, k.gemaakt)
      from klusjes.klussen k), '[]'::jsonb),
    'wacht', coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'icoon', g.icoon, 'naam', g.naam, 'kind', p.naam, 'datum', g.datum,
        'gemeld', g.gemeld, 'zakgeld_cent', g.zakgeld_cent, 'speeltijd_min', g.speeltijd_min) order by g.gemeld)
      from klusjes.gedaan g left join toegang.profielen p on p.user_id = g.user_id where g.status = 'wacht'), '[]'::jsonb),
    'recent', coalesce((select jsonb_agg(x order by x->>'wanneer' desc) from (
        select jsonb_build_object('kind', p.naam, 'cent', s.cent, 'omschrijving', s.omschrijving, 'wanneer', s.wanneer) x
        from klusjes.saldo s left join toegang.profielen p on p.user_id = s.user_id order by s.wanneer desc limit 15) r), '[]'::jsonb)
  );
end $$;

-- Klus maken (p_id null) of aanpassen, meteen met de kinderen erbij
create or replace function public.klusjes_bewaar(p_id uuid, p_icoon text, p_stappen text[], p_naam text, p_zakgeld_cent int, p_speeltijd_min int, p_kinderen uuid[])
returns uuid language plpgsql security definer set search_path='' as $$
declare v_id uuid;
begin
  if not toegang.is_ouder() then raise exception 'Alleen een ouder mag klusjes instellen' using errcode = '42501'; end if;
  if coalesce(trim(p_icoon), '') = '' then raise exception 'Kies een pictogram'; end if;
  if p_id is null then
    insert into klusjes.klussen(icoon, stappen, naam, zakgeld_cent, speeltijd_min, volgorde)
      values (trim(p_icoon), coalesce(p_stappen, '{}'), left(coalesce(trim(p_naam), ''), 60), coalesce(p_zakgeld_cent, 0), coalesce(p_speeltijd_min, 0),
              (select coalesce(max(volgorde), 0) + 1 from klusjes.klussen))
      returning id into v_id;
  else
    update klusjes.klussen set icoon = trim(p_icoon), stappen = coalesce(p_stappen, '{}'), naam = left(coalesce(trim(p_naam), ''), 60),
      zakgeld_cent = coalesce(p_zakgeld_cent, 0), speeltijd_min = coalesce(p_speeltijd_min, 0)
      where id = p_id returning id into v_id;
    if v_id is null then raise exception 'Deze klus bestaat niet meer'; end if;
  end if;
  delete from klusjes.voor_kind where klus_id = v_id and not (user_id = any(coalesce(p_kinderen, '{}')));
  insert into klusjes.voor_kind(klus_id, user_id)
    select v_id, k from unnest(coalesce(p_kinderen, '{}')) k
    where exists (select 1 from toegang.profielen p where p.user_id = k)
    on conflict do nothing;
  return v_id;
end $$;

create or replace function public.klusjes_verwijder(p_id uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
  if not toegang.is_ouder() then raise exception 'Alleen een ouder mag klusjes verwijderen' using errcode = '42501'; end if;
  delete from klusjes.gedaan where klus_id = p_id and status = 'wacht';
  delete from klusjes.klussen where id = p_id;
end $$;

-- Goedkeuren: zakgeld in het spaarpotje en speeltijd bij het tegoed van vandaag. Afkeuren: het kind mag het opnieuw proberen.
create or replace function public.klusjes_beoordeel(p_gedaan uuid, p_goed boolean) returns void
language plpgsql security definer set search_path='' as $$
declare g klusjes.gedaan;
begin
  if not toegang.is_ouder() then raise exception 'Alleen een ouder mag klusjes goedkeuren' using errcode = '42501'; end if;
  update klusjes.gedaan set status = case when p_goed then 'goed' else 'afgekeurd' end, beoordeeld = now(), door = (select auth.uid())
    where id = p_gedaan and status = 'wacht' returning * into g;
  if g.id is null or not p_goed then return; end if;
  if g.zakgeld_cent > 0 then
    insert into klusjes.saldo(user_id, cent, omschrijving, gedaan_id, door)
      values (g.user_id, g.zakgeld_cent, left(trim(g.icoon || ' ' || g.naam), 80), g.id, (select auth.uid()));
  end if;
  if g.speeltijd_min > 0 then
    insert into speeltijd.dagen(user_id, datum, extra_min) values (g.user_id, speeltijd.vandaag(), g.speeltijd_min)
      on conflict (user_id, datum) do update set extra_min = speeltijd.dagen.extra_min + excluded.extra_min;
  end if;
end $$;

-- Spaarpotje bijstellen: negatief = uitbetaald, positief = bijgegeven
create or replace function public.klusjes_saldo_zet(p_user uuid, p_cent int, p_omschrijving text) returns int
language plpgsql security definer set search_path='' as $$
begin
  if not toegang.is_ouder() then raise exception 'Alleen een ouder mag het zakgeld aanpassen' using errcode = '42501'; end if;
  if coalesce(p_cent, 0) = 0 then raise exception 'Vul een bedrag in'; end if;
  insert into klusjes.saldo(user_id, cent, omschrijving, door)
    values (p_user, p_cent, left(coalesce(nullif(trim(p_omschrijving), ''), case when p_cent < 0 then 'Uitbetaald' else 'Bijgegeven' end), 80), (select auth.uid()));
  return klusjes.saldo_van(p_user);
end $$;

revoke all on function public.klusjes_mijn(), public.klusjes_klaar(uuid), public.klusjes_terug(uuid), public.klusjes_overzicht(),
  public.klusjes_bewaar(uuid, text, text[], text, int, int, uuid[]), public.klusjes_verwijder(uuid),
  public.klusjes_beoordeel(uuid, boolean), public.klusjes_saldo_zet(uuid, int, text) from public, anon;
grant execute on function public.klusjes_mijn(), public.klusjes_klaar(uuid), public.klusjes_terug(uuid), public.klusjes_overzicht(),
  public.klusjes_bewaar(uuid, text, text[], text, int, int, uuid[]), public.klusjes_verwijder(uuid),
  public.klusjes_beoordeel(uuid, boolean), public.klusjes_saldo_zet(uuid, int, text) to authenticated;

-- 5. Drie voorbeeldklusjes voor alle kinderen (alleen als er nog geen klusjes zijn). In Beheer aan te passen.
do $$
declare v uuid;
begin
  if exists (select 1 from klusjes.klussen) then return; end if;
  insert into klusjes.klussen(icoon, stappen, naam, zakgeld_cent, speeltijd_min, volgorde)
    values ('🛏️', array['🧸','📦','👕','🧺','🛏️'], 'Kamer opruimen', 50, 10, 1) returning id into v;
  insert into klusjes.voor_kind select v, user_id from toegang.profielen where rol = 'kind';
  insert into klusjes.klussen(icoon, stappen, naam, zakgeld_cent, speeltijd_min, volgorde)
    values ('🧽', array['🍽️','💧','🧽','🧻'], 'Afwassen', 50, 10, 2) returning id into v;
  insert into klusjes.voor_kind select v, user_id from toegang.profielen where rol = 'kind';
  insert into klusjes.klussen(icoon, stappen, naam, zakgeld_cent, speeltijd_min, volgorde)
    values ('🍽️', array['🍽️','🍴','🥛','🧽'], 'Tafel afruimen', 20, 5, 3) returning id into v;
  insert into klusjes.voor_kind select v, user_id from toegang.profielen where rol = 'kind';
end $$;
