# Familie Van Dokkumburg · beginpagina

Live op https://familie.vandokkumburg.com (GitHub Pages, branch `main`, root).

Centrale inlog voor het gezin en de keuze naar **Gezin**, **Games** en **Leren**. Je ziet alleen de onderdelen waar je toegang toe hebt. Een ouder ziet onderaan "Wie mag waarbij?" en zet daar per persoon naam, rol en apps.

## Hoe het werkt
- Supabase-project `gezinfamilievandokkumburg` (dezelfde gebruikers als de gezinsapp).
- Toegang staat in schema `toegang`: `profielen` (naam, rol ouder/kind) en `app_rechten` (user_id + app).
- De apps praten via functies in `public`, zodat `toegang` niet in de API hoeft:
  `mijn_toegang()`, `mag_app(app)`, en voor ouders `toegang_overzicht()` en `toegang_zet(user, naam, rol, apps)`.
- `sessie.js` bewaart de inlog in een cookie op `.vandokkumburg.com`. Daardoor ben je na één keer inloggen ook ingelogd op leren. en games. (en straks gezin.vandokkumburg.com).

## Versienummer
Onderaan staat "Familie · versie N" (`index.html`). Hoog N met 1 op bij elke push. `sw.js` (zonder cache) zorgt dat een nieuwe versie meteen doorkomt; de paden /gezin/, /games/ en /leren/ slaat hij over, die hebben een eigen service worker. Gezin, Games en Leren tonen hun eigen nummer op hun beginscherm.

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
