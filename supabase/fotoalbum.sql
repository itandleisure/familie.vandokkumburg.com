-- Fotoalbum: privé foto's van het gezin, alleen voor ingelogde familie met het vinkje Fotoalbum.
-- Ouders maken albums en uploaden foto's vanaf de iPhone (verkleind op het toestel, plus een klein voorbeeldplaatje).
-- Kinderen met het vinkje kunnen kijken. De tegel zie je pas als een ouder bij "Wie mag waarbij?" het vinkje aanzet.
-- Bestanden staan in de privé bucket 'fotoalbum' (pad: <album-id>/<foto-id>.jpg en <foto-id>_klein.jpg),
-- de gegevens in schema fotoalbum (niet in de API). De app praat via functies in public.
-- Mag vaker gedraaid worden (ook na een update: dan komt alleen het nieuwe erbij, zoals de omslagfoto).
-- Nieuw-bolletje: per persoon onthouden wanneer je een album voor het laatst open had (fotoalbum.gezien).

-- 1. Fotoalbum als onderdeel bij "Wie mag waarbij?" (bestaande onderdelen blijven staan, ook als er intussen nieuwe zijn bijgekomen)
do $$
declare v_apps text[];
begin
  -- de huidige lijst uit de controle halen: ARRAY['gezin'::text, ...] of '{gezin,...}'::text[]
  select coalesce(array_agg(distinct a), '{}') into v_apps
  from pg_constraint c, regexp_matches(pg_get_constraintdef(c.oid), '''([^'']+)''', 'g') m,
       unnest(case when m[1] like '{%' then m[1]::text[] else array[m[1]] end) a
  where c.conrelid = 'toegang.app_rechten'::regclass and c.conname = 'app_rechten_app_check';
  v_apps := array(select distinct a from unnest(v_apps || array['gezin', 'games', 'leren', 'filmpjes', 'fotoalbum']) a
                  union select distinct app from toegang.app_rechten);
  alter table toegang.app_rechten drop constraint if exists app_rechten_app_check;
  execute format('alter table toegang.app_rechten add constraint app_rechten_app_check check (app = any (%L::text[]))', v_apps);
end $$;

-- 2. Albums en foto's
create schema if not exists fotoalbum;
revoke all on schema fotoalbum from public, anon, authenticated;

create table if not exists fotoalbum.albums (
  id uuid primary key default gen_random_uuid(),
  naam text not null check (char_length(naam) between 1 and 80),
  door uuid references auth.users(id) on delete set null,
  gemaakt timestamptz not null default now()
);

create table if not exists fotoalbum.fotos (
  id uuid primary key,
  album_id uuid not null references fotoalbum.albums(id) on delete cascade,
  breed int not null check (breed between 1 and 10000),
  hoog int not null check (hoog between 1 and 10000),
  genomen timestamptz,                         -- datum uit de foto zelf, als die er is
  door uuid references auth.users(id) on delete set null,
  gemaakt timestamptz not null default now()
);
create index if not exists fotos_album_idx on fotoalbum.fotos(album_id, genomen);
-- Omslagfoto die een ouder zelf kiest (leeg = de nieuwste foto)
alter table fotoalbum.albums add column if not exists omslag uuid references fotoalbum.fotos(id) on delete set null;
-- Naam of onderschrift per foto (optioneel), bijv. "Eerste schooldag"
alter table fotoalbum.fotos add column if not exists naam text check (char_length(naam) <= 120);
-- Video's: extensie van het videobestand (mp4, mov of webm; leeg = foto) en de duur in seconden.
-- Bij een video staat naast <id>.mp4 ook <id>.jpg (eerste beeld) en <id>_klein.jpg in de bucket.
alter table fotoalbum.fotos add column if not exists video text check (video in ('mp4', 'mov', 'webm'));
alter table fotoalbum.fotos add column if not exists duur int check (duur between 0 and 86400);

-- Wanneer heeft iemand een album voor het laatst bekeken? Foto's die een ander daarna toevoegt zijn "nieuw".
-- Een album dat je nog nooit open had: alleen wat in de laatste 14 dagen is toegevoegd telt als nieuw.
create table if not exists fotoalbum.gezien (
  user_id uuid not null references auth.users(id) on delete cascade,
  album_id uuid not null references fotoalbum.albums(id) on delete cascade,
  tot timestamptz not null default now(),
  primary key (user_id, album_id)
);
create index if not exists fotos_gemaakt_idx on fotoalbum.fotos(gemaakt);

alter table fotoalbum.albums enable row level security;
alter table fotoalbum.gezien enable row level security;
alter table fotoalbum.fotos enable row level security;
revoke all on all tables in schema fotoalbum from public, anon, authenticated;

-- 3. Wie mag wat? Kijken: vinkje Fotoalbum. Uploaden en verwijderen: ouder met het vinkje.
create or replace function public.fotoalbum_beheer() returns boolean
language sql stable security definer set search_path='' as $$
  select public.mag_app('fotoalbum') and toegang.is_ouder()
$$;

-- Is deze foto nieuw voor mij? (door een ander toegevoegd na mijn laatste bezoek aan het album)
create or replace function fotoalbum.is_nieuw(p_album uuid, p_door uuid, p_gemaakt timestamptz) returns boolean
language sql stable security definer set search_path='' as $$
  select p_door is distinct from (select auth.uid())
    and p_gemaakt > coalesce((select g.tot from fotoalbum.gezien g where g.user_id = (select auth.uid()) and g.album_id = p_album),
                             now() - interval '14 days')
$$;
revoke all on function fotoalbum.is_nieuw(uuid, uuid, timestamptz) from public, anon, authenticated;

-- 4. Privé opslag (niet openbaar): JPEG en video, max 50 MB per bestand (het maximum van het gratis Supabase-abonnement)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('fotoalbum', 'fotoalbum', false, 52428800, array['image/jpeg', 'video/mp4', 'video/quicktime', 'video/webm'])
  on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "fotoalbum: familie kijkt" on storage.objects;
drop policy if exists "fotoalbum: ouder uploadt" on storage.objects;
drop policy if exists "fotoalbum: ouder verwijdert" on storage.objects;
create policy "fotoalbum: familie kijkt" on storage.objects for select to authenticated
  using (bucket_id = 'fotoalbum' and (select public.mag_app('fotoalbum')));
create policy "fotoalbum: ouder uploadt" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotoalbum' and (select public.fotoalbum_beheer()));
create policy "fotoalbum: ouder verwijdert" on storage.objects for delete to authenticated
  using (bucket_id = 'fotoalbum' and (select public.fotoalbum_beheer()));

-- 5. Functies voor de app
-- Alle albums, nieuwste eerst, met aantal foto's en een omslagfoto
create or replace function public.fotoalbum_albums() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if not public.mag_app('fotoalbum') then raise exception 'Je hebt geen toegang tot het fotoalbum' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object(
      'id', a.id, 'naam', a.naam, 'gemaakt', a.gemaakt,
      'aantal', (select count(*) from fotoalbum.fotos f where f.album_id = a.id),
      'videos', (select count(*) from fotoalbum.fotos f where f.album_id = a.id and f.video is not null),
      'nieuw', (select count(*) from fotoalbum.fotos f where f.album_id = a.id and fotoalbum.is_nieuw(a.id, f.door, f.gemaakt)),
      'omslag', coalesce(a.omslag, (select f.id from fotoalbum.fotos f where f.album_id = a.id order by f.genomen desc nulls last, f.gemaakt desc limit 1)),
      'omslag_gekozen', a.omslag is not null,
      'van', (select min(coalesce(f.genomen, f.gemaakt)) from fotoalbum.fotos f where f.album_id = a.id),
      'tot', (select max(coalesce(f.genomen, f.gemaakt)) from fotoalbum.fotos f where f.album_id = a.id),
      'laatst', greatest(a.gemaakt, (select max(f.gemaakt) from fotoalbum.fotos f where f.album_id = a.id))
    ) order by greatest(a.gemaakt, (select max(f.gemaakt) from fotoalbum.fotos f where f.album_id = a.id)) desc)
    from fotoalbum.albums a), '[]'::jsonb);
end $$;

-- De foto's van één album, op volgorde van wanneer ze genomen zijn
create or replace function public.fotoalbum_fotos(p_album uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if not public.mag_app('fotoalbum') then raise exception 'Je hebt geen toegang tot het fotoalbum' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'breed', f.breed, 'hoog', f.hoog, 'genomen', coalesce(f.genomen, f.gemaakt), 'naam', f.naam,
    'video', f.video, 'duur', f.duur, 'nieuw', fotoalbum.is_nieuw(f.album_id, f.door, f.gemaakt))
    order by coalesce(f.genomen, f.gemaakt), f.gemaakt) from fotoalbum.fotos f where f.album_id = p_album), '[]'::jsonb);
end $$;

-- Aantal nieuwe foto's en video's in alle albums samen, voor het bolletje op de tegel Fotoalbum (0 zonder vinkje)
create or replace function public.fotoalbum_nieuw() returns int
language plpgsql stable security definer set search_path='' as $$
begin
  if not public.mag_app('fotoalbum') then return 0; end if;
  return (select count(*) from fotoalbum.fotos f where f.gemaakt > now() - interval '1 year' and fotoalbum.is_nieuw(f.album_id, f.door, f.gemaakt));
end $$;

-- Album bekeken: vanaf nu is niets daarin meer nieuw voor mij
create or replace function public.fotoalbum_gezien(p_album uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
  if not public.mag_app('fotoalbum') then raise exception 'Je hebt geen toegang tot het fotoalbum' using errcode = '42501'; end if;
  insert into fotoalbum.gezien(user_id, album_id, tot) values ((select auth.uid()), p_album, now())
    on conflict (user_id, album_id) do update set tot = now();
end $$;

create or replace function public.fotoalbum_album_maak(p_naam text) returns uuid
language plpgsql security definer set search_path='' as $$
declare v_id uuid;
begin
  if not public.fotoalbum_beheer() then raise exception 'Alleen een ouder mag albums maken' using errcode = '42501'; end if;
  if char_length(coalesce(trim(p_naam), '')) = 0 then raise exception 'Geef het album een naam'; end if;
  insert into fotoalbum.albums(naam, door) values (left(trim(p_naam), 80), (select auth.uid())) returning id into v_id;
  return v_id;
end $$;

create or replace function public.fotoalbum_album_naam(p_album uuid, p_naam text) returns void
language plpgsql security definer set search_path='' as $$
begin
  if not public.fotoalbum_beheer() then raise exception 'Alleen een ouder mag albums aanpassen' using errcode = '42501'; end if;
  if char_length(coalesce(trim(p_naam), '')) = 0 then raise exception 'Geef het album een naam'; end if;
  update fotoalbum.albums set naam = left(trim(p_naam), 80) where id = p_album;
end $$;

-- Omslagfoto van een album kiezen (null = weer automatisch de nieuwste)
create or replace function public.fotoalbum_omslag(p_album uuid, p_foto uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
  if not public.fotoalbum_beheer() then raise exception 'Alleen een ouder mag de omslagfoto kiezen' using errcode = '42501'; end if;
  if p_foto is not null and not exists (select 1 from fotoalbum.fotos where id = p_foto and album_id = p_album) then
    raise exception 'Die foto zit niet in dit album';
  end if;
  update fotoalbum.albums set omslag = p_foto where id = p_album;
end $$;

-- Na het uploaden van de bestanden: foto of video vastleggen in het album (p_video = extensie, leeg = foto)
drop function if exists public.fotoalbum_foto_erbij(uuid, uuid, int, int, timestamptz);
create or replace function public.fotoalbum_foto_erbij(p_album uuid, p_id uuid, p_breed int, p_hoog int, p_genomen timestamptz,
  p_video text default null, p_duur int default null) returns void
language plpgsql security definer set search_path='' as $$
begin
  if not public.fotoalbum_beheer() then raise exception 'Alleen een ouder mag foto''s toevoegen' using errcode = '42501'; end if;
  insert into fotoalbum.fotos(id, album_id, breed, hoog, genomen, door, video, duur)
    values (p_id, p_album, p_breed, p_hoog, case when p_genomen between '1990-01-01' and now() + interval '1 day' then p_genomen end, (select auth.uid()),
      nullif(p_video, ''), p_duur);
end $$;

-- Naam en datum van een foto aanpassen (datum hoeft niet precies: de app zet hem op de gekozen maand)
create or replace function public.fotoalbum_foto_info(p_id uuid, p_naam text, p_genomen timestamptz) returns void
language plpgsql security definer set search_path='' as $$
begin
  if not public.fotoalbum_beheer() then raise exception 'Alleen een ouder mag foto''s aanpassen' using errcode = '42501'; end if;
  update fotoalbum.fotos set naam = nullif(left(trim(coalesce(p_naam, '')), 120), ''),
    genomen = case when p_genomen between '1900-01-01' and now() + interval '1 day' then p_genomen else genomen end
  where id = p_id;
end $$;

-- Verwijderen: de app haalt daarna zelf de bestanden uit de opslag
create or replace function public.fotoalbum_foto_weg(p_id uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
  if not public.fotoalbum_beheer() then raise exception 'Alleen een ouder mag foto''s verwijderen' using errcode = '42501'; end if;
  delete from fotoalbum.fotos where id = p_id;
end $$;

-- Geeft de foto-id's terug, zodat de app de bestanden kan opruimen
create or replace function public.fotoalbum_album_weg(p_album uuid) returns uuid[]
language plpgsql security definer set search_path='' as $$
declare v uuid[];
begin
  if not public.fotoalbum_beheer() then raise exception 'Alleen een ouder mag albums verwijderen' using errcode = '42501'; end if;
  select coalesce(array_agg(id), '{}') into v from fotoalbum.fotos where album_id = p_album;
  delete from fotoalbum.albums where id = p_album;
  return v;
end $$;

revoke all on function public.fotoalbum_beheer(), public.fotoalbum_albums(), public.fotoalbum_fotos(uuid), public.fotoalbum_album_maak(text),
  public.fotoalbum_album_naam(uuid, text), public.fotoalbum_omslag(uuid, uuid), public.fotoalbum_foto_erbij(uuid, uuid, int, int, timestamptz, text, int),
  public.fotoalbum_foto_weg(uuid), public.fotoalbum_album_weg(uuid), public.fotoalbum_foto_info(uuid, text, timestamptz),
  public.fotoalbum_nieuw(), public.fotoalbum_gezien(uuid) from public, anon;
grant execute on function public.fotoalbum_beheer(), public.fotoalbum_albums(), public.fotoalbum_fotos(uuid), public.fotoalbum_album_maak(text),
  public.fotoalbum_album_naam(uuid, text), public.fotoalbum_omslag(uuid, uuid), public.fotoalbum_foto_erbij(uuid, uuid, int, int, timestamptz, text, int),
  public.fotoalbum_foto_weg(uuid), public.fotoalbum_album_weg(uuid), public.fotoalbum_foto_info(uuid, text, timestamptz),
  public.fotoalbum_nieuw(), public.fotoalbum_gezien(uuid) to authenticated;
