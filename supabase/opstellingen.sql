-- Innerlijke reis · Mijn opstellingen: een opstelling bewaren met de ingesproken opname, je vraag,
-- de zin die bleef hangen, eigen aantekeningen en later een terugblik ("hoe is het nu?").
-- Strikt privé: alles is van het account dat het bewaart. Ook een andere ouder (ook met het vinkje
-- Innerlijke reis) of een kind ziet het niet. Alleen de Supabase-beheerder kan via het dashboard bij de bestanden.
-- Draai eerst supabase/systemisch.sql (schema systemisch en het vinkje). Mag vaker gedraaid worden.

-- 1. Tabel
create table if not exists systemisch.opstellingen (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  datum date not null default current_date,
  titel text not null check (char_length(titel) between 1 and 200),
  vraag text check (char_length(vraag) <= 2000),
  zin text check (char_length(zin) <= 2000),
  notitie text check (char_length(notitie) <= 20000),
  opname text check (char_length(opname) <= 300),   -- pad in bucket 'opstellingen': <user_id>/<id>.<ext>
  terugblik text check (char_length(terugblik) <= 20000),
  terugblik_op date,
  gemaakt timestamptz not null default now(),
  bijgewerkt timestamptz not null default now()
);
create index if not exists opstellingen_user on systemisch.opstellingen(user_id, datum desc);
alter table systemisch.opstellingen enable row level security;
revoke all on systemisch.opstellingen from public, anon, authenticated;

-- 2. Privé opslag voor de opnames: niet openbaar, max 50 MB per bestand (maximum van het gratis abonnement).
--    Elk bestand staat in een map met de user_id als naam; alleen dat account kan erbij, en alleen met het vinkje.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('opstellingen', 'opstellingen', false, 52428800,
    array['audio/mpeg', 'audio/mp3', 'audio/mp4', 'audio/x-m4a', 'audio/m4a', 'audio/aac', 'audio/wav', 'audio/x-wav',
          'audio/webm', 'audio/ogg', 'audio/3gpp', 'audio/amr'])
  on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "opstellingen: eigen opname lezen" on storage.objects;
drop policy if exists "opstellingen: eigen opname uploaden" on storage.objects;
drop policy if exists "opstellingen: eigen opname vervangen" on storage.objects;
drop policy if exists "opstellingen: eigen opname weghalen" on storage.objects;
create policy "opstellingen: eigen opname lezen" on storage.objects for select to authenticated
  using (bucket_id = 'opstellingen' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.mag_app('systemisch')));
create policy "opstellingen: eigen opname uploaden" on storage.objects for insert to authenticated
  with check (bucket_id = 'opstellingen' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.mag_app('systemisch')));
create policy "opstellingen: eigen opname vervangen" on storage.objects for update to authenticated
  using (bucket_id = 'opstellingen' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.mag_app('systemisch')))
  with check (bucket_id = 'opstellingen' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.mag_app('systemisch')));
create policy "opstellingen: eigen opname weghalen" on storage.objects for delete to authenticated
  using (bucket_id = 'opstellingen' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.mag_app('systemisch')));

-- 3. Functies voor de app (alleen met het vinkje, alleen eigen gegevens)
create or replace function public.systemisch_opstellingen() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if not systemisch.mag() then raise exception 'Geen toegang' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', o.id, 'datum', o.datum, 'titel', o.titel, 'vraag', o.vraag,
      'zin', o.zin, 'notitie', o.notitie, 'opname', o.opname, 'terugblik', o.terugblik, 'terugblik_op', o.terugblik_op)
      order by o.datum desc, o.gemaakt desc)
    from systemisch.opstellingen o where o.user_id = (select auth.uid())), '[]'::jsonb);
end $$;

-- p_id leeg = nieuw (p_nieuw_id mag dan een vooraf gekozen id zijn, zodat de opname al onder dat id kan staan)
create or replace function public.systemisch_opstelling_zet(p_id uuid, p_nieuw_id uuid, p_datum date, p_titel text, p_vraag text,
  p_zin text, p_notitie text, p_opname text, p_terugblik text)
returns uuid language plpgsql security definer set search_path='' as $$
declare v uuid; uid text := (select auth.uid())::text;
begin
  if not systemisch.mag() then raise exception 'Geen toegang' using errcode = '42501'; end if;
  if p_opname is not null and split_part(p_opname, '/', 1) <> uid then raise exception 'Ongeldige opname' using errcode = '22023'; end if;
  if p_id is null then
    insert into systemisch.opstellingen(id, user_id, datum, titel, vraag, zin, notitie, opname, terugblik, terugblik_op)
      values (coalesce(p_nieuw_id, gen_random_uuid()), (select auth.uid()), coalesce(p_datum, current_date), trim(p_titel),
        nullif(trim(p_vraag), ''), nullif(trim(p_zin), ''), nullif(trim(p_notitie), ''), p_opname,
        nullif(trim(p_terugblik), ''), case when nullif(trim(p_terugblik), '') is not null then current_date end)
      returning id into v;
  else
    update systemisch.opstellingen o set datum = coalesce(p_datum, o.datum), titel = trim(p_titel), vraag = nullif(trim(p_vraag), ''),
      zin = nullif(trim(p_zin), ''), notitie = nullif(trim(p_notitie), ''), opname = p_opname,
      terugblik_op = case when nullif(trim(p_terugblik), '') is null then null
                          when coalesce(o.terugblik, '') <> trim(p_terugblik) then current_date else o.terugblik_op end,
      terugblik = nullif(trim(p_terugblik), ''), bijgewerkt = now()
      where o.id = p_id and o.user_id = (select auth.uid()) returning o.id into v;
  end if;
  return v;
end $$;

-- Haalt de opstelling weg en geeft het pad van de opname terug; de app haalt dat bestand daarna uit de opslag.
create or replace function public.systemisch_opstelling_weg(p_id uuid) returns text
language plpgsql security definer set search_path='' as $$
declare v text;
begin
  if not systemisch.mag() then raise exception 'Geen toegang' using errcode = '42501'; end if;
  delete from systemisch.opstellingen where id = p_id and user_id = (select auth.uid()) returning opname into v;
  return v;
end $$;

revoke all on function public.systemisch_opstellingen(), public.systemisch_opstelling_zet(uuid, uuid, date, text, text, text, text, text, text),
  public.systemisch_opstelling_weg(uuid) from public, anon;
grant execute on function public.systemisch_opstellingen(), public.systemisch_opstelling_zet(uuid, uuid, date, text, text, text, text, text, text),
  public.systemisch_opstelling_weg(uuid) to authenticated;
