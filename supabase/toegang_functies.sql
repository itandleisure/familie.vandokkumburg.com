-- Familieportaal (familie.vandokkumburg.com): functies in public zodat de apps
-- de toegang kunnen lezen en beheren zonder dat schema toegang in de API hoeft te staan.
-- Mag vaker gedraaid worden: het overschrijft of slaat over wat er al is.

create or replace function public.mijn_toegang()
returns jsonb language sql stable security definer set search_path='' as $$
  select jsonb_build_object(
    'naam', p.naam,
    'rol', p.rol,
    'apps', coalesce((select jsonb_agg(r.app order by r.app) from toegang.app_rechten r where r.user_id=(select auth.uid())), '[]'::jsonb)
  )
  from (select (select auth.uid()) uid) x
  left join toegang.profielen p on p.user_id=x.uid
  where x.uid is not null
$$;

create or replace function public.mag_app(p_app text)
returns boolean language sql stable security definer set search_path='' as $$
  select exists(select 1 from toegang.app_rechten where user_id=(select auth.uid()) and app=p_app)
$$;

create or replace function public.toegang_overzicht()
returns table(user_id uuid, email text, naam text, rol text, apps text[], laatst_ingelogd timestamptz)
language plpgsql stable security definer set search_path='' as $$
begin
  if not toegang.is_ouder() then raise exception 'Alleen een ouder mag dit zien' using errcode='42501'; end if;
  return query
    select u.id, u.email::text, p.naam, p.rol,
      coalesce(array(select r.app from toegang.app_rechten r where r.user_id=u.id order by r.app), '{}'),
      u.last_sign_in_at
    from auth.users u left join toegang.profielen p on p.user_id=u.id
    order by p.rol nulls last, p.naam nulls last, u.email;
end $$;

create or replace function public.toegang_zet(p_user uuid, p_naam text, p_rol text, p_apps text[])
returns void language plpgsql security definer set search_path='' as $$
begin
  if not toegang.is_ouder() then raise exception 'Alleen een ouder mag dit aanpassen' using errcode='42501'; end if;
  if p_user=(select auth.uid()) and p_rol<>'ouder' then raise exception 'Je kunt jezelf geen kind maken'; end if;
  if char_length(coalesce(trim(p_naam),''))=0 or char_length(p_naam)>40 then raise exception 'Vul een naam in (max 40 tekens)'; end if;
  insert into toegang.profielen(user_id,naam,rol) values(p_user,trim(p_naam),p_rol)
    on conflict (user_id) do update set naam=excluded.naam, rol=excluded.rol;
  delete from toegang.app_rechten where user_id=p_user and not (app = any(coalesce(p_apps,'{}')));
  insert into toegang.app_rechten(user_id,app) select p_user, a from unnest(coalesce(p_apps,'{}')) a
    on conflict do nothing;
end $$;

revoke all on function public.mijn_toegang(), public.mag_app(text), public.toegang_overzicht(), public.toegang_zet(uuid,text,text,text[]) from public, anon;
grant execute on function public.mijn_toegang(), public.mag_app(text), public.toegang_overzicht(), public.toegang_zet(uuid,text,text,text[]) to authenticated;

-- Startvulling: de bestaande inlogs worden ouder met toegang tot Gezin, Games en Leren.
insert into toegang.profielen(user_id,naam,rol)
  select u.id, coalesce((select f.name from public.family_members f where f.owner=u.id limit 1),'Ouder'), 'ouder' from auth.users u
  on conflict do nothing;
insert into toegang.app_rechten(user_id,app)
  select u.id, a from auth.users u cross join unnest(array['gezin','games','leren']) a
  on conflict do nothing;
