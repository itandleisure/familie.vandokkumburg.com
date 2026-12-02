-- Speeltijd: kinderen krijgen per dag een tegoed om te gamen en verdienen extra minuten met goede antwoorden in Leren.
-- Alles staat in schema speeltijd (niet in de API). De apps praten via functies in public.
-- De tablet houdt het tegoed ook offline bij en stuurt de verschillen later in één pakketje (speeltijd_sync).
-- Mag vaker gedraaid worden.

create schema if not exists speeltijd;
revoke all on schema speeltijd from public, anon, authenticated;

create table if not exists speeltijd.instellingen (
  user_id uuid primary key references auth.users(id) on delete cascade,
  aan boolean not null default true,                                           -- false = geen limiet voor dit kind
  dag_min int not null default 30 check (dag_min between 0 and 600),           -- gratis speeltijd per dag
  goed_per_beloning int not null default 10 check (goed_per_beloning between 1 and 100),
  min_per_beloning int not null default 0 check (min_per_beloning between 0 and 120),
  max_extra_min int not null default 45 check (max_extra_min between 0 and 600) -- maximaal te verdienen per dag
);

create table if not exists speeltijd.dagen (
  user_id uuid not null references auth.users(id) on delete cascade,
  datum date not null,
  gebruikt_sec int not null default 0 check (gebruikt_sec >= 0),
  goed int not null default 0 check (goed >= 0),        -- goede antwoorden in Leren (in één keer goed)
  extra_min int not null default 0,                      -- door een ouder bijgegeven (of afgetrokken)
  dag_min_vandaag int check (dag_min_vandaag between 0 and 900), -- alleen deze dag een andere speeltijd (null = standaard)
  primary key (user_id, datum)
);
alter table speeltijd.dagen add column if not exists dag_min_vandaag int check (dag_min_vandaag between 0 and 900);
-- bonusminuten uit Leren (vol stickerboek), los van de minuten per goed antwoord
alter table speeltijd.dagen add column if not exists bonus_min int not null default 0 check (bonus_min between 0 and 600);

-- Elk pakketje van de tablet heeft een eigen id, zodat een herhaalde verzending niet dubbel telt.
create table if not exists speeltijd.pakketjes (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  ontvangen timestamptz not null default now()
);

alter table speeltijd.instellingen enable row level security;
alter table speeltijd.dagen enable row level security;
alter table speeltijd.pakketjes enable row level security;
revoke all on all tables in schema speeltijd from public, anon, authenticated;

create or replace function speeltijd.vandaag() returns date language sql stable set search_path='' as $$
  select (now() at time zone 'Europe/Amsterdam')::date
$$;

-- De stand van één persoon op één dag, inclusief de instellingen. Basis voor de apps en Beheer.
create or replace function speeltijd.stand(p_user uuid, p_datum date) returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object(
    'beperkt', coalesce(p.rol = 'kind', false) and coalesce(i.aan, true),
    'datum', p_datum,
    'dag_min', coalesce(d.dag_min_vandaag, i.dag_min, 30),   -- wat vandaag geldt
    'dag_min_standaard', coalesce(i.dag_min, 30),
    'dag_min_vandaag', d.dag_min_vandaag,
    'goed_per_beloning', coalesce(i.goed_per_beloning, 10),
    'min_per_beloning', coalesce(i.min_per_beloning, 0),
    'max_extra_min', coalesce(i.max_extra_min, 45),
    'gebruikt_sec', coalesce(d.gebruikt_sec, 0),
    'goed', coalesce(d.goed, 0),
    'extra_min', coalesce(d.extra_min, 0),
    'bonus_min', coalesce(d.bonus_min, 0)
  )
  from (select p_user uid) x
  left join toegang.profielen p on p.user_id = x.uid
  left join speeltijd.instellingen i on i.user_id = x.uid
  left join speeltijd.dagen d on d.user_id = x.uid and d.datum = p_datum
$$;

-- Voor de apps: mijn stand van vandaag.
create or replace function public.speeltijd_stand() returns jsonb
language sql stable security definer set search_path='' as $$
  select speeltijd.stand((select auth.uid()), speeltijd.vandaag()) where (select auth.uid()) is not null
$$;

-- Voor de apps: verschillen sinds de vorige keer doorgeven, ook van dagen dat de tablet offline was.
-- p_items: [{"datum":"2026-12-01","sec":120,"goed":3}, ...]. Geeft de stand van vandaag terug.
create or replace function public.speeltijd_sync(p_pakket uuid, p_items jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  ik uuid := (select auth.uid());
  it jsonb;
  d date;
begin
  if ik is null then raise exception 'Niet ingelogd' using errcode='42501'; end if;
  if p_pakket is not null and jsonb_typeof(p_items) = 'array' and jsonb_array_length(p_items) between 1 and 14 then
    insert into speeltijd.pakketjes(id, user_id) values (p_pakket, ik) on conflict do nothing;
    if found then
      for it in select * from jsonb_array_elements(p_items) loop
        d := (it->>'datum')::date;
        -- alleen de afgelopen week, niet in de toekomst; per pakketje begrensd
        continue when d is null or d > speeltijd.vandaag() or d < speeltijd.vandaag() - 7;
        insert into speeltijd.dagen(user_id, datum, gebruikt_sec, goed, bonus_min)
          values (ik, d, least(greatest(coalesce((it->>'sec')::int, 0), 0), 86400), least(greatest(coalesce((it->>'goed')::int, 0), 0), 1000),
                  least(greatest(coalesce((it->>'bonus')::int, 0), 0), 60))
          on conflict (user_id, datum) do update
            set gebruikt_sec = speeltijd.dagen.gebruikt_sec + excluded.gebruikt_sec,
                goed = speeltijd.dagen.goed + excluded.goed,
                bonus_min = least(600, speeltijd.dagen.bonus_min + excluded.bonus_min);
      end loop;
    end if;
  end if;
  delete from speeltijd.pakketjes where ontvangen < now() - interval '30 days';
  return speeltijd.stand(ik, speeltijd.vandaag());
end $$;

-- Voor ouders: alle kinderen met instellingen en de stand van vandaag.
create or replace function public.speeltijd_overzicht()
returns table(user_id uuid, naam text, aan boolean, stand jsonb)
language plpgsql stable security definer set search_path='' as $$
begin
  if not toegang.is_ouder() then raise exception 'Alleen een ouder mag dit zien' using errcode='42501'; end if;
  return query
    select p.user_id, p.naam, coalesce(i.aan, true), speeltijd.stand(p.user_id, speeltijd.vandaag())
    from toegang.profielen p left join speeltijd.instellingen i on i.user_id = p.user_id
    where p.rol = 'kind' order by p.naam;
end $$;

create or replace function public.speeltijd_zet(p_user uuid, p_aan boolean, p_dag_min int, p_goed_per_beloning int, p_min_per_beloning int, p_max_extra_min int)
returns jsonb language plpgsql security definer set search_path='' as $$
begin
  if not toegang.is_ouder() then raise exception 'Alleen een ouder mag dit aanpassen' using errcode='42501'; end if;
  insert into speeltijd.instellingen(user_id, aan, dag_min, goed_per_beloning, min_per_beloning, max_extra_min)
    values (p_user, p_aan, p_dag_min, p_goed_per_beloning, p_min_per_beloning, p_max_extra_min)
    on conflict (user_id) do update set aan=excluded.aan, dag_min=excluded.dag_min, goed_per_beloning=excluded.goed_per_beloning,
      min_per_beloning=excluded.min_per_beloning, max_extra_min=excluded.max_extra_min;
  return speeltijd.stand(p_user, speeltijd.vandaag());
end $$;

-- Ouder geeft vandaag minuten bij (positief) of haalt ze eraf (negatief).
create or replace function public.speeltijd_extra(p_user uuid, p_min int)
returns jsonb language plpgsql security definer set search_path='' as $$
begin
  if not toegang.is_ouder() then raise exception 'Alleen een ouder mag dit aanpassen' using errcode='42501'; end if;
  if p_min not between -600 and 600 then raise exception 'Kies tussen -600 en 600 minuten'; end if;
  insert into speeltijd.dagen(user_id, datum, extra_min) values (p_user, speeltijd.vandaag(), p_min)
    on conflict (user_id, datum) do update set extra_min = speeltijd.dagen.extra_min + excluded.extra_min;
  return speeltijd.stand(p_user, speeltijd.vandaag());
end $$;

-- Ouder zet alleen voor vandaag een andere speeltijd per dag (bijv. 120 min); morgen geldt weer de standaard.
-- p_min null = vandaag weer de standaard.
create or replace function public.speeltijd_vandaag(p_user uuid, p_min int)
returns jsonb language plpgsql security definer set search_path='' as $$
begin
  if not toegang.is_ouder() then raise exception 'Alleen een ouder mag dit aanpassen' using errcode='42501'; end if;
  if p_min is not null and p_min not between 0 and 900 then raise exception 'Kies tussen 0 en 900 minuten'; end if;
  insert into speeltijd.dagen(user_id, datum, dag_min_vandaag) values (p_user, speeltijd.vandaag(), p_min)
    on conflict (user_id, datum) do update set dag_min_vandaag = excluded.dag_min_vandaag;
  return speeltijd.stand(p_user, speeltijd.vandaag());
end $$;

revoke all on function speeltijd.vandaag(), speeltijd.stand(uuid, date) from public, anon, authenticated;
revoke all on function public.speeltijd_stand(), public.speeltijd_sync(uuid, jsonb), public.speeltijd_overzicht(),
  public.speeltijd_zet(uuid, boolean, int, int, int, int), public.speeltijd_extra(uuid, int), public.speeltijd_vandaag(uuid, int) from public, anon;
grant execute on function public.speeltijd_stand(), public.speeltijd_sync(uuid, jsonb), public.speeltijd_overzicht(),
  public.speeltijd_zet(uuid, boolean, int, int, int, int), public.speeltijd_extra(uuid, int), public.speeltijd_vandaag(uuid, int) to authenticated;

-- Startwaarden: Zoë (4) verdient sneller dan Sven (9).
insert into speeltijd.instellingen(user_id, goed_per_beloning)
  select user_id, case when naam ilike 'zo%' then 5 else 10 end from toegang.profielen where rol = 'kind'
  on conflict do nothing;
