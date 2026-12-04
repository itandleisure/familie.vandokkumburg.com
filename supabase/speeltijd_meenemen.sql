-- Verdiende speeltijd (vol stickerboek en goede antwoorden in Leren) die gisteren niet is opgespeeld,
-- gaat mee naar vandaag als 'mee_min'. Gewone dagminuten en minuten van ouders gaan niet mee.
-- Speeltijd gaat eerst van de gewone dagminuten af, daarna van het verdiende deel.
-- Alleen van gisteren naar vandaag (niet verder door). Mag vaker gedraaid worden; verwijdert niets.

create or replace function speeltijd.stand(p_user uuid, p_datum date) returns jsonb
language sql stable security definer set search_path='' as $$
  with g as (
    select least(coalesce(i.max_extra_min, 45),
             floor(coalesce(y.goed, 0)::numeric / greatest(1, coalesce(i.goed_per_beloning, 10)))::int * coalesce(i.min_per_beloning, 0)
             + coalesce(y.bonus_min, 0)) as verdiend,
           greatest(0, (coalesce(y.dag_min_vandaag, i.dag_min, 30)
             + least(coalesce(i.max_extra_min, 45),
                 floor(coalesce(y.goed, 0)::numeric / greatest(1, coalesce(i.goed_per_beloning, 10)))::int * coalesce(i.min_per_beloning, 0)
                 + coalesce(y.bonus_min, 0))
             + coalesce(y.extra_min, 0)) * 60 - coalesce(y.gebruikt_sec, 0)) as rest_sec
    from (select p_user uid) x
    left join speeltijd.instellingen i on i.user_id = x.uid
    left join speeltijd.dagen y on y.user_id = x.uid and y.datum = p_datum - 1
  )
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
    'mee_min', greatest(0, least(g.verdiend, floor(g.rest_sec / 60.0)::int))
  )
  from (select p_user uid) x
  cross join g
  left join toegang.profielen p on p.user_id = x.uid
  left join speeltijd.instellingen i on i.user_id = x.uid
  left join speeltijd.dagen d on d.user_id = x.uid and d.datum = p_datum
$$;
revoke all on function speeltijd.stand(uuid, date) from public, anon, authenticated;
