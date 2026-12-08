// Updates voor alle onderdelen (familie, gezin, games, filmpjes): knop "Zoek naar updates" en automatisch één keer herladen
// als de server een nieuwer versienummer heeft (bij openen en bij terugkomen in de app/het tabblad).
// Gebruik: import('/updates.js').then(m => m.updates({ huidig: 23, bron: 'index.html', patroon: /versie (\d+)/i, knop, sleutel: 'familie' }))
// Herladen gaat via een adres met ?v=<nummer>, zodat de iPhone niet de oude pagina uit zijn eigen geheugen (tot 10 min) pakt.
// Op de familiepagina werkt de knop ook voor de andere onderdelen: alle service workers worden bijgewerkt.
// De caches blijven staan: alle service workers halen eerst van internet, en zonder cache werken de apps niet meer offline.
// Zonder internet mislukt de controle stil (er wordt dan niets herladen).
export function updates({ huidig, bron, patroon, knop, sleutel }) {
  // ?v= van een vorige update weer uit de adresbalk halen
  try {
    const u = new URL(location.href);
    if (u.searchParams.has('v')) { u.searchParams.delete('v'); history.replaceState(history.state, '', u.pathname + u.search + u.hash); }
  } catch {}
  const doelSleutel = 'updates.doel.' + sleutel;
  const laatste = async () => {
    try {
      const t = await (await fetch(bron + (bron.includes('?') ? '&' : '?') + 'v=' + Date.now(), { cache: 'no-store' })).text();
      return Number((t.match(patroon) || [])[1]) || null;
    } catch { return null; }
  };
  const herlaad = async n => {
    try { if (n) sessionStorage.setItem(doelSleutel, String(n)); } catch {}
    try {
      const regs = (await navigator.serviceWorker?.getRegistrations()) || [];
      await Promise.all(regs.map(r => r.update().catch(() => {})));
    } catch {}
    const u = new URL(location.href);
    u.searchParams.set('v', String(n || Date.now()));
    location.replace(u.href);
  };
  // Net herladen voor een nieuwe versie, maar nog steeds de oude? Dan zeggen wat helpt.
  let doel = 0;
  try { doel = Number(sessionStorage.getItem(doelSleutel)) || 0; sessionStorage.removeItem(doelSleutel); } catch {}
  if (knop && doel > huidig) {
    knop.textContent = `Versie ${doel} lukte nog niet: sluit de app helemaal en open hem opnieuw`;
    setTimeout(() => { knop.textContent = 'Zoek naar updates'; }, 15000);
  }
  if (knop) knop.addEventListener('click', async () => {
    knop.disabled = true; knop.textContent = 'Even kijken…';
    const n = await laatste();
    if (!n && navigator.onLine === false) {
      knop.textContent = 'Geen internet: probeer het straks nog eens';
      setTimeout(() => { knop.disabled = false; knop.textContent = 'Zoek naar updates'; }, 3000);
      return;
    }
    if (n && n <= huidig) {
      knop.textContent = 'Je hebt de nieuwste versie ✓';
      setTimeout(() => { knop.disabled = false; knop.textContent = 'Zoek naar updates'; }, 2500);
    } else { knop.textContent = n ? `Versie ${n} ophalen…` : 'Opnieuw laden…'; herlaad(n); }
  });
  if (location.protocol !== 'https:') return;
  const kijk = async () => {
    if (document.visibilityState !== 'visible') return;
    if (navigator.onLine === false) return;
    const n = await laatste();
    const vlag = 'updates.' + sleutel;
    if (n && n > huidig && sessionStorage.getItem(vlag) !== String(n)) { sessionStorage.setItem(vlag, String(n)); herlaad(n); }
  };
  document.addEventListener('visibilitychange', kijk);
  setTimeout(kijk, 3000);
}
