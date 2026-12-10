-- Systemisch werk ("Innerlijke reis"): persoonlijke tegel voor familieopstellingen en systemisch werk.
-- Inzicht van de dag, Luisteren en kijken (eigen links), Reflectie (vraag van de dag met eigen aantekening)
-- en korte ingesproken oefeningen. Alleen zichtbaar met het vinkje Innerlijke reis bij "Wie mag waarbij?".
-- Alles is per account: links en aantekeningen zijn alleen van jezelf, ook een andere ouder ziet ze niet.
-- Alles staat in schema systemisch (niet in de API). De app praat via functies in public.
-- Mag vaker gedraaid worden.

-- 1. Onderdeel bij "Wie mag waarbij?" (zonder andere onderdelen weg te halen)
alter table toegang.app_rechten drop constraint if exists app_rechten_app_check;
alter table toegang.app_rechten add constraint app_rechten_app_check check (app in (
  'gezin', 'games', 'leren', 'eten', 'luisteren', 'filmpjes', 'fotoalbum', 'uitjeskaart', 'klusjes', 'systemisch'));

-- 2. Tabellen
create schema if not exists systemisch;
revoke all on schema systemisch from public, anon, authenticated;

create table if not exists systemisch.links (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  titel text not null check (char_length(titel) between 1 and 200),
  url text not null check (url ~ '^https://' and char_length(url) <= 1000),
  soort text not null default 'link' check (soort in ('youtube', 'spotify', 'podcast', 'link')),
  notitie text check (char_length(notitie) <= 1000),
  gezien boolean not null default false,
  gemaakt timestamptz not null default now()
);
create index if not exists links_user on systemisch.links(user_id, gemaakt desc);

create table if not exists systemisch.reflecties (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  datum date not null,
  vraag text not null check (char_length(vraag) <= 500),
  tekst text not null check (char_length(tekst) <= 10000),
  bijgewerkt timestamptz not null default now(),
  primary key (user_id, datum)
);

alter table systemisch.links enable row level security;
alter table systemisch.reflecties enable row level security;
revoke all on all tables in schema systemisch from public, anon, authenticated;

-- 3. Functies (alleen met het vinkje, alleen eigen gegevens)
create or replace function systemisch.mag() returns boolean
language sql stable security definer set search_path='' as $$
  select (select auth.uid()) is not null
    and exists (select 1 from toegang.app_rechten r where r.user_id = (select auth.uid()) and r.app = 'systemisch')
$$;

create or replace function public.systemisch_mijn() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if not systemisch.mag() then raise exception 'Geen toegang' using errcode = '42501'; end if;
  return jsonb_build_object(
    'links', coalesce((select jsonb_agg(jsonb_build_object('id', l.id, 'titel', l.titel, 'url', l.url, 'soort', l.soort,
        'notitie', l.notitie, 'gezien', l.gezien) order by l.gezien, l.gemaakt desc)
      from systemisch.links l where l.user_id = (select auth.uid())), '[]'::jsonb),
    'reflecties', coalesce((select jsonb_agg(jsonb_build_object('datum', r.datum, 'vraag', r.vraag, 'tekst', r.tekst) order by r.datum desc)
      from systemisch.reflecties r where r.user_id = (select auth.uid())), '[]'::jsonb)
  );
end $$;

create or replace function public.systemisch_link_zet(p_id uuid, p_titel text, p_url text, p_soort text, p_notitie text, p_gezien boolean)
returns uuid language plpgsql security definer set search_path='' as $$
declare v uuid;
begin
  if not systemisch.mag() then raise exception 'Geen toegang' using errcode = '42501'; end if;
  if p_id is null then
    insert into systemisch.links(user_id, titel, url, soort, notitie, gezien)
      values ((select auth.uid()), trim(p_titel), trim(p_url), coalesce(p_soort, 'link'), nullif(trim(p_notitie), ''), coalesce(p_gezien, false))
      returning id into v;
  else
    update systemisch.links set titel = trim(p_titel), url = trim(p_url), soort = coalesce(p_soort, 'link'),
      notitie = nullif(trim(p_notitie), ''), gezien = coalesce(p_gezien, false)
      where id = p_id and user_id = (select auth.uid()) returning id into v;
  end if;
  return v;
end $$;

create or replace function public.systemisch_link_weg(p_id uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
  if not systemisch.mag() then raise exception 'Geen toegang' using errcode = '42501'; end if;
  delete from systemisch.links where id = p_id and user_id = (select auth.uid());
end $$;

-- Lege tekst = aantekening van die dag weghalen
create or replace function public.systemisch_reflectie_zet(p_datum date, p_vraag text, p_tekst text) returns void
language plpgsql security definer set search_path='' as $$
begin
  if not systemisch.mag() then raise exception 'Geen toegang' using errcode = '42501'; end if;
  if coalesce(trim(p_tekst), '') = '' then
    delete from systemisch.reflecties where user_id = (select auth.uid()) and datum = p_datum;
  else
    insert into systemisch.reflecties(user_id, datum, vraag, tekst) values ((select auth.uid()), p_datum, p_vraag, p_tekst)
      on conflict (user_id, datum) do update set vraag = excluded.vraag, tekst = excluded.tekst, bijgewerkt = now();
  end if;
end $$;

revoke all on function systemisch.mag(), public.systemisch_mijn(), public.systemisch_link_zet(uuid, text, text, text, text, boolean),
  public.systemisch_link_weg(uuid), public.systemisch_reflectie_zet(date, text, text) from public, anon;
grant execute on function public.systemisch_mijn(), public.systemisch_link_zet(uuid, text, text, text, text, boolean),
  public.systemisch_link_weg(uuid), public.systemisch_reflectie_zet(date, text, text) to authenticated;

-- 4. Alleen Frans krijgt het vinkje (later aan of uit te zetten bij "Wie mag waarbij?")
insert into toegang.app_rechten(user_id, app)
  select p.user_id, 'systemisch' from toegang.profielen p where p.naam = 'Frans' and p.rol = 'ouder'
  on conflict do nothing;
