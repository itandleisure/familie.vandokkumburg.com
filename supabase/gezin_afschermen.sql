-- Gezin-data alleen voor wie in "Wie mag waarbij?" het vinkje Gezin heeft.
-- Voorheen mocht iedereen met een inlog bij de gezinstabellen. Met accounts voor de kinderen
-- zou dat betekenen dat zij via de database ook financiën en documenten kunnen lezen.
-- Mag vaker gedraaid worden. Draai daarna ook eten.sql opnieuw (anders kan Eten zonder vinkje Gezin niet meer bij menu, gezond en boodschappen).

do $$
declare t record;
begin
  -- Gedeelde gezinstabellen: regel "alleen gezin" (was: elke inlog) wordt: alleen met recht 'gezin'
  for t in select tablename from pg_policies where schemaname='public' and policyname='alleen gezin' loop
    execute format('drop policy "alleen gezin" on public.%I', t.tablename);
    execute format('create policy "alleen gezin" on public.%I for all to authenticated using ((select public.mag_app(''gezin''))) with check ((select public.mag_app(''gezin'')))', t.tablename);
  end loop;
  -- Persoonlijke tabellen: eigen gegevens én recht 'gezin'
  for t in select tablename from pg_policies where schemaname='public' and policyname='alleen eigen gegevens' loop
    execute format('drop policy "alleen eigen gegevens" on public.%I', t.tablename);
    execute format('create policy "alleen eigen gegevens" on public.%I for all to authenticated using (owner = (select auth.uid()) and (select public.mag_app(''gezin''))) with check (owner = (select auth.uid()) and (select public.mag_app(''gezin'')))', t.tablename);
  end loop;
end $$;

-- Bestanden (foto's en documenten zoals paspoorten): ook alleen met recht 'gezin'
drop policy if exists "fotos: gezin lezen" on storage.objects;
drop policy if exists "fotos: gezin schrijven" on storage.objects;
drop policy if exists "fotos: gezin wijzigen" on storage.objects;
drop policy if exists "fotos: gezin verwijderen" on storage.objects;
drop policy if exists "documenten: gezin lezen" on storage.objects;
drop policy if exists "documenten: gezin schrijven" on storage.objects;
drop policy if exists "documenten: gezin wijzigen" on storage.objects;
drop policy if exists "documenten: gezin verwijderen" on storage.objects;

create policy "fotos: gezin lezen" on storage.objects for select to authenticated using (bucket_id='fotos' and (select public.mag_app('gezin')));
create policy "fotos: gezin schrijven" on storage.objects for insert to authenticated with check (bucket_id='fotos' and (select public.mag_app('gezin')));
create policy "fotos: gezin wijzigen" on storage.objects for update to authenticated using (bucket_id='fotos' and (select public.mag_app('gezin'))) with check (bucket_id='fotos' and (select public.mag_app('gezin')));
create policy "fotos: gezin verwijderen" on storage.objects for delete to authenticated using (bucket_id='fotos' and (select public.mag_app('gezin')));
create policy "documenten: gezin lezen" on storage.objects for select to authenticated using (bucket_id='documenten' and (select public.mag_app('gezin')));
create policy "documenten: gezin schrijven" on storage.objects for insert to authenticated with check (bucket_id='documenten' and (select public.mag_app('gezin')));
create policy "documenten: gezin wijzigen" on storage.objects for update to authenticated using (bucket_id='documenten' and (select public.mag_app('gezin'))) with check (bucket_id='documenten' and (select public.mag_app('gezin')));
create policy "documenten: gezin verwijderen" on storage.objects for delete to authenticated using (bucket_id='documenten' and (select public.mag_app('gezin')));

-- Controle: dit moet 0 geven (geen gezinsregel meer die elke inlog toelaat)
select count(*) as open_regels from pg_policies
where schemaname in ('public','storage') and roles::text like '%authenticated%' and coalesce(qual,with_check) in ('true');
