-- Games en Leren: alleen voor wie ingelogd is en het vinkje heeft.
-- Mag vaker gedraaid worden.

drop policy if exists "spelers lezen" on games.players;
drop policy if exists "scores lezen" on games.scores;
drop policy if exists "scores toevoegen" on games.scores;
create policy "spelers lezen" on games.players for select to authenticated using ((select public.mag_app('games')));
create policy "scores lezen" on games.scores for select to authenticated using ((select public.mag_app('games')));
create policy "scores toevoegen" on games.scores for insert to authenticated with check ((select public.mag_app('games')));

drop policy if exists "lesstof lezen" on leren.alphabets;
drop policy if exists "woorden lezen" on leren.word_levels;
create policy "lesstof lezen" on leren.alphabets for select to authenticated using ((select public.mag_app('leren')) or (select public.mag_app('games')));
create policy "woorden lezen" on leren.word_levels for select to authenticated using ((select public.mag_app('leren')) or (select public.mag_app('games')));

revoke all on all tables in schema games from anon;
revoke all on all tables in schema leren from anon;
revoke usage on schema games from anon;
revoke usage on schema leren from anon;

-- Controle: dit moet 0 geven (geen regel meer die iedereen zonder inlog toelaat)
select count(*) as open_regels from pg_policies where schemaname in ('games','leren') and roles::text like '%anon%';
