// Updates voor alle onderdelen (familie, gezin, games): knop "Zoek naar updates" en automatisch één keer herladen
// als de server een nieuwer versienummer heeft (bij openen en bij terugkomen in de app/het tabblad).
// Gebruik: import('/updates.js').then(m => m.updates({ huidig: 23, bron: 'index.html', patroon: /versie (\d+)/i, knop, sleutel: 'familie' }))
export function updates({ huidig, bron, patroon, knop, sleutel }) {
  const laatste = async () => {
    try {
      const t = await (await fetch(bron + (bron.includes('?') ? '&' : '?') + 'v=' + Date.now(), { cache: 'no-store' })).text();
      return Number((t.match(patroon) || [])[1]) || null;
    } catch { return null; }
  };
  const herlaad = async () => {
    try {
      const regs = (await navigator.serviceWorker?.getRegistrations()) || [];
      await Promise.all(regs.map(r => r.update().catch(() => {})));
      if (window.caches) await Promise.all((await caches.keys()).map(k => caches.delete(k)));
    } catch {}
    location.reload();
  };
  if (knop) knop.addEventListener('click', async () => {
    const tekst = knop.textContent;
    knop.disabled = true; knop.textContent = 'Even kijken…';
    const n = await laatste();
    if (n && n <= huidig) {
      knop.textContent = 'Je hebt de nieuwste versie ✓';
      setTimeout(() => { knop.disabled = false; knop.textContent = tekst; }, 2500);
    } else herlaad();
  });
  if (location.protocol !== 'https:') return;
  const kijk = async () => {
    if (document.visibilityState !== 'visible') return;
    const n = await laatste();
    const vlag = 'updates.' + sleutel;
    if (n && n > huidig && sessionStorage.getItem(vlag) !== String(n)) { sessionStorage.setItem(vlag, String(n)); herlaad(); }
  };
  document.addEventListener('visibilitychange', kijk);
  setTimeout(kijk, 3000);
}
