-- Rooster voor speeltijd: per kind een schooldag- en een vrije-dag-instelling (weekend, vakantie, studiedag).
-- Per kind staat welke weekdagen schooldagen zijn (standaard ma t/m vr). Een losse dag kan een ouder
-- als vrije dag of als schooldag aanwijzen (speeltijd.dagen.soort), bijv. een schoolvrije maandag.
--
-- Per soort dag:
--   dag_min        gewone speeltijd per dag
--   leer_min       leertijd: zoveel minuten eerst leren in Leren, daarna komt de gewone speeltijd vrij (0 = uit)
--   max_extra_min  hoeveel er per dag bij verdiend kan worden (stickerboek, goede antwoorden)
-- Verdiende, gespaarde en door ouders gegeven minuten zijn altijd te gebruiken, ook voor de leertijd af is.
-- 'Alleen vandaag' (dag_min_vandaag) gaat nog steeds voor alles.
--
-- Mag vaker gedraaid worden; verwijdert niets. Zonder instellingen blijft alles zoals het was.

alter table speeltijd.instellingen add column if not exists leer_min int not null default 0 check (leer_min between 0 and 240);
alter table speeltijd.instellingen add column if not exists vrij_dag_min int check (vrij_dag_min between 0 and 600);      -- null = zelfde als schooldag
alter table speeltijd.instellingen add column if not exists vrij_leer_min int not null default 0 check (vrij_leer_min between 0 and 240);
alter table speeltijd.instellingen add column if not exists vrij_max_extra_min int check (vrij_max_extra_min between 0 and 600); -- null = zelfde als schooldag
alter table speeltijd.instellingen add column if not exists schooldagen int[] not null default '{1,2,3,4,5}'; -- ISO: 1 = maandag … 7 = zondag

alter table speeltijd.dagen add column if not exists soort text check (soort in ('school', 'vrij'));  -- null = volgens rooster
alter table speeltijd.dagen add column if not exists geleerd_sec int not null default 0 check (geleerd_sec >= 0);

-- Welke soort dag is het voor dit kind? Een uitzondering gaat voor het weekrooster.
create or replace function speeltijd.dagsoort(p_user uuid, p_datum date) returns text
language sql stable security definer set search_path='' as $$
  select coalesce(
    (select d.soort from speeltijd.dagen d where d.user_id = p_user and d.datum = p_datum),
    case when extract(isodow from p_datum)::int = any(coalesce((select i.schooldagen from speeltijd.instellingen i where i.user_id = p_user), '{1,2,3,4,5}'))
         then 'school' else 'vrij' end)
$$;

-- De rooster-waarden voor één soort dag
create or replace function speeltijd.rooster(p_user uuid, p_soort text) returns jsonb
language sql stable security definer set search_path='' as $$
  select case when p_soort = 'vrij' then
      jsonb_build_object('dag_min', coalesce(i.vrij_dag_min, i.dag_min, 30), 'leer_min', coalesce(i.vrij_leer_min, 0),
                         'max_extra_min', coalesce(i.vrij_max_extra_min, i.max_extra_min, 45))
    else
      jsonb_build_object('dag_min', coalesce(i.dag_min, 30), 'leer_min', coalesce(i.leer_min, 0), 'max_extra_min', coalesce(i.max_extra_min, 45))
    end
  from (select p_user uid) x left join speeltijd.instellingen i on i.user_id = x.uid
$$;

-- Gespaarde tijd, nu met per dag de waarden uit het rooster
create or replace function speeltijd.gespaard(p_user uuid, p_datum date) returns int
language sql stable security definer set search_path='' as $$
  with recursive
  i as (
    select greatest(1, coalesce(i.goed_per_beloning, 10)) per, coalesce(i.min_per_beloning, 0) mp
    from (select p_user uid) x left join speeltijd.instellingen i on i.user_id = x.uid
  ),
  r(datum, mee) as (
    select min(datum), 0 from speeltijd.dagen where user_id = p_user and datum < p_datum having min(datum) is not null
    union all
    select r.datum + 1,
           greatest(0, least(v.verd + r.mee,
             floor(((coalesce(y.dag_min_vandaag, (ro.w->>'dag_min')::int) + v.verd + coalesce(y.extra_min, 0) + r.mee) * 60
                    - coalesce(y.gebruikt_sec, 0)) / 60.0)::int))
    from r
    cross join i
    left join speeltijd.dagen y on y.user_id = p_user and y.datum = r.datum
    cross join lateral (select speeltijd.rooster(p_user, speeltijd.dagsoort(p_user, r.datum)) w) ro
    cross join lateral (select least((ro.w->>'max_extra_min')::int, floor(coalesce(y.goed, 0)::numeric / i.per)::int * i.mp + coalesce(y.bonus_min, 0)) verd) v
    where r.datum < p_datum
  )
  select coalesce((select mee from r where datum = p_datum), 0)
$$;

create or replace function speeltijd.stand(p_user uuid, p_datum date) returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object(
    'beperkt', coalesce(p.rol = 'kind', false) and coalesce(i.aan, true),
    'datum', p_datum,
    'dagsoort', ds.soort,
    'dagsoort_uitzondering', d.soort,
    'dag_min', coalesce(d.dag_min_vandaag, (ro.w->>'dag_min')::int),
    'dag_min_standaard', (ro.w->>'dag_min')::int,
    'dag_min_vandaag', d.dag_min_vandaag,
    'leer_min', (ro.w->>'leer_min')::int,
    'geleerd_sec', coalesce(d.geleerd_sec, 0),
    'goed_per_beloning', coalesce(i.goed_per_beloning, 10),
    'min_per_beloning', coalesce(i.min_per_beloning, 0),
    'max_extra_min', (ro.w->>'max_extra_min')::int,
    'boek_min', coalesce(i.boek_min, 15),
    'gebruikt_sec', coalesce(d.gebruikt_sec, 0),
    'goed', coalesce(d.goed, 0),
    'extra_min', coalesce(d.extra_min, 0),
    'bonus_min', coalesce(d.bonus_min, 0),
    'mee_min', speeltijd.gespaard(p_user, p_datum),
    -- het hele rooster, zodat de tablet ook zonder internet de volgende dagen goed rekent
    'rooster', jsonb_build_object(
      'schooldagen', to_jsonb(coalesce(i.schooldagen, '{1,2,3,4,5}')),
      'school', speeltijd.rooster(p_user, 'school'),
      'vrij', speeltijd.rooster(p_user, 'vrij'),
      'uitzonderingen', coalesce((select jsonb_object_agg(u.datum, u.soort) from speeltijd.dagen u
                                   where u.user_id = p_user and u.soort is not null and u.datum between p_datum and p_datum + 30), '{}'))
  )
  from (select p_user uid) x
  left join toegang.profielen p on p.user_id = x.uid
  left join speeltijd.instellingen i on i.user_id = x.uid
  left join speeltijd.dagen d on d.user_id = x.uid and d.datum = p_datum
  cross join lateral (select speeltijd.dagsoort(p_user, p_datum) soort) ds
  cross join lateral (select speeltijd.rooster(p_user, ds.soort) w) ro
$$;

-- Sync: nu ook leertijd ('leer', in seconden)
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
        insert into speeltijd.dagen(user_id, datum, gebruikt_sec, goed, bonus_min, geleerd_sec)
          values (ik, d, least(greatest(coalesce((it->>'sec')::int, 0), 0), 86400), least(greatest(coalesce((it->>'goed')::int, 0), 0), 1000),
                  least(greatest(coalesce((it->>'bonus')::int, 0), 0), 60), least(greatest(coalesce((it->>'leer')::int, 0), 0), 86400))
          on conflict (user_id, datum) do update
            set gebruikt_sec = speeltijd.dagen.gebruikt_sec + excluded.gebruikt_sec,
                goed = speeltijd.dagen.goed + excluded.goed,
                bonus_min = least(600, speeltijd.dagen.bonus_min + excluded.bonus_min),
                geleerd_sec = least(86400, speeltijd.dagen.geleerd_sec + excluded.geleerd_sec);
      end loop;
    end if;
  end if;
  delete from speeltijd.pakketjes where ontvangen < now() - interval '30 days';
  return speeltijd.stand(ik, speeltijd.vandaag());
end $$;

-- Ouder: rooster van één kind opslaan.
-- p_rooster: {"schooldagen":[1,2,3,4,5], "school":{"dag_min":30,"leer_min":15,"max_extra_min":45}, "vrij":{...}}
create or replace function public.speeltijd_rooster_zet(p_user uuid, p_rooster jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  s jsonb := coalesce(p_rooster->'school', '{}');
  v jsonb := coalesce(p_rooster->'vrij', '{}');
  dagen int[];
begin
  if not toegang.is_ouder() then raise exception 'Alleen een ouder mag dit aanpassen' using errcode='42501'; end if;
  select coalesce(array_agg(distinct x::int order by x::int), '{}') into dagen
    from jsonb_array_elements_text(coalesce(p_rooster->'schooldagen', '[1,2,3,4,5]')) x where x::int between 1 and 7;
  insert into speeltijd.instellingen(user_id) values (p_user) on conflict do nothing;
  update speeltijd.instellingen set
    schooldagen = dagen,
    dag_min = coalesce((s->>'dag_min')::int, dag_min),
    leer_min = coalesce((s->>'leer_min')::int, leer_min),
    max_extra_min = coalesce((s->>'max_extra_min')::int, max_extra_min),
    vrij_dag_min = coalesce((v->>'dag_min')::int, vrij_dag_min),
    vrij_leer_min = coalesce((v->>'leer_min')::int, vrij_leer_min),
    vrij_max_extra_min = coalesce((v->>'max_extra_min')::int, vrij_max_extra_min)
  where user_id = p_user;
  return speeltijd.stand(p_user, speeltijd.vandaag());
end $$;

-- Ouder: een dag als vrije dag of schooldag aanwijzen voor één of meer kinderen. p_soort null = weer volgens rooster.
create or replace function public.speeltijd_dagsoort_zet(p_datum date, p_soort text, p_users uuid[]) returns void
language plpgsql security definer set search_path='' as $$
begin
  if not toegang.is_ouder() then raise exception 'Alleen een ouder mag dit aanpassen' using errcode='42501'; end if;
  if p_soort is not null and p_soort not in ('school', 'vrij') then raise exception 'Kies school of vrij'; end if;
  if p_datum < speeltijd.vandaag() - 7 or p_datum > speeltijd.vandaag() + 400 then raise exception 'Kies een datum binnen het komende jaar'; end if;
  insert into speeltijd.dagen(user_id, datum, soort)
    select u, p_datum, p_soort from unnest(p_users) u
    where exists (select 1 from toegang.profielen p where p.user_id = u and p.rol = 'kind')
    on conflict (user_id, datum) do update set soort = excluded.soort;
end $$;

-- Ouder: aangewezen dagen vanaf vandaag
create or replace function public.speeltijd_dagsoorten()
returns table(datum date, user_id uuid, naam text, soort text)
language plpgsql stable security definer set search_path='' as $$
begin
  if not toegang.is_ouder() then raise exception 'Alleen een ouder mag dit zien' using errcode='42501'; end if;
  return query
    select d.datum, d.user_id, p.naam, d.soort from speeltijd.dagen d join toegang.profielen p on p.user_id = d.user_id
    where d.soort is not null and d.datum >= speeltijd.vandaag() order by d.datum, p.naam;
end $$;

revoke all on function speeltijd.dagsoort(uuid, date), speeltijd.rooster(uuid, text), speeltijd.gespaard(uuid, date), speeltijd.stand(uuid, date)
  from public, anon, authenticated;
revoke all on function public.speeltijd_rooster_zet(uuid, jsonb), public.speeltijd_dagsoort_zet(date, text, uuid[]), public.speeltijd_dagsoorten() from public, anon;
grant execute on function public.speeltijd_rooster_zet(uuid, jsonb), public.speeltijd_dagsoort_zet(date, text, uuid[]), public.speeltijd_dagsoorten() to authenticated;
