// Eten: weekmenu, gewicht en sport, sporten, boodschappenlijst en recepten.
// Los van Gezin (eigen map, eigen versienummer), zodat het later makkelijk naar een eigen repo of andere app kan.
// Inloggen via familie.vandokkumburg.com (sessie.js): zonder inlog of zonder het vinkje Eten ga je naar de beginpagina.
// Dezelfde Supabase-tabellen als voorheen in Gezin: menu_plan, shopping_items, catalog_items (gedeeld)
// en weight_log, sport_log, health_day, health_settings (alleen eigen gegevens).
import * as gedeeld from '../sessie.js';
import { mountMenu, cleanPlan, freshPlan, menuShopping, cleanDishes } from './menu.js';
import { mountRecepten, byId as recipeById, recipeShopping } from './recepten.js';
import { mountKettlebell } from './kettlebell.js';
import { mountGezond, nudge, iso } from './gezond.js';
// Naar boven: alleen het middenstuk (#scroll) scrolt, zie styles.css onderaan.
const toTop = () => (document.getElementById('scroll') || window).scrollTo(0, 0);

// ---------- Helpers ----------
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ICON_CHECK = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const ICON_X = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const ICON_REPEAT = '<svg viewBox="0 0 24 24"><path d="M17 2l3 3-3 3"/><path d="M4 11V9a4 4 0 0 1 4-4h12M7 22l-3-3 3-3"/><path d="M20 13v2a4 4 0 0 1-4 4H4"/></svg>';
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2600); }
function confirmTwice(btn, label, fn) {
  if (btn.dataset.sure) { delete btn.dataset.sure; btn.classList.remove('sure'); btn.textContent = label; fn(); return; }
  btn.dataset.sure = 1; btn.classList.add('sure'); btn.textContent = 'Zeker? Tik nog een keer';
  setTimeout(() => { if (btn.dataset.sure) { delete btn.dataset.sure; btn.classList.remove('sure'); btn.textContent = label; } }, 3000);
}

// ---------- Vaste gegevens ----------
const CAT_ORDER = ['Groente', 'Fruit', 'Zuivel', 'Vlees, vis & eieren', 'Brood, granen & aardappelen', 'Basis', 'Huishouden', 'Verzorging', 'Overig'];
const DEFAULT_CATALOG = {
  Huishouden: ['WC-papier', 'Keukenpapier', 'Afwasmiddel', 'Vaatwastabletten', 'Wasmiddel', 'Wasverzachter', 'Vuilniszakken', 'Allesreiniger', 'Schoonmaakdoekjes', 'Sponsjes', 'Aluminiumfolie', 'Vershoudfolie', 'Bakpapier', 'Batterijen'],
  Verzorging: ['Tandpasta', 'Tandenborstels', 'Douchegel', 'Shampoo', 'Deodorant', 'Scheermesjes', 'Handzeep', 'Zonnebrand', 'Wattenstaafjes'],
  Basis: ['Koffie', 'Thee', 'Melk', 'Eieren', 'Brood', 'Boter', 'Water', 'Cola Zero', 'Olijfolie', 'Zout', 'Peper', 'Suiker']
};

// ---------- Supabase ----------
const sb = gedeeld.sb;
const MENU_ID = 'frans-v2';
const HEALTH = ['weight_log', 'sport_log', 'health_settings'], healthMissing = {};
let healthDayMissing = false;
const S = { shopping_items: [], catalog_items: [], menu_plan: [], weight_log: [], sport_log: [], health_settings: [], health_day: [] };
const ORDER = { shopping_items: 'created_at', catalog_items: 'name', menu_plan: 'id', weight_log: 'day', sport_log: 'day', health_settings: 'owner', health_day: 'day' };

async function load(t) {
  const { data, error } = await sb.from(t).select('*').order(ORDER[t], { ascending: true });
  // Gezond: ontbreekt een tabel, dan rustig verder (Gezond toont dan zelf een melding)
  if (HEALTH.includes(t)) healthMissing[t] = !!error;
  if (t === 'health_day') healthDayMissing = !!error;
  if (error) { if (t !== 'health_day' && !HEALTH.includes(t)) toast('Laden mislukt: ' + error.message); return; }
  S[t] = data || [];
}
async function run(promise, okMsg) {
  const { error } = await promise;
  if (error) { toast('Niet gelukt: ' + error.message); return false; }
  if (okMsg) toast(okMsg);
  return true;
}

// ---------- Inloggen (via de familiepagina) ----------
let userId = null;
$('#logout').addEventListener('click', () => gedeeld.uitloggen());
gedeeld.sb.auth.onAuthStateChange(event => { if (event === 'SIGNED_OUT') location.href = gedeeld.PORTAAL; });
gedeeld.eisToegang('eten').then(ik => { userId = ik.id; $('#app').hidden = false; start(); });

// ---------- Navigatie ----------
const VIEWS = { menu: 'Weekmenu', gezond: 'Gewicht en sport', boodschappen: 'Boodschappen', sporten: 'Sporten', recepten: 'Receptenboekje' };
// Oude link #kettlebell heet #sporten
if (location.hash === '#kettlebell') history.replaceState(null, '', '#sporten');
const current = () => (location.hash.slice(1) in VIEWS ? location.hash.slice(1) : 'menu');
function route() {
  const v = current();
  for (const k in VIEWS) $('#view-' + k).hidden = k !== v;
  document.querySelectorAll('.tabs a').forEach(a => { if (a.dataset.v === v) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  $('#viewTitle').textContent = VIEWS[v];
  render(v); showNudge(); toTop();
}
window.addEventListener('hashchange', route);

// Niet opnieuw tekenen terwijl iemand in een lijst aan het typen is
let pending = false;
function render(v = current()) {
  if (!menu) return;
  const list = $('#view-' + v);
  const a = document.activeElement;
  if (a && list.contains(a) && a.closest('.list') && /INPUT|TEXTAREA/.test(a.tagName)) { pending = true; return; }
  ({ boodschappen: renderShop, menu: () => menu.render(), gezond: () => gezond.render(), recepten: () => recepten.render(), sporten: () => kettlebell.render() })[v]();
}
document.addEventListener('focusout', () => setTimeout(() => { if (pending) { pending = false; render(); } }, 50));

// ---------- Start ----------
let menu, gezond, recepten, kettlebell;
async function start() {
  fillShopForm();
  menu = mountMenu($('#menuRoot'), { getPlan, setPlan, toShopping: menuToShopping, getEaten, setEaten, getDefault, setDefault, getDishes, setDishes,
    recipeName: id => (recipeById(id) || {}).n || '', openRecipe: (id, day) => { recepten.show(id, day); location.hash = 'recepten'; } });
  recepten = mountRecepten($('#receptenRoot'), { getPlan, setPlan, getDishes, setDishes, addToShopping: recipeToShopping, toast });
  kettlebell = mountKettlebell({ root: $('#kettlebellRoot'), esc, toast, today: () => iso(new Date()),
    hasKracht: day => S.sport_log.some(r => r.owner === userId && r.day === day && r.kind === 'kracht'), markKracht: day => toggleSport(day, 'kracht', true),
    getSport: () => S.sport_log.filter(r => r.owner === userId), toggleSport, setMinutes });
  // Pushmeldingen (wegen, padel, bewegen, weekoverzicht) zet je aan in Gezin: één abonnement per telefoon, anders komt alles dubbel
  gezond = mountGezond($('#gezondRoot'), { get: healthData, saveWeight, deleteWeight, toggleSport, saveSettings, saveDay, setMinutes, openDialog,
    push: null, pushLink: '../gezin/#meer' });
  route();
  await Promise.all(Object.keys(S).map(load));
  fillShopPick(); route();
  // Live bijwerken
  const timers = {};
  sb.channel('eten').on('postgres_changes', { event: '*', schema: 'public' }, p => {
    const t = p.table; if (!(t in S)) return;
    clearTimeout(timers[t]);
    timers[t] = setTimeout(async () => { await load(t); if (t === 'catalog_items') fillShopPick(); render(); showNudge(); }, 250);
  }).subscribe();
  // Bijwerken als de app weer naar voren komt (telefoon uit slaapstand)
  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState === 'visible') { await Promise.all(Object.keys(S).map(load)); fillShopPick(); render(); showNudge(); }
  });
}

// ---------- Gezond (gewicht en sport, alleen eigen gegevens) ----------
function healthData() {
  return { missing: HEALTH.some(t => healthMissing[t]), weights: S.weight_log.filter(r => r.owner === userId), sport: S.sport_log.filter(r => r.owner === userId), settings: S.health_settings.find(r => r.owner === userId),
    days: S.health_day.filter(r => r.owner === userId), daysMissing: healthDayMissing };
}
// Water en snacks per dag (health_day). Eerst lokaal bijwerken, zodat tikken meteen zichtbaar is.
async function saveDay(day, v) {
  const cur = S.health_day.find(r => r.owner === userId && r.day === day);
  const row = { owner: userId, day, water: cur?.water ?? 0, snacks: cur?.snacks ?? {}, sleep: cur?.sleep ?? null, waist_cm: cur?.waist_cm ?? null, sleep_hours: cur?.sleep_hours ?? null, sleep_note: cur?.sleep_note ?? null, ...v, updated_at: new Date().toISOString() };
  if (cur) Object.assign(cur, row); else S.health_day.push(row);
  if (!await run(sb.from('health_day').upsert(row), '')) await load('health_day');
}
async function saveWeight(day, kg) {
  const ok = await run(sb.from('weight_log').upsert({ owner: userId, day, kg }), 'Gewicht opgeslagen');
  if (ok) { await load('weight_log'); showNudge(); } return ok;
}
async function deleteWeight(day) {
  if (await run(sb.from('weight_log').delete().eq('owner', userId).eq('day', day), 'Gewicht gewist')) await load('weight_log');
}
// "Niets extra" (kind 'niets') en echte sporten sluiten elkaar uit: de ene aanzetten haalt de andere weg.
async function toggleSport(day, kind, on) {
  const q = on ? sb.from('sport_log').upsert({ owner: userId, day, kind }) : sb.from('sport_log').delete().eq('owner', userId).eq('day', day).eq('kind', kind);
  if (on) {
    const weg = kind === 'niets' ? sb.from('sport_log').delete().eq('owner', userId).eq('day', day).neq('kind', 'niets')
      : sb.from('sport_log').delete().eq('owner', userId).eq('day', day).eq('kind', 'niets');
    if (!await run(weg, '')) return;
  }
  if (await run(q, on ? (kind === 'niets' ? 'Genoteerd: niets extra vandaag' : 'Lekker bezig!') : '')) { await load('sport_log'); showNudge(); }
}
// Optioneel: hoeveel minuten gewandeld of gelopen (sport_log.minutes); het vinkje blijft gewoon staan
async function setMinutes(day, kind, minutes) {
  if (await run(sb.from('sport_log').upsert({ owner: userId, day, kind, minutes }), minutes ? minutes + ' minuten bewaard' : '')) await load('sport_log');
}
async function saveSettings(v, quiet) {
  const ok = await run(sb.from('health_settings').upsert({ owner: userId, ...v, updated_at: new Date().toISOString() }), quiet ? '' : 'Opgeslagen');
  if (ok) { await load('health_settings'); gezond.render(); showNudge(); } return ok;
}
// Duwtje bovenaan de app ("Heb je vandaag al bewogen?"); wegtikken geldt voor de rest van de dag
const nudgeKey = id => 'gz-nudge-' + iso(new Date()) + '-' + id;
function showNudge() {
  const el = $('#nudge'); if (!el || !userId) return;
  const h = healthData(), n = current() === 'gezond' || h.missing ? null : nudge(h);
  let hidden = false; try { hidden = n && localStorage.getItem(nudgeKey(n.id)); } catch (e) {}
  el.hidden = !n || !!hidden;
  if (n && !hidden) { $('#nudgeText').textContent = n.text; el.dataset.id = n.id; }
}
$('#nudgeGo').addEventListener('click', () => { location.hash = 'gezond'; });
$('#nudgeClose').addEventListener('click', () => { try { localStorage.setItem(nudgeKey($('#nudge').dataset.id), '1'); } catch (e) {} showNudge(); });
setInterval(showNudge, 5 * 60 * 1000);

// ---------- Weekmenu ----------
function getPlan() { const row = S.menu_plan.find(r => r.id === MENU_ID); return row ? cleanPlan(row.plan) : freshPlan(); }
let planTimer;
function setPlan(plan) {
  const row = S.menu_plan.find(r => r.id === MENU_ID);
  if (row) row.plan = plan; else S.menu_plan.push({ id: MENU_ID, plan });
  clearTimeout(planTimer);
  planTimer = setTimeout(() => run(sb.from('menu_plan').upsert({ id: MENU_ID, plan, updated_at: new Date().toISOString() })), 600);
}
// Eigen standaardmenu (via "Maak standaardmenu"); zonder opgeslagen versie geldt het ingebouwde standaardmenu
const DEFAULT_ID = MENU_ID + '-standaard';
function getDefault() { const row = S.menu_plan.find(r => r.id === DEFAULT_ID); return row ? cleanPlan(row.plan) : freshPlan(); }
function setDefault(plan) {
  const row = S.menu_plan.find(r => r.id === DEFAULT_ID);
  if (row) row.plan = plan; else S.menu_plan.push({ id: DEFAULT_ID, plan });
  run(sb.from('menu_plan').upsert({ id: DEFAULT_ID, plan, updated_at: new Date().toISOString() }));
  toast('Opgeslagen als standaardmenu');
}
const EATEN_ID = MENU_ID + '-gegeten';
function getEaten() { const row = S.menu_plan.find(r => r.id === EATEN_ID); return row && row.plan && !Array.isArray(row.plan) ? row.plan : {}; }
function setEaten(obj) {
  const row = S.menu_plan.find(r => r.id === EATEN_ID);
  if (row) row.plan = obj; else S.menu_plan.push({ id: EATEN_ID, plan: obj });
  run(sb.from('menu_plan').upsert({ id: EATEN_ID, plan: obj, updated_at: new Date().toISOString() }));
}
// Vaste avondmaaltijden (gedeelde ideeënlijst); zonder opgeslagen versie gelden de ingebouwde gerechten
const DISHES_ID = MENU_ID + '-gerechten';
function getDishes() { const row = S.menu_plan.find(r => r.id === DISHES_ID); return cleanDishes(row ? row.plan : null); }
function setDishes(list) {
  const row = S.menu_plan.find(r => r.id === DISHES_ID);
  if (row) row.plan = list; else S.menu_plan.push({ id: DISHES_ID, plan: list });
  run(sb.from('menu_plan').upsert({ id: DISHES_ID, plan: list, updated_at: new Date().toISOString() }));
}
// Zelfde product = zelfde naam zonder de Spaanse naam tussen haakjes ("Kipfilet (la pechuga de pollo)" = "Kipfilet",
// maar "Kipfilet (beleg)" blijft apart)
const shopKey = n => String(n).toLowerCase().replace(/\s*\((el|la|los|las|un|una|unos|unas) [^)]*\)/g, '').replace(/\s+/g, ' ').trim();
// Hoeveelheden samenvoegen; twee keer precies hetzelfde wordt "2× ..."
const joinQty = (...parts) => {
  const m = new Map(); parts.filter(Boolean).forEach(q => m.set(q, (m.get(q) || 0) + 1));
  return [...m].map(([q, n]) => (n > 1 ? n + '× ' : '') + q).join(' + ');
};
// Zet producten op de lijst zonder dubbele items. Dubbel binnen de nieuwe lijst: één regel, hoeveelheden samen.
// Staat het al open op de lijst: bij een recept komt de hoeveelheid bij die regel (één keer), bij het menu blijft die regel zoals hij is.
// Wat al in de kar ligt, telt niet mee. Geeft { added, merged } terug, of null als het misging.
async function addShopping(items, source) {
  const batch = new Map();
  items.forEach(i => {
    const k = shopKey(i.name), cur = batch.get(k);
    if (!cur) batch.set(k, { name: i.name, parts: [i.qty], category: i.category || 'Overig' });
    else { cur.parts.push(i.qty); if (i.name.length > cur.name.length) { cur.name = i.name; cur.category = i.category || cur.category; } }
  });
  batch.forEach(i => { i.qty = joinQty(...i.parts); delete i.parts; });
  const open = new Map(S.shopping_items.filter(i => !i.checked).map(i => [shopKey(i.name), i]));
  const fresh = [], merged = [];
  batch.forEach((i, k) => { const ex = open.get(k); if (ex) merged.push([ex, i]); else fresh.push(i); });
  if (fresh.length && !await run(sb.from('shopping_items').insert(fresh.map(i => ({ ...i, source }))))) return null;
  // Hetzelfde recept nog een keer: die hoeveelheid staat er al bij, dus niet verdubbelen
  if (source !== 'menu') for (const [ex, i] of merged) if (i.qty && !(ex.qty || '').includes(i.qty)) await run(sb.from('shopping_items').update({ qty: joinQty(ex.qty, i.qty) }).eq('id', ex.id));
  await load('shopping_items');
  return { added: fresh.length, merged: merged.length };
}
const shopMsg = (r, wat) => (r.added ? r.added + ' ' + wat + ' op de lijst gezet' : 'Niets nieuws op de lijst')
  + (r.merged ? ', ' + r.merged + (r.merged === 1 ? ' stond' : ' stonden') + ' er al op' : '');
// Ingrediënten uit het receptenboekje: komen erbij (source 'recept'), de rest van de lijst blijft staan
async function recipeToShopping(items) {
  const r = await addShopping(items, 'recept'); if (!r) return false;
  toast(shopMsg(r, 'ingrediënten'));
  return true;
}
// Het hele weekmenu (7 dagen vooruit). Wat het menu eerder neerzette en nog open staat, wordt vervangen,
// zodat nog een keer tikken na een wijziging niets dubbel zet. Dagen met een recept nemen de ingrediënten van dat recept mee.
async function menuToShopping() {
  const items = menuShopping(getPlan(), id => { const x = recipeById(id); return x ? recipeShopping(x) : null; });
  if (!await run(sb.from('shopping_items').delete().eq('source', 'menu').eq('checked', false))) return;
  S.shopping_items = S.shopping_items.filter(i => i.source !== 'menu' || i.checked);
  const r = await addShopping(items, 'menu'); if (!r) return;
  toast(shopMsg(r, 'producten uit het menu'));
  location.hash = 'boodschappen';
}

// ---------- Boodschappen ----------
function fillShopForm() {
  $('#shopCat').innerHTML = CAT_ORDER.map(c => `<option${c === 'Overig' ? ' selected' : ''}>${c}</option>`).join('');
  fillShopPick();
}
function fillShopPick() {
  const sel = $('#shopPick'), keep = sel.value;
  const own = S.catalog_items.map(c => `<option value="c:${esc(c.id)}">${esc(c.name)}</option>`).join('');
  sel.innerHTML = '<option value="">Kies iets of typ zelf…</option>'
    + Object.entries(DEFAULT_CATALOG).map(([cat, list]) => `<optgroup label="${cat}">${list.map(n => `<option value="d:${cat}:${esc(n)}">${esc(n)}</option>`).join('')}</optgroup>`).join('')
    + (own ? `<optgroup label="Onze eigen items">${own}</optgroup>` : '')
    + '<option value="__eigen">Iets anders…</option>';
  if ([...sel.options].some(o => o.value === keep)) sel.value = keep;
}
$('#shopPick').addEventListener('change', e => {
  const custom = e.target.value === '__eigen';
  $('#shopCustom').hidden = !custom;
  if (custom) $('#shopName').focus();
});
$('#shopAdd').addEventListener('submit', async e => {
  e.preventDefault();
  const v = $('#shopPick').value; let name = '', category = 'Overig';
  if (v === '__eigen') {
    name = $('#shopName').value.trim(); category = $('#shopCat').value;
    if (!name) { $('#shopName').focus(); return; }
    if ($('#shopRemember').checked && !S.catalog_items.some(c => c.name.toLowerCase() === name.toLowerCase()))
      run(sb.from('catalog_items').insert({ name, category }));
  } else if (v.startsWith('d:')) { const [, cat, ...rest] = v.split(':'); category = cat; name = rest.join(':'); }
  else if (v.startsWith('c:')) { const c = S.catalog_items.find(x => x.id === v.slice(2)); if (c) { name = c.name; category = c.category; } }
  if (!name) { toast('Kies eerst wat er op de lijst moet'); return; }
  const row = { name, category, qty: $('#shopQty').value.trim(), source: 'eigen' };
  if (await run(sb.from('shopping_items').insert(row))) {
    await load('shopping_items'); renderShop(); toast(name + ' toegevoegd');
    $('#shopPick').value = ''; $('#shopQty').value = ''; $('#shopName').value = ''; $('#shopCustom').hidden = true;
  }
});
function itemRow(i) {
  const meta = i.qty || '';
  return `<li class="item${i.checked ? ' done' : ''}" data-id="${esc(i.id)}">
    <button class="tick" data-act="tick" aria-label="${i.checked ? 'Niet afgevinkt maken' : 'Afvinken'}: ${esc(i.name)}"><span>${ICON_CHECK}</span></button>
    <div class="txt" data-act="tick"><b>${esc(i.name)}</b>${meta ? `<small>${esc(meta)}</small>` : ''}</div>
    <button class="mini${i.recurring ? ' on' : ''}" data-act="repeat" aria-pressed="${!!i.recurring}" aria-label="Elke week" title="Elke week terug">${ICON_REPEAT}</button>
    <button class="mini" data-act="del" aria-label="Verwijderen: ${esc(i.name)}">${ICON_X}</button></li>`;
}
function renderShop() {
  const items = S.shopping_items;
  const open = items.filter(i => !i.checked), done = items.filter(i => i.checked);
  const groups = CAT_ORDER.map(c => [c, open.filter(i => (CAT_ORDER.includes(i.category) ? i.category : 'Overig') === c)]).filter(g => g[1].length);
  $('#shopList').innerHTML = (open.length
    ? groups.map(([c, list]) => `<div class="group"><h3>${esc(c)}</h3><ul class="items">${list.map(itemRow).join('')}</ul></div>`).join('')
    : `<p class="empty">${S.shopping_items.length ? 'Alles is binnen. Lekker gewerkt!' : 'De lijst is nog leeg. Voeg hierboven iets toe of zet het weekmenu op de lijst.'}</p>`)
    + (done.length ? `<div class="cart-head"><h3>In de kar (${done.length})</h3></div><ul class="items">${done.map(itemRow).join('')}</ul>` : '');
}
$('#shopList').addEventListener('click', async e => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const id = el.closest('.item').dataset.id, it = S.shopping_items.find(i => i.id === id); if (!it) return;
  const act = el.dataset.act;
  if (act === 'tick') { it.checked = !it.checked; renderShop(); run(sb.from('shopping_items').update({ checked: it.checked }).eq('id', id)); }
  if (act === 'repeat') { it.recurring = !it.recurring; renderShop(); run(sb.from('shopping_items').update({ recurring: it.recurring }).eq('id', id), it.recurring ? 'Komt elke week terug' : 'Niet meer elke week'); }
  if (act === 'del') { S.shopping_items = S.shopping_items.filter(i => i.id !== id); renderShop(); run(sb.from('shopping_items').delete().eq('id', id)); }
});
$('#shopNewWeek').addEventListener('click', e => confirmTwice(e.currentTarget, 'Nieuwe week', async () => {
  await run(sb.from('shopping_items').delete().eq('checked', true).eq('recurring', false));
  await run(sb.from('shopping_items').update({ checked: false }).eq('recurring', true));
  await load('shopping_items'); renderShop(); toast('Klaar voor een nieuwe week');
}));
$('#shopClear').addEventListener('click', e => {
  if (!S.shopping_items.length) { toast('De lijst is al leeg'); return; }
  confirmTwice(e.currentTarget, 'Lijst leegmaken', async () => {
    // Alles van de lijst af, ook "In de kar" en "elke week". De keuzelijst (catalog_items) blijft staan.
    if (!await run(sb.from('shopping_items').delete().not('id', 'is', null))) return;
    await load('shopping_items'); renderShop(); toast('De lijst is leeg');
  });
});
$('#shopShare').addEventListener('click', async () => {
  const open = S.shopping_items.filter(i => !i.checked);
  if (!open.length) { toast('Er staat niets open op de lijst'); return; }
  const cat = i => (CAT_ORDER.includes(i.category) ? i.category : 'Overig');
  const text = 'Boodschappen\n' + CAT_ORDER.map(c => {
    const l = open.filter(i => cat(i) === c); return l.length ? `\n${c}\n` + l.map(i => '- ' + i.name + (i.qty ? ' (' + i.qty + ')' : '')).join('\n') : '';
  }).join('');
  try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); toast('Lijst gekopieerd'); } }
  catch (err) { if (err && err.name !== 'AbortError') toast('Delen lukte niet'); }
});

// ---------- Dialoog ----------
function openDialog({ title, fields, onSave, onDelete }) {
  const dlg = $('#dlg');
  $('#dlgTitle').textContent = title;
  $('#dlgFields').innerHTML = fields.map(f => {
    const id = 'f-' + f.name, v = esc(f.value ?? '');
    if (f.type === 'textarea') return `<label for="${id}">${f.label}<textarea id="${id}" name="${f.name}">${v}</textarea></label>`;
    if (f.type === 'select') return `<label for="${id}">${f.label}<select id="${id}" name="${f.name}">${f.options.map(o => `<option${o === f.value ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select></label>`;
    if (f.type === 'file') return `<label for="${id}">${f.label}<input id="${id}" name="${f.name}" type="file" accept="${esc(f.accept || 'image/*')}"></label>`;
    if (f.type === 'checkbox') return `<label class="check" style="margin-bottom:12px"><input type="checkbox" name="${f.name}"${f.value ? ' checked' : ''}> ${f.label}</label>`;
    return `<label for="${id}">${f.label}<input id="${id}" name="${f.name}" type="${f.type || 'text'}" value="${v}"${f.required ? ' required' : ''}${f.inputmode ? ` inputmode="${f.inputmode}"` : ''}${f.list ? ` list="${id}-list"` : ''} autocomplete="off">${f.list ? `<datalist id="${id}-list">${f.list.map(o => `<option value="${esc(o)}">`).join('')}</datalist>` : ''}</label>`;
  }).join('');
  const del = $('#dlgDelete'); del.hidden = !onDelete; del.textContent = 'Verwijderen'; delete del.dataset.sure; del.classList.remove('sure');
  del.onclick = () => confirmTwice(del, 'Verwijderen', async () => { dlg.close(); await onDelete(); });
  $('#dlgCancel').onclick = () => dlg.close();
  $('#dlgForm').onsubmit = async e => {
    e.preventDefault();
    const fd = new FormData($('#dlgForm')), out = {};
    fields.forEach(f => { out[f.name] = f.type === 'checkbox' ? fd.has(f.name) : f.type === 'file' ? (fd.get(f.name)?.size ? fd.get(f.name) : null) : String(fd.get(f.name) ?? '').trim(); });
    if (await onSave(out) !== false) dlg.close();
  };
  dlg.showModal();
  const first = $('#dlgFields input, #dlgFields textarea'); if (first && !fields[0].value) first.focus();
}


// Knop "Zoek naar updates" (onderaan) en automatisch herladen bij een nieuwere versie; gedeeld bestand van familie.
import('../updates.js').then(m => m.updates({
  huidig: Number(document.getElementById('versieNr').textContent.match(/\d+/)[0]),
  bron: 'index.html', patroon: /id="versieNr">versie (\d+)/, knop: document.getElementById('updates'), sleutel: 'eten',
})).catch(() => {});


// iOS: na een keuzelijst of het toetsenbord blijft de pagina soms een stukje verschoven. Zet hem terug.
document.addEventListener('focusout', () => setTimeout(() => { if (window.scrollY) window.scrollTo(0, 0); }, 60));
