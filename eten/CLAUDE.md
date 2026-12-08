# Eten (familie.vandokkumburg.com/eten/): instructies voor Claude

Lees dit eerst in elke chat die aan Eten werkt. Dit bestand wordt niet gepubliceerd (de workflow slaat `*.md` over).

## Wat het is
Eten is sinds 4 december 2026 een eigen tegel op familie.vandokkumburg.com. Het kwam uit de gezinsapp (repo `gezin.vandokkumburg.com`, tot en met versie 97) en bevat:
**Menu** (afvalschema Frans, `menu.js`), **Gezond** (gewicht, sport, slaap, water, snacks, taille, mijlpalen: `gezond.js`, `gezondplus.js`, `padel.js`), **Lijst** (boodschappen, in `eten.js`), **Sporten** (`kettlebell.js`) en **Recepten** (`recepten.js`).
De uitgebreide uitleg per onderdeel (porties, `DEFQ`, `DISHES`, `VEGA`, `KIDS`, `ES`, filters, opbouw kettlebell, padelpauze enz.) staat in de CLAUDE.md van de gezin-repo in de git-geschiedenis (versie 97); die afspraken gelden hier nog steeds.

**Bewust los gehouden**: alles van Eten staat in deze ene map, met een eigen `styles.css` (kopie van gezin), eigen `eten.js` en eigen versienummer. Alleen `../sessie.js` (inlog) en `../updates.js` (knop "Zoek naar updates") komen van de familiepagina. Wil Frans Eten later in een andere app of eigen repo, dan kan deze map in zijn geheel mee.

## Inloggen en toegang
- `eten.js` roept `eisToegang('eten')` aan: zonder inlog of zonder het vinkje Eten ga je naar de beginpagina.
- Vinkje per persoon in Beheer › "Wie mag waarbij?" (`toegang.app_rechten`, app `eten`). Nu aan voor Frans en Samantha.
- Database: hetzelfde Supabase-project `gezinfamilievandokkumburg` (`zopnuwnwceislikkvvsv`). **Nooit het project Escape Game The Hunt.**
- Tabellen (dezelfde als voorheen in Gezin, de data is niet verhuisd): gedeeld `menu_plan`, `shopping_items`, `catalog_items`; alleen eigen gegevens `weight_log`, `sport_log`, `health_day`, `health_settings`. RLS: recht `gezin` óf `eten` (`supabase/eten.sql` in de root van deze repo).

## Pushmeldingen
**Bewogen-knoppen** (`SPORT` in `gezond.js`, ook op Sporten): Padel, Kracht, Wandelen, Hardlopen en een brede knop **Niets extra** (alleen huis, tuin en keuken; `kind = 'niets'` in `sport_log`). Niets extra telt niet als bewogen (`bewogen()` filtert hem uit streak, dagstrip en weektelling), maar houdt het beweeg-duwtje en de pushmelding stil; hij sluit de andere knoppen uit (`toggleSport()` in `eten.js`). Fietsen is in december 2026 weggehaald, oude regels tellen nog mee.

Wegen, padel, bewegen en het weekoverzicht verstuurt de edge function `gezond-push` (staat in de gezin-repo). Eten heeft **geen eigen service worker en geen eigen meldingenknop**: één abonnement per telefoon, anders komt alles dubbel. De knop staat in Gezin onderaan Overzicht; Gezond verwijst daarheen (`pushLink`). Een melding met url `/#gezond` opent Gezin, die oude links `#menu #gezond #boodschappen #recepten #sporten` doorstuurt naar `../eten/#…`.

## Werkafspraken
- Alleen relatieve paden. Geen build-stap, gewone ES-modules.
- **Opbouw scherm** (versie 3): kop, seintje, scrollvak `#scroll` (met `main`) en tabbalk staan onder elkaar in een flex-kolom die met `position:fixed; top/bottom 0` het hele scherm vult (versie 4; met 100dvh bleef op de iPhone een witte strook onder de tabbalk); alleen `#scroll` scrolt. Geen `position:fixed` voor de tabbalk, want iOS 26 zette die na een keuzelijst halverwege het scherm. Naar boven scrollen dus met `toTop()`, niet `window.scrollTo`.
- **Versienummer**: onderaan staat "Eten · versie N" (`index.html`, `#versieNr`). Hoog N op bij elke wijziging aan Eten; het nummer komt via `versies.json` op de tegel.
- Opties in `menu.js` alleen achteraan toevoegen (opgeslagen plannen verwijzen naar de positie).
- Nieuwe recepten: vega-variant (`VEGA`), regel voor de kinderen (`KIDS`) en Spaanse namen (`ES`).
- Waarden uit de database altijd door `esc()`.
- Stijl: mobiel eerst, knoppen min. 44px, azulejo-blauw `#1d4e89`, terracotta `#c4502b`, groen voor afgevinkt.
