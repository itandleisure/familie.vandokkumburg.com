-- Eten (/eten/): menu, gezond, sporten, boodschappen en recepten, los van Gezin.
-- Dezelfde tabellen als voorheen in Gezin; ze zijn nu te openen met het vinkje Gezin óf Eten.
-- Mag vaker gedraaid worden.

-- 'eten' als toegestaan onderdeel (de andere onderdelen blijven staan)
alter table toegang.app_rechten drop constraint if exists app_rechten_app_check;
alter table toegang.app_rechten add constraint app_rechten_app_check
  check (app = any ('{filmpjes,gezin,fotoalbum,leren,klusjes,games,eten}'::text[]));

do $$
declare t text;
begin
  -- Gedeeld met het gezin: weekmenu, boodschappenlijst, keuzelijst
  foreach t in array array['menu_plan','shopping_items','catalog_items'] loop
    execute format('drop policy if exists "alleen gezin" on public.%I', t);
    execute format('create policy "alleen gezin" on public.%I for all to authenticated using ((select public.mag_app(''gezin'')) or (select public.mag_app(''eten''))) with check ((select public.mag_app(''gezin'')) or (select public.mag_app(''eten'')))', t);
  end loop;
  -- Alleen eigen gegevens: gewicht, sport, water/slaap/taille, instellingen
  foreach t in array array['weight_log','sport_log','health_day','health_settings'] loop
    execute format('drop policy if exists "alleen eigen gegevens" on public.%I', t);
    execute format('create policy "alleen eigen gegevens" on public.%I for all to authenticated using (owner = (select auth.uid()) and ((select public.mag_app(''gezin'')) or (select public.mag_app(''eten'')))) with check (owner = (select auth.uid()) and ((select public.mag_app(''gezin'')) or (select public.mag_app(''eten''))))', t);
  end loop;
end $$;

-- Startvulling: wie nu Gezin heeft (Frans en Samantha), krijgt ook Eten
insert into toegang.app_rechten(user_id, app)
  select user_id, 'eten' from toegang.app_rechten where app = 'gezin'
  on conflict do nothing;
