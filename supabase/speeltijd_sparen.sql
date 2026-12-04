-- Gespaarde tijd: verdiende speeltijd (vol stickerboek, goede antwoorden in Leren) die niet is opgespeeld,
-- blijft staan tot ze op is, ook meerdere dagen. Gewone dagminuten en minuten van ouders gaan niet mee.
-- Per dag gaan eerst de gewone dagminuten op, daarna de gespaarde en verdiende minuten.
-- 'mee_min' = gespaarde tijd aan het begin van p_datum. Vervangt speeltijd_meenemen.sql. Verwijdert niets.

create or replace function speeltijd.gespaard(p_user uuid, p_datum date) returns int
language sql stable security definer set search_path='' as $$
  with recursive
  i as (
    select coalesce(i.max_extra_min, 45) mx, greatest(1, coalesce(i.goed_per_beloning, 10)) per,
           coalesce(i.min_per_beloning, 0) mp, coalesce(i.dag_min, 30) dm
    from (select p_user uid) x left join speeltijd.instellingen i on i.user_id = x.uid
  ),
  r(datum, mee) as (
    select min(datum), 0 from speeltijd.dagen where user_id = p_user and datum < p_datum having min(datum) is not null
    union all
    select r.datum + 1,
           greatest(0, least(v.verd + r.mee,
             floor(((coalesce(y.dag_min_vandaag, i.dm) + v.verd + coalesce(y.extra_min, 0) + r.mee) * 60
                    - coalesce(y.gebruikt_sec, 0)) / 60.0)::int))
    from r
    cross join i
    left join speeltijd.dagen y on y.user_id = p_user and y.datum = r.datum
    cross join lateral (select least(i.mx, floor(coalesce(y.goed, 0)::numeric / i.per)::int * i.mp + coalesce(y.bonus_min, 0)) verd) v
    where r.datum < p_datum
  )
  select coalesce((select mee from r where datum = p_datum), 0)
$$;
revoke all on function speeltijd.gespaard(uuid, date) from public, anon, authenticated;

create or replace function speeltijd.stand(p_user uuid, p_datum date) returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object(
    'beperkt', coalesce(p.rol = 'kind', false) and coalesce(i.aan, true),
    'datum', p_datum,
    'dag_min', coalesce(d.dag_min_vandaag, i.dag_min, 30),
    'dag_min_standaard', coalesce(i.dag_min, 30),
    'dag_min_vandaag', d.dag_min_vandaag,
    'goed_per_beloning', coalesce(i.goed_per_beloning, 10),
    'min_per_beloning', coalesce(i.min_per_beloning, 0),
    'max_extra_min', coalesce(i.max_extra_min, 45),
    'boek_min', coalesce(i.boek_min, 15),
    'gebruikt_sec', coalesce(d.gebruikt_sec, 0),
    'goed', coalesce(d.goed, 0),
    'extra_min', coalesce(d.extra_min, 0),
    'bonus_min', coalesce(d.bonus_min, 0),
    'mee_min', speeltijd.gespaard(p_user, p_datum)
  )
  from (select p_user uid) x
  left join toegang.profielen p on p.user_id = x.uid
  left join speeltijd.instellingen i on i.user_id = x.uid
  left join speeltijd.dagen d on d.user_id = x.uid and d.datum = p_datum
$$;
revoke all on function speeltijd.stand(uuid, date) from public, anon, authenticated;
