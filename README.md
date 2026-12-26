# Familie Van Dokkumburg · beginpagina

Live op https://familie.vandokkumburg.com (GitHub Pages, branch `main`, root).

Centrale inlog voor het gezin en de keuze naar **Gezin**, **Games** en **Leren**. Je ziet alleen de onderdelen waar je toegang toe hebt. Een ouder opent **Beheer** en kiest bovenaan een knop: 🎮 Speeltijd, 📺 Filmpjes, 🧹 Klusjes (met het aantal dat op goedkeuring wacht), 📚 Leerstof (per kind en per vak Beginner of Gevorderd in Leren, welke spellen en vanaf welk niveau; het scherm zelf komt uit Leren: `/leren/js/leerstof-beheer.js`) of 👥 Wie mag waarbij? (naam, rol en apps per persoon, plus Nieuw account). De laatst gekozen knop wordt onthouden.

Onder de tegels staat voor ouders **✎ Tegels kiezen** (kinderen zien gewoon wat ze toebedeeld krijgen): daarmee verberg je vaste tegels (bijv. Games of Leren) op dit toestel (localStorage `verborgen-tegels`, toegang blijft bestaan), en zet je een onderdeel van Gezin of Eten (bijv. Documenten, Co-ouderschap, Boodschappen) als eigen tegel op de beginpagina, met een link als `gezin/#documenten`. Keuze per toestel in localStorage `snel-tegels`, alleen voor apps waar je toegang toe hebt (`SNEL` in `app.js`; nieuw onderdeel = regel achteraan).

## Hoe het werkt
- Supabase-project `gezinfamilievandokkumburg` (dezelfde gebruikers als de gezinsapp).
- Toegang staat in schema `toegang`: `profielen` (naam, rol ouder/kind) en `app_rechten` (user_id + app).
- De apps praten via functies in `public`, zodat `toegang` niet in de API hoeft:
  `mijn_toegang()`, `mag_app(app)`, en voor ouders `toegang_overzicht()` en `toegang_zet(user, naam, rol, apps)`.
- `sessie.js` bewaart de inlog in een cookie op `.vandokkumburg.com`. Daardoor ben je na één keer inloggen ook ingelogd op leren. en games. (en straks gezin.vandokkumburg.com).

## Versienummer
Naast het nummer staat de knop **Zoek naar updates**; `updates.js` herlaadt ook vanzelf één keer als de server een hoger nummer heeft (bij openen en bij terugkomen in het tabblad). Gezin, Games, Filmpjes en Uitjeskaart gebruiken hetzelfde bestand via `../updates.js`.
Onderaan staat "Familie · versie N" (`index.html`). Hoog N met 1 op bij elke push. `sw.js` (zonder cache) zorgt dat een nieuwe versie meteen doorkomt; de paden /gezin/, /games/ en /leren/ slaat hij over, die hebben een eigen service worker. Gezin, Games, Leren en Filmpjes tonen hun eigen nummer op hun beginscherm (Filmpjes: `filmpjes/index.html`, ophogen bij elke wijziging aan Filmpjes).
Onderaan de beginpagina staat per onderdeel het nummer dat live staat ("Versies: Gezin 96 · Games 40 …"). Dat komt uit `versies.json`, die de workflow *Site samenstellen* bij elke publicatie maakt uit de vier repo's; een nieuw onderdeel = daar een regel bij en een `id` in `APPS`, plus een kleur in `stijl.css` (`.tegel[data-app=…]`) en een lijnicoontje in `iconen.js` (anders valt de tegel terug op de emoji).
Herladen voor een update gaat via een adres met `?v=<nummer>` (wordt daarna weer uit de adresbalk gehaald), zodat de iPhone niet de oude pagina uit zijn eigen geheugen pakt. Lukt het dan nog niet, dan zegt de knop: sluit de app helemaal en open hem opnieuw.

## Een app laten meedoen
```js
import { sb, eisToegang } from 'https://familie.vandokkumburg.com/sessie.js';
const ik = await eisToegang('leren'); // { naam, rol, apps, email, id }
// gebruik daarna `sb` voor alle Supabase-aanroepen
```
Niet ingelogd of geen recht: de app stuurt je naar deze pagina en na het inloggen weer terug.

## Eenmalig in Supabase
Authentication → URL Configuration: Site URL `https://familie.vandokkumburg.com` en bij Redirect URLs `https://*.vandokkumburg.com/**`.

Nieuwe persoon: Authentication → Users → Add user (e-mail en wachtwoord). Daarna verschijnt die hier onder "Wie mag waarbij?".

### Kortste manier: de poort
Zet dit in de `<head>` van een app (vervang `leren` door `games` of `gezin`):
```html
<style>html:not(.vdk-ok){visibility:hidden}</style>
<script type="module">
  import { poort } from 'https://familie.vandokkumburg.com/sessie.js';
  poort('leren');
</script>
```
De pagina blijft onzichtbaar tot de inlog en het recht gecontroleerd zijn. Zonder internet geldt de laatst bekende toegang op dat apparaat.

## Speeltijd (schermtijd verdienen met leren)
- Kinderen krijgen per dag een tegoed om te gamen (standaard 30 min). In Games telt het af; op = "Eerst even leren!".
- Goede antwoorden in Leren (in één keer goed) leveren extra minuten op, met de melding "Je mag weer gamen!".
- Ouders stellen per kind in Beheer in: standaard minuten per dag, alleen vandaag een andere speeltijd (morgen weer standaard), elke X goed = Y minuten, maximum extra per dag, en +/- minuten voor vandaag. Ouders zelf hebben geen limiet.
- **Rooster**: per kind een schooldag- en een vrije-dag-instelling (speeltijd per dag, *eerst leren* in minuten, max. extra te verdienen) en welke weekdagen schooldagen zijn (standaard ma t/m vr). Bovenaan het tabblad wijs je losse dagen aan als vrije dag (studiedag, vakantie) of als schooldag, voor alle of enkele kinderen. *Eerst leren*: de gewone dagspeeltijd komt pas vrij als het kind zoveel minuten actief in Leren heeft geoefend (Leren meldt dat via `st.leer(sec)`); verdiende, gespaarde en gegeven minuten mogen altijd. Database: `supabase/speeltijd_rooster.sql` (kolommen in `speeltijd.instellingen`, `speeltijd.dagen.soort` en `geleerd_sec`, functies `speeltijd_rooster_zet`, `speeltijd_dagsoort_zet`, `speeltijd_dagsoorten`). De stand bevat het hele rooster, zodat de tablet ook offline de volgende dag goed rekent.
- `speeltijd.js` doet het rekenwerk op de tablet en werkt ook offline; de verschillen gaan later in één pakketje naar Supabase (`speeltijd_sync`). Database: `supabase/speeltijd.sql`, plus `supabase/boek_min.sql` (minuten voor een vol stickerboek per kind, in Beheer in stapjes van 5).

## Meekijken als een kind (troubleshooting)
- In Beheer onder "Wie mag waarbij?" staat bij elk kind **👀 Meekijken als …**. Je ziet dan de beginpagina, Games, Leren, Klusjes enz. precies zoals dat kind ze ziet.
- Hoe: de Edge Function `meekijken` (verify_jwt uit, controleert zelf dat je ouder bent en dat het doel een kind is) maakt een eenmalige inlogsleutel voor het kind; `sessie.js` (`kijkMeeAls`) wisselt die in voor een sessie van het kind en zet je eigen sessie apart in cookie `vdk-meekijk`. Er gaat geen mail uit en het wachtwoord van het kind blijft onbekend. Elke keer meekijken staat in de logs van de functie.
- Zolang je meekijkt staat onderin elke pagina die `sessie.js` laadt een balk "Je kijkt mee als Sven · Terug naar Frans" (`stopMeekijken`). Uitloggen tijdens meekijken brengt je ook terug, en logt het kind nooit uit op zijn eigen tablet.
- Wat je doet tijdens meekijken telt echt voor het kind (speeltijd, klusjes, highscores).

## Account aanmaken
In Beheer onder de knop "Wie mag waarbij?", bij "Nieuw account". Dat loopt via de Edge Function `account-aanmaken` (`supabase/functions/`), die controleert of je ouder bent.

## Filmpjes (goedgekeurde YouTube-kanalen)
- Tegel **Filmpjes** (`/filmpjes/`). Je ziet hem pas als een ouder bij "Wie mag waarbij?" het vinkje Filmpjes aanzet.
- In Beheer onder "Filmpjes": plak een kanaal-link, @naam of de link van één filmpje en kies voor welke accounts (kinderen en ouders; ieder ziet alleen wat voor hem/haar aangevinkt is). Per kanaal/filmpje kun je de accounts aan- en uitvinken of het met één tik verwijderen.
- Van een kanaal verschijnen de 15 nieuwste video's (RSS-feed van YouTube, geen API-sleutel), nieuwe komen vanzelf bij.
- Afspelen via `youtube-nocookie.com`, zonder eindscherm met andere video's; de links naar YouTube in de speler zijn afgeschermd.
- Kijken gaat van hetzelfde speeltijdtegoed af als gamen (`speeltijd.js`). Op = stoppen, met de tip om in Leren minuten te verdienen.
- Database: `supabase/filmpjes.sql`. Ophalen bij YouTube: Edge Function `filmpjes` (verify_jwt uit, controleert zelf de inlog).
- Fully Kiosk: zet "Enable Fullscreen Videos" aan. Als je een URL-whitelist gebruikt, voeg dan toe: `*youtube-nocookie.com*`, `*youtube.com/iframe_api*`, `*youtube.com/s/*`, `*googlevideo.com*`, `*ytimg.com*`, `*ggpht.com*`, `*googleusercontent.com*`.

## Fotoalbum (privé foto's)
- Tegel **Fotoalbum** (`/fotoalbum/`). Je ziet hem pas als een ouder bij "Wie mag waarbij?" het vinkje Fotoalbum aanzet (standaard uit, ook bij nieuwe accounts).
- Iedereen met het vinkje kan kijken. Ouders (met het vinkje) maken albums, geven ze een andere naam, uploaden en verwijderen.
- Uploaden: in een album op **Media toevoegen** tikken; de iPhone opent de fotobibliotheek en je kiest foto's en video's, meerdere tegelijk. Op het toestel wordt elke foto verkleind (lange kant 2048 px, JPEG) met een voorbeeld van 400 px; de datum komt uit de foto zelf.
- Video's: groter dan 15 MB worden eerst op het toestel kleiner gemaakt (720p, H.264 in mp4, ca. 2,5 Mbit/s, geluid overgenomen) met Mediabunny (vastgezet op jsDelivr, pas geladen bij een video) en de WebCodecs van de browser; lukt dat niet (of zou het geluid wegvallen), dan gaat het origineel mee. Max 50 MB per video na het verkleinen (grens van het gratis Supabase-abonnement; anders zegt de app dat je hem eerst inkort). Het eerste beeld wordt op het toestel het voorbeeld (`<video>.jpg` en `_klein.jpg`), in het rooster met ▶ en de duur. In de grote weergave speelt de video met de gewone knoppen. Kolommen `video` (mp4/mov/webm, leeg = foto) en `duur` in `fotoalbum.fotos`. Let op: het gratis abonnement heeft 1 GB opslag in totaal.
- Opslag: privé bucket `fotoalbum` in Supabase (`<album>/<foto>.jpg` en `<foto>_klein.jpg`, bij een video ook `<foto>.mp4|mov|webm`), bekijken via tijdelijke links van een uur. Een foto is ongeveer 0,5 MB.
- Omslagfoto: een ouder tikt in de grote foto op ☆ om die foto de omslag van het album te maken (nog eens tikken = weer automatisch de nieuwste).
- Delen: 📤 in de grote foto opent het deelvenster van de telefoon (WhatsApp, Berichten, Mail, Bewaar afbeelding). Op een computer zonder deelvenster wordt de foto gedownload.
- Nieuw: zet iemand anders foto's of video's in een album, dan staat op de tegel Fotoalbum een bolletje met het aantal, en in het album een label "5 nieuw" op de omslag en "nieuw" op die foto's. Na het openen van het album is het weg (per persoon, dus ook op je andere toestellen). Een album dat je nog nooit open had: alleen wat in de laatste 14 dagen is toegevoegd telt mee. Je eigen uploads tellen nooit als nieuw. Tabel `fotoalbum.gezien`, functies `fotoalbum_nieuw()` en `fotoalbum_gezien(album)`.
- Database: `supabase/fotoalbum.sql` (schema `fotoalbum`, functies `fotoalbum_*`).

## Klusjes (met pictogrammen, voor kinderen die nog niet lezen)
- Tegel **Klusjes** (`/klusjes/`). Je ziet hem pas als een ouder bij "Wie mag waarbij?" het vinkje Klusjes aanzet (standaard uit).
- Elke klus is een groot pictogram met daaronder de stappen als pictogrammen in volgorde (bijv. 🧸 ➜ 📦 ➜ 👕 ➜ 🧺 ➜ 🛏️), een kleine naam als steuntje en de beloning: 🪙 zakgeld en/of 🎮 speeltijdminuten.
- Het kind tikt de grote ✅; de klus wacht dan (⏳) tot een ouder in Beheer op **✓ Goed** tikt. Per ongeluk getikt? ↩️ draait het terug. Elke klus kan één keer per dag.
- Goedgekeurd: het zakgeld komt in het spaarpotje 🐷 van het kind, de minuten komen bij het speeltijdtegoed van vandaag (zelfde tegoed als Games en Filmpjes). Het kind ziet een feestje ⭐ met de beloning.
- In Beheer onder "Klusjes": goedkeuren, spaarpotjes (Uitbetaald / Erbij) en klusjes maken of aanpassen door pictogrammen aan te tikken uit een vaste set (of een eigen emoji). Per klus kies je voor welke kinderen hij is.
- Database: `supabase/klusjes.sql` (schema `klusjes`, functies `klusjes_*` in public). Zet ook `klusjes` bij de toegestane onderdelen, zonder andere onderdelen weg te halen.

## Eten (weekmenu, gezond, boodschappen en recepten)
- Tegel **Eten** (`/eten/`), sinds 4 december 2026 los van Gezin. Je ziet hem pas met het vinkje Eten bij "Wie mag waarbij?" (nu aan voor Frans en Samantha).
- Alles staat in de map `eten/` (eigen `styles.css`, eigen versienummer "Eten · versie N"), zodat het later makkelijk naar een eigen repo of een andere app kan. Uitleg voor Claude: `eten/CLAUDE.md`.
- Database: dezelfde tabellen als voorheen in Gezin; `supabase/eten.sql` laat ze toe met het vinkje Gezin óf Eten.
- Pushmeldingen (wegen, padel, bewegen) zet je aan in Gezin; Gezin stuurt oude links als `#gezond` door naar Eten.

## Uitjeskaart (leuke plekken op één kaart)
- Tegel **Uitjeskaart** (`/uitjeskaart/`), sinds 4 december 2026 in plaats van "Uitjes" in Gezin. Je ziet hem met het vinkje Uitjeskaart bij "Wie mag waarbij?" (staat aan voor de ouders; kinderen kun je erbij aanvinken).
- Eén kaart (tegels van MapTiler, sleutel `MAPTILER` bovenaan `uitjeskaart.js`, in MapTiler beperkt tot familie.vandokkumburg.com; bij fouten vanzelf OpenStreetMap). Per soort een eigen pictogram en kleur (🛝 Speeltuin, 🤸 Binnen spelen, 🎢 Pretpark, 🐐 Dieren, 🏊 Zwembad, 🏖️ Strand, 🌳 Natuur, 🦇 Grot, 🥾 Wandelen, 🏛️ Museum, 🏰 Cultuur, 🧸 Restaurant met speelhoek, 🍽️ Restaurant, 🏥 Zorg, 📍 Overig). Bovenaan staan de **soortknoppen** als tegeltjes om doorheen te vegen, met het aantal erop (alleen soorten die op de kaart staan): tik op een soort om alleen die te zien, tik er meer bij of weer af, **Alles** toont alles weer (per toestel in localStorage `uitjeskaart.filter`); de kaart zoomt dan naar die plekken. Plekken die dicht bij elkaar liggen worden een **rondje met een getal** (`zetPins()`, tik = inzoomen); tik op een speld voor een **kaartje onderin** met Route en Bekijk (`toonKaartje()`). De knop **＋ Plek** zweeft rechtsonder. Op de telefoon loopt de kaart van rand tot rand. Wissel tussen **Kaart** en **Lijst** (lijst op afstand als je locatie aan staat, anders op duimpjes). Nieuwe soort: regel in `SOORTEN` bovenaan `uitjeskaart/uitjeskaart.js`, vóór Overig (met `kort` als de naam te lang is voor een knop).
- Per plek een kleine infohub: foto's van iedereen (veeg erdoorheen, tik voor groot), 👍 duimpje (met wie er een gaf), reacties/korte reviews, 🧭 Route (Apple Kaarten) en wat er leuk is, voor welke leeftijd.
- Plek toevoegen: naam, soort, plaats, omschrijving, leeftijd en waar het is: tik op de kaart, **📍 Waar ik nu sta**, de GPS uit de foto (als de telefoon die meestuurt) of plak een kaartlink. De speld is te verslepen.
- Iedereen met het vinkje mag plekken toevoegen, foto's erbij zetten, duimpjes geven en reageren. Eigen plekken, foto's en reacties pas je zelf aan of haal je weg; een ouder mag alles.
- Per plek ook een optionele **website met meer info** (`info_link`, knop ℹ️ Meer info), los van de kaartlink.
- **Openbare zwembaden**: 13 gemeentelijke zwembaden in de Axarquía en Rincón de la Victoria staan erin (stap 8 van `supabase/uitjeskaart.sql`, vaste id's), met korte info en een link naar de gemeente of het nieuws, zonder foto vanwege auteursrecht. Ze hebben geen coördinaten: de app zoekt ze bij het openen op naam en plaats op de kaart.
- **Twee beoordelingen per plek**: "Bij ons" (duimpjes en reacties) en "Op Google" (sterren en aantal reviews die iemand zelf overneemt via Aanpassen, met de datum; `uitjeskaart_google`). Tik op Op Google om de plek in Google Maps te openen. Geen koppeling met Google: hun scores mogen niet automatisch naast een OpenStreetMap-kaart.
- **Pretparken** (Aquavelis, Tivoli World, Aqualand, Aquamijas) en **restaurants met speelhoek** (Parada en la Granja, Riosol): stap 9 van de SQL.
- **Dieren** (dierentuinen en kinderboerderij: Selwo Marina, Selwo Aventura, Bioparc, Loro Sexi, Crocodile Park, Sea Life, Mariposario, Lobo Park, LD Farm) en **Zorg** (huisarts en apotheken in Cómpeta, ziekenhuis Axarquía, kinderziekenhuis Málaga, met telefoonnummer in de omschrijving): stap 10 van de SQL. Bewust geen markten, evenementen of routes: niets wat elke week bijgehouden moet worden.
- **Google Maps-link plakken**: bovenaan "Plek toevoegen". In Google Maps: Delen → Link kopiëren → plakken. Een lange link leest de app zelf (naam uit `/maps/place/<naam>/`, plek uit `!3d…!4d…` of `@lat,lng`, `uitGoogleLink()`); een korte `maps.app.goo.gl`-link klapt de edge function `uitjeskaart-link` open (verify_jwt uit, controleert zelf `uitjeskaart_mag`, volgt alleen doorverwijzingen van Google zonder de pagina te laden). Staat er alleen een naam of adres in, dan zoekt de app de plek op via OpenStreetMap. Geen Google-API en geen sleutel.
- De oude Uitjes uit Gezin (tabel `outings`) zijn eenmalig overgenomen, met foto en "wat vonden we ervan" als eerste reactie. Gezin stuurt `#uitjes` door naar de Uitjeskaart.
- Opslag: privé bucket `uitjeskaart` (`<plek>/<foto>.jpg` en `_klein.jpg`), tijdelijke links van een uur. Database: `supabase/uitjeskaart.sql` (schema `uitjeskaart`, functies `uitjeskaart_*`). Eigen versienummer onderaan (`uitjeskaart/index.html`).

## Innerlijke reis (familieopstellingen en systemisch werk)
- Tegel **Innerlijke reis** (`/systemisch/`, app-id `systemisch`; de naam staat alleen in `APPS` in `sessie.js` en in `systemisch/index.html`). Alleen zichtbaar met het vinkje Innerlijke reis bij "Wie mag waarbij?" (alleen Frans). Staat niet standaard aan bij een nieuw account.
- **Inzicht van de dag**: korte systemische gedachte, elke dag een andere (bladeren met ‹ ›). **Reflectie**: vraag van de dag met een eigen aantekening die vanzelf bewaard wordt, plus eerdere aantekeningen. **Oefeningen**: korte ingesproken meditaties en opstellingsoefeningen. **Luisteren en kijken**: eigen links naar YouTube, Spotify, podcasts en websites, met ✓ gezien.
- Alle teksten staan in `systemisch/inhoud.js`, in eigen woorden (niets overgenomen uit boeken zoals De Fontein); bij een gedachte die op iemands werk leunt staat "naar …". Nieuwe regel achteraan = vanzelf mee in de rij.
- Links en aantekeningen zijn per account en privé (ook een andere ouder ziet ze niet). Database: `supabase/systemisch.sql` (schema `systemisch`, functies `systemisch_*`).
- **Mijn opstellingen** (`systemisch/opstellingen.js`): een opstelling bewaren met datum, vraag, de zin die bleef hangen, aantekeningen en een ingesproken opname (max. 50 MB). Na 21 dagen vraagt hij om een terugblik ("hoe is het nu?"). Strikt privé: de opname staat in de privé bucket `opstellingen` onder `<user_id>/…`, alleen het eigen account met het vinkje kan hem lezen, uploaden of weghalen; afspelen gaat via een tijdelijke link (1 uur). Niet offline. Database: `supabase/opstellingen.sql` (na `systemisch.sql` draaien).
- **Opnames afspelen** (versie 58): de speler vraagt `geluid/<id>.mp3?h=<code uit lijst.json>`. `sw.js` geeft een bewaarde opname meteen uit de cache (ook in stukjes voor Safari); een nog niet bewaarde gaat in stukjes direct naar internet en wordt op de achtergrond één keer helemaal bewaard. Is er een opname van Daantje, dan nooit de computerstem: lukt laden niet (ook na één nieuwe poging), dan een melding op de kaart. De computerstem is er alleen nog voor oefeningen zonder opname.
- **Lange oefeningen** (versie 57): in elk groepje van Innerlijke reis staat ook een lange versie van 12 tot 15 minuten (id begint met `lang-`), die eerst rustig laat landen en meer stilte geeft (`[pauze 60]` enz.).
- **Ingesproken oefeningen**: de workflow *Oefeningen inspreken* (`gereedschap/maak-oefeningen.mjs`) zet elke oefening met ElevenLabs om naar `systemisch/geluid/<id>.mp3`, met 6 seconden stilte bij elke `[pauze]` (slaapmeditaties 15 seconden, veld `stilte`). Stem: Daantje (zelfde als Leren), model Eleven v4. Nodig: secret `ELEVENLABS_API_KEY` in deze repo (Settings → Secrets and variables → Actions, dezelfde sleutel als bij Leren); daarna Actions → Oefeningen inspreken → Run workflow. Zolang er geen mp3 is, leest de browser de tekst voor.

## Meditatie
- Tegel **Meditatie** (`/meditatie/`, app-id `meditatie`): ingesproken meditaties in groepjes (Even rust, Dieper ontspannen, Slapen), met dezelfde speler als Innerlijke reis (`systemisch/speler.js`). Later kan bijvoorbeeld yoga erbij.
- Teksten in `meditatie/inhoud.js` (eigen woorden; `stilte` = seconden per `[pauze]`, slaapmeditaties 15; `[pauze 30]` = een stilte van 30 seconden, voor de lange meditaties).
- **Lange meditaties** (versie 55): groepjes *Langer: 10 en 15 minuten* (Tien minuten rust, Een kwartier voor jezelf) en *Langer slapen: 10 en 15 minuten* (Tien minuten naar de slaap, Een avondwandeling naar de slaap). De lengte komt vooral uit lange stiltes (`[pauze 60]` enz.); de slaapversies eindigen zonder 'wakker worden'. Versie 56: in elke rubriek staat ook een lange meditatie (10 tot 20 minuten, id begint met `lang-` of `slaap-lang-`), bijvoorbeeld *Weer in slaap komen* (20 min) onder Midden in de nacht. De workflow *Oefeningen inspreken* maakt ook hier de mp3's (`meditatie/geluid/`).
- Geen eigen tabellen. Alleen het vinkje: `supabase/meditatie.sql` (voegt `meditatie` toe aan de toegestane onderdelen en geeft Frans het vinkje).
