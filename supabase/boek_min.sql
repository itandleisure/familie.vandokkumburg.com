-- Minuten extra speeltijd voor een vol stickerboek in Leren, per kind in te stellen in Beheer (stapjes van 5).
-- Mag vaker gedraaid worden.
alter table speeltijd.instellingen add column if not exists boek_min int not null default 15 check (boek_min between 0 and 60);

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
    'bonus_min', coalesce(d.bonus_min, 0)
  )
  from (select p_user uid) x
  left join toegang.profielen p on p.user_id = x.uid
  left join speeltijd.instellingen i on i.user_id = x.uid
  left join speeltijd.dagen d on d.user_id = x.uid and d.datum = p_datum
$$;
revoke all on function speeltijd.stand(uuid, date) from public, anon, authenticated;

drop function if exists public.speeltijd_zet(uuid, boolean, int, int, int, int);
create or replace function public.speeltijd_zet(p_user uuid, p_aan boolean, p_dag_min int, p_goed_per_beloning int, p_min_per_beloning int, p_max_extra_min int, p_boek_min int default null)
returns jsonb language plpgsql security definer set search_path='' as $$
begin
  if not toegang.is_ouder() then raise exception 'Alleen een ouder mag dit aanpassen' using errcode='42501'; end if;
  insert into speeltijd.instellingen(user_id, aan, dag_min, goed_per_beloning, min_per_beloning, max_extra_min, boek_min)
    values (p_user, p_aan, p_dag_min, p_goed_per_beloning, p_min_per_beloning, p_max_extra_min, coalesce(p_boek_min, 15))
    on conflict (user_id) do update set aan=excluded.aan, dag_min=excluded.dag_min, goed_per_beloning=excluded.goed_per_beloning,
      min_per_beloning=excluded.min_per_beloning, max_extra_min=excluded.max_extra_min,
      boek_min=coalesce(p_boek_min, speeltijd.instellingen.boek_min);
  return speeltijd.stand(p_user, speeltijd.vandaag());
end $$;
revoke all on function public.speeltijd_zet(uuid, boolean, int, int, int, int, int) from public, anon;
grant execute on function public.speeltijd_zet(uuid, boolean, int, int, int, int, int) to authenticated;

