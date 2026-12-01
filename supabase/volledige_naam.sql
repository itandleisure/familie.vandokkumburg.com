-- Extra veld: volledige naam. "naam" blijft de roepnaam (voornaam) die de apps gebruiken.
-- Mag vaker gedraaid worden.
alter table toegang.profielen add column if not exists volledige_naam text check (volledige_naam is null or char_length(volledige_naam) <= 80);

create or replace function public.mijn_toegang()
returns jsonb language sql stable security definer set search_path='' as $$
  select jsonb_build_object(
    'naam', p.naam,
    'volledige_naam', p.volledige_naam,
    'rol', p.rol,
    'apps', coalesce((select jsonb_agg(r.app order by r.app) from toegang.app_rechten r where r.user_id=(select auth.uid())), '[]'::jsonb)
  )
  from (select (select auth.uid()) uid) x
  left join toegang.profielen p on p.user_id=x.uid
  where x.uid is not null
$$;

drop function if exists public.toegang_overzicht();
create function public.toegang_overzicht()
returns table(user_id uuid, email text, naam text, volledige_naam text, rol text, apps text[], laatst_ingelogd timestamptz)
language plpgsql stable security definer set search_path='' as $$
begin
  if not toegang.is_ouder() then raise exception 'Alleen een ouder mag dit zien' using errcode='42501'; end if;
  return query
    select u.id, u.email::text, p.naam, p.volledige_naam, p.rol,
      coalesce(array(select r.app from toegang.app_rechten r where r.user_id=u.id order by r.app), '{}'),
      u.last_sign_in_at
    from auth.users u left join toegang.profielen p on p.user_id=u.id
    order by p.rol nulls last, p.naam nulls last, u.email;
end $$;

drop function if exists public.toegang_zet(uuid,text,text,text[]);
create or replace function public.toegang_zet(p_user uuid, p_naam text, p_rol text, p_apps text[], p_volledige_naam text default null)
returns void language plpgsql security definer set search_path='' as $$
begin
  if not toegang.is_ouder() then raise exception 'Alleen een ouder mag dit aanpassen' using errcode='42501'; end if;
  if p_user=(select auth.uid()) and p_rol<>'ouder' then raise exception 'Je kunt jezelf geen kind maken'; end if;
  if char_length(coalesce(trim(p_naam),''))=0 or char_length(p_naam)>40 then raise exception 'Vul een roepnaam in (max 40 tekens)'; end if;
  insert into toegang.profielen(user_id,naam,rol,volledige_naam) values(p_user,trim(p_naam),p_rol,nullif(trim(p_volledige_naam),''))
    on conflict (user_id) do update set naam=excluded.naam, rol=excluded.rol, volledige_naam=excluded.volledige_naam;
  delete from toegang.app_rechten where user_id=p_user and not (app = any(coalesce(p_apps,'{}')));
  insert into toegang.app_rechten(user_id,app) select p_user, a from unnest(coalesce(p_apps,'{}')) a
    on conflict do nothing;
end $$;

revoke all on function public.mijn_toegang(), public.toegang_overzicht(), public.toegang_zet(uuid,text,text,text[],text) from public, anon;
grant execute on function public.mijn_toegang(), public.toegang_overzicht(), public.toegang_zet(uuid,text,text,text[],text) to authenticated;

select 'klaar' as status;
