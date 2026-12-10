-- Meditatie: tegel met ingesproken meditaties (meditatie/). Geen eigen tabellen; alleen het vinkje bij "Wie mag waarbij?".
-- Mag vaker gedraaid worden.
alter table toegang.app_rechten drop constraint if exists app_rechten_app_check;
alter table toegang.app_rechten add constraint app_rechten_app_check check (app in (
  'gezin', 'games', 'leren', 'eten', 'luisteren', 'filmpjes', 'fotoalbum', 'uitjeskaart', 'klusjes', 'systemisch', 'meditatie'));

-- Frans krijgt het vinkje (anderen zet je aan bij "Wie mag waarbij?")
insert into toegang.app_rechten(user_id, app)
  select p.user_id, 'meditatie' from toegang.profielen p where p.naam = 'Frans' and p.rol = 'ouder'
  on conflict do nothing;
