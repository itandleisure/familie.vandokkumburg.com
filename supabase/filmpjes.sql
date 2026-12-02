-- Filmpjes: kinderen kijken alleen YouTube-filmpjes van kanalen en losse video's die een ouder heeft goedgekeurd.
-- Per kanaal/video kies je voor welke accounts het is (kinderen én ouders). De tegel Filmpjes zie je pas als een ouder
-- bij "Wie mag waarbij?" het vinkje Filmpjes aanzet. Kijktijd gaat van het speeltijdtegoed af (speeltijd.sql).
-- Alles staat in schema filmpjes (niet in de API). De apps praten via functies in public.
-- Mag vaker gedraaid worden.

-- 1. Filmpjes als onderdeel bij "Wie mag waarbij?"
alter table toegang.app_rechten drop constraint if exists app_rechten_app_check;
alter table toegang.app_rechten add constraint app_rechten_app_check check (app in ('gezin', 'games', 'leren', 'filmpjes'));

-- 2. Goedgekeurde kanalen en video's
create schema if not exists filmpjes;
revoke all on schema filmpjes from public, anon, authenticated;

create table if not exists filmpjes.bronnen (
  id uuid primary key default gen_random_uuid(),
  soort text not null check (soort in ('kanaal', 'video')),
  yt_id text not null check (yt_id ~ '^[A-Za-z0-9_-]{6,40}$'), -- kanaal-id (UC...) of video-id
  naam text not null check (char_length(naam) <= 200),            -- kanaalnaam of titel van het filmpje
  kanaal text check (char_length(kanaal) <= 200),                  -- bij een losse video: van welk kanaal
  plaatje text check (plaatje ~ '^https://'),
  gemaakt timestamptz not null default now(),
  unique (soort, yt_id)
);

create table if not exists filmpjes.voor_kind (
  bron_id uuid not null references filmpjes.bronnen(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  primary key (bron_id, user_id)
);

alter table filmpjes.bronnen enable row level security;
alter table filmpjes.voor_kind enable row level security;
revoke all on all tables in schema filmpjes from public, anon, authenticated;

-- Wat mag ik zien? Alleen wat voor jouw account is aangevinkt (en alleen met het vinkje Filmpjes). Geldt ook voor ouders.
create or replace function public.filmpjes_mijn() returns jsonb
language sql stable security definer set search_path='' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', b.id, 'soort', b.soort, 'yt_id', b.yt_id, 'naam', b.naam, 'kanaal', b.kanaal, 'plaatje', b.plaatje) order by b.naam), '[]'::jsonb)
  from filmpjes.bronnen b
  where (select auth.uid()) is not null
    and exists (select 1 from toegang.app_rechten r where r.user_id = (select auth.uid()) and r.app = 'filmpjes')
    and exists (select 1 from filmpjes.voor_kind k where k.bron_id = b.id and k.user_id = (select auth.uid()))
$$;

-- Beheer: alle kanalen/video's met de accounts erbij, plus de lijst accounts (eerst kinderen, dan ouders)
create or replace function public.filmpjes_overzicht() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if not toegang.is_ouder() then raise exception 'Alleen een ouder mag dit zien' using errcode = '42501'; end if;
  return jsonb_build_object(
    'kinderen', coalesce((select jsonb_agg(jsonb_build_object('user_id', p.user_id, 'naam', p.naam, 'rol', p.rol,
        'mag', exists (select 1 from toegang.app_rechten r where r.user_id = p.user_id and r.app = 'filmpjes')) order by p.rol = 'ouder', p.naam)
      from toegang.profielen p where p.rol in ('kind', 'ouder')), '[]'::jsonb),
    'bronnen', coalesce((select jsonb_agg(jsonb_build_object('id', b.id, 'soort', b.soort, 'yt_id', b.yt_id, 'naam', b.naam, 'kanaal', b.kanaal, 'plaatje', b.plaatje,
        'kinderen', coalesce((select jsonb_agg(k.user_id) from filmpjes.voor_kind k where k.bron_id = b.id), '[]'::jsonb)) order by b.gemaakt desc)
      from filmpjes.bronnen b), '[]'::jsonb)
  );
end $$;

-- Toevoegen (of bijwerken als het kanaal/de video er al is) en meteen de kinderen zetten
create or replace function public.filmpjes_toevoegen(p_soort text, p_yt_id text, p_naam text, p_kanaal text, p_plaatje text, p_kinderen uuid[])
returns uuid language plpgsql security definer set search_path='' as $$
declare v_id uuid;
begin
  if not toegang.is_ouder() then raise exception 'Alleen een ouder mag filmpjes goedkeuren' using errcode = '42501'; end if;
  insert into filmpjes.bronnen(soort, yt_id, naam, kanaal, plaatje)
    values (p_soort, p_yt_id, left(coalesce(nullif(trim(p_naam), ''), p_yt_id), 200), left(nullif(trim(p_kanaal), ''), 200), nullif(p_plaatje, ''))
    on conflict (soort, yt_id) do update set naam = excluded.naam, kanaal = excluded.kanaal, plaatje = coalesce(excluded.plaatje, filmpjes.bronnen.plaatje)
    returning id into v_id;
  perform public.filmpjes_kinderen(v_id, p_kinderen);
  return v_id;
end $$;

create or replace function public.filmpjes_kinderen(p_bron uuid, p_kinderen uuid[])
returns void language plpgsql security definer set search_path='' as $$
begin
  if not toegang.is_ouder() then raise exception 'Alleen een ouder mag filmpjes goedkeuren' using errcode = '42501'; end if;
  delete from filmpjes.voor_kind where bron_id = p_bron and not (user_id = any(coalesce(p_kinderen, '{}')));
  insert into filmpjes.voor_kind(bron_id, user_id)
    select p_bron, k from unnest(coalesce(p_kinderen, '{}')) k
    where exists (select 1 from toegang.profielen p where p.user_id = k and p.rol in ('kind', 'ouder'))
    on conflict do nothing;
end $$;

create or replace function public.filmpjes_verwijder(p_bron uuid)
returns void language plpgsql security definer set search_path='' as $$
begin
  if not toegang.is_ouder() then raise exception 'Alleen een ouder mag filmpjes verwijderen' using errcode = '42501'; end if;
  delete from filmpjes.bronnen where id = p_bron;
end $$;

revoke all on function public.filmpjes_mijn(), public.filmpjes_overzicht(), public.filmpjes_toevoegen(text, text, text, text, text, uuid[]),
  public.filmpjes_kinderen(uuid, uuid[]), public.filmpjes_verwijder(uuid) from public, anon;
grant execute on function public.filmpjes_mijn(), public.filmpjes_overzicht(), public.filmpjes_toevoegen(text, text, text, text, text, uuid[]),
  public.filmpjes_kinderen(uuid, uuid[]), public.filmpjes_verwijder(uuid) to authenticated;
