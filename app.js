(async () => {
const $ = i => document.getElementById(i), S = window.SKJEMA, O = window.OPPSETT || {};
const nf = (n, d = 1) => Number(n).toLocaleString('nb-NO', { maximumFractionDigits: d });
const el = (t, x, c) => { const e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e; };
const si = t => { $('status').textContent = t; $('status').hidden = !t; };
const norsk = d => String(d || '').split('-').reverse().join('.');
const idag = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(x => String(x).padStart(2, '0')).join('-'); };
const G = await (await fetch('data/gard.json')).json();
const D = { skifte: [] }; for (const k in S) D[k] = [];

/* ---------- lagring: Supabase når config.js er fylt ut, ellers bare denne nettleseren ---------- */
const sb = O.url && O.anon ? window.supabase.createClient(O.url, O.anon) : null;
let inne = !sb;
const lokal = { les() { try { return JSON.parse(localStorage.getItem('sogge') || '{}'); } catch { return {}; } }, skriv() { localStorage.setItem('sogge', JSON.stringify(D)); } };
async function hent() {
  if (!sb) { const l = lokal.les(); for (const k in D) D[k] = l[k] || []; return; }
  for (const k in D) { const { data, error } = await sb.from(k).select('*').limit(5000); if (error) throw error; D[k] = data; }
}
async function lagre(tabell, rad) {
  if (sb) { const q = tabell === 'skifte' ? sb.from(tabell).upsert(rad) : sb.from(tabell).insert(rad); const { data, error } = await q.select().single(); if (error) throw error; rad = data; }
  else rad = { id: crypto.randomUUID(), ...rad };
  D[tabell] = D[tabell].filter(r => r.id !== rad.id).concat(rad); if (!sb) lokal.skriv();
}
async function slett(tabell, id) {
  if (sb) { const { error } = await sb.from(tabell).delete().eq('id', id); if (error) throw error; }
  D[tabell] = D[tabell].filter(r => r.id !== id); if (!sb) lokal.skriv();
}

/* ---------- kart ---------- */
const map = L.map('map', { crs: L.CRS.Simple, minZoom: -4, maxZoom: 2, zoomSnap: .25 }); map.attributionControl.setPrefix(false);
map.createPane('grovt').style.zIndex = 150; // under det skarpe kartet, vises bare til det er lastet
L.imageOverlay('data/kart.jpg', [[8900, 800], [14400, 4900]], { pane: 'grovt' }).addTo(map);
const Topo = L.GridLayer.extend({ createTile(c, ferdig) {
  const s = 256 / 2 ** c.z, x = 430000 + c.x * s, y = 6920000 - c.y * s, im = new Image(); im.alt = '';
  im.onload = () => ferdig(null, im); im.onerror = () => { im.style.display = 'none'; ferdig(null, im); };
  im.src = 'https://wms.geonorge.no/skwms1/wms.topograatone?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=topograatone&STYLES=&CRS=EPSG:25832&FORMAT=image/png&WIDTH=256&HEIGHT=256&BBOX=' + [x, y - s, x + s, y].join();
  return im; } });
new Topo({ minZoom: -3, maxZoom: 2, attribution: '© Kartverket, NIBIO, NGU, NVE, Miljødirektoratet, Riksantikvaren' }).addTo(map);
const flate = {}, pa = {};
let valgt = null, filter = {};
const info = f => D.skifte.find(s => s.id === f.id) || {};
const navn = f => info(f).navn || f.navn;
for (const f of G.felt) { flate[f.id] = L.polygon(f.p.map(([x, y]) => [y, x])).addTo(map).on('click', () => velg(f.id)); flate[f.id].bindTooltip(() => el('span', navn(f) + ', ' + nf(f.daa) + ' dekar')); }
const alle = () => map.fitBounds(L.featureGroup(Object.values(flate)).getBounds(), { padding: [14, 14] }); alle();

/* ---------- kartlag: bare lag som har data på eiendommen ligger i gard.json ---------- */
for (const g of [...new Set(G.lag.map(l => l.gruppe))]) {
  $('lag').append(el('h3', g));
  for (const l of G.lag.filter(l => l.gruppe === g)) {
    const r = el('label', null, 'lagrad'), c = el('input'); c.type = 'checkbox'; const tg = el('div', null, 'tegn m'); tg.hidden = true;
    for (const [n, f] of l.tegn) { const s = el('span', n), i = el('i'); i.style.background = f; s.prepend(i); tg.append(s); }
    tg.append(el('span', [l.merk, l.kilde].filter(Boolean).join(' ')));
    c.onchange = () => { tg.hidden = !c.checked; if (c.checked) pa[l.id] = L.imageOverlay('data/lag/' + l.id + '.png', [[7900, 500], [14300, 4700]], { opacity: .7, className: 'lagbilde', zIndex: 5 }).addTo(map); else { pa[l.id].remove(); delete pa[l.id]; } stil(); };
    r.append(c, l.navn, el('span', ' ' + nf(l.daa, 0) + ' daa', 'm')); $('lag').append(r, tg);
  }
}

/* ---------- filter: vises bare når det faktisk skiller jordene ---------- */
const grad = p => p >= 75 ? 'mesteparten' : p >= 25 ? 'deler' : 'litt';
const FAS = [['type', 'Type', f => f.type], ['vekst2021', 'Vekst i 2021, sett fra satellitt', f => f.vekst2021], ['losmasse', 'Løsmasser', f => f.losmasse], ['bygg', 'Klima for bygg', f => f.bygg],
  ['berort', 'Minst en firedel av jordet er', f => G.lag.filter(l => (f.andel[l.id] || 0) >= 25).map(l => l.navn)]];
const treff = f => FAS.every(([k, , v]) => !filter[k] || [].concat(v(f)).includes(filter[k]));
function tegnFilter() {
  $('filter').replaceChildren(); const d = el('details'); d.open = $('filter').dataset.apen === '1'; d.ontoggle = () => $('filter').dataset.apen = d.open ? '1' : '';
  const n = Object.values(filter).filter(Boolean).length; d.append(el('summary', 'Filtrer jordene' + (n ? ' (' + n + ')' : '')));
  for (const [k, l, v] of FAS) { const vs = [...new Set(G.felt.flatMap(v).filter(Boolean))]; if (vs.length < 2) continue; d.append(el('div', l, 'm')); const c = el('div', null, 'chips');
    for (const x of vs) { const b = el('button', x); b.setAttribute('aria-pressed', filter[k] === x); b.onclick = () => { filter[k] = filter[k] === x ? null : x; tegn(); }; c.append(b); } d.append(c); }
  $('filter').append(d);
}
function stil() { const lag = Object.keys(pa).length; for (const f of G.felt) { const t = treff(f), v = valgt === f.id; flate[f.id].setStyle({ color: v ? '#c8102e' : '#26301c', weight: v ? 5 : 2, opacity: t ? 1 : .25, fillColor: f.type === 'Beite' ? '#a5cf6b' : '#e8a900', fillOpacity: !t ? .05 : lag ? .05 : .55 }); } }

/* ---------- jord og logg ---------- */
const hendelser = id => Object.keys(S).flatMap(k => D[k].filter(r => !id || r.skifte_id === id).map(r => ({ k, r }))).sort((a, b) => String(b.r.dato).localeCompare(String(a.r.dato)));
const linje = (k, r) => S[k].felt.filter(f => f.n !== 'dato' && f.n !== 'hvorfor' && r[f.n] != null && r[f.n] !== '').map(f => f.l.split(',')[0] + ': ' + (f.t === 'tall' ? nf(r[f.n], 2) : r[f.n])).join(' · ');
function tegn() {
  stil(); tegnFilter(); const t = G.felt.filter(treff).sort((a, b) => b.daa - a.daa);
  $('sum').textContent = t.length + ' jorder, ' + nf(t.reduce((a, f) => a + f.daa, 0)) + ' dekar';
  $('liste').replaceChildren(...t.map(f => { const b = el('button', null, 'post'), n = hendelser(f.id).length; b.append(el('b', navn(f)), el('span', (n ? n + ' i logg · ' : '') + nf(f.daa) + ' daa', 'm')); b.onclick = () => velg(f.id); return b; }));
  tegnSkifte(); tegnLogg();
}
function velg(id) { valgt = id; tegn(); map.fitBounds(flate[id].getBounds(), { maxZoom: 0, padding: [50, 50] }); if (innerWidth <= 800) scrollTo(0, 0); }
function tegnSkifte() {
  const f = G.felt.find(f => f.id === valgt), b = $('skifte'); b.hidden = !f; $('oversikt').hidden = !!f; if (!f) return; b.replaceChildren();
  const til = el('button', 'Alle jorder'); til.onclick = () => { valgt = null; tegn(); alle(); }; const h = el('h2', navn(f));
  const nn = el('button', 'Endre navn'); nn.disabled = !inne; nn.onclick = () => dialog('Endre navn', [{ n: 'navn', l: 'Hva kaller dere jordet?', t: 'tekst', p: 1 }], { navn: navn(f) }, r => lagre('skifte', { id: f.id, navn: r.navn }));
  const dl = el('dl', null, 'fakta'), rad = (a, c) => { if (c) dl.append(el('dt', a), el('dd', c)); };
  rad('Areal', nf(f.daa) + ' dekar, ' + (f.type === 'Beite' ? 'innmarksbeite' : 'fulldyrka jord')); rad('Gnr./bnr.', f.gbnr); rad('Vekst i 2021', f.vekst2021 && f.vekst2021 + ', tolket fra satellitt'); rad('Løsmasser', f.losmasse); rad('Klima for bygg', f.bygg);
  for (const l of G.lag) if (f.andel[l.id]) rad(l.navn, grad(f.andel[l.id]));
  b.append(til, h, nn, dl);
  b.append(el('h3', 'Legg inn')); const v = el('div', null, 'valg');
  for (const k in S) if (!S[k].felles) { const x = el('button', S[k].navn); x.disabled = !inne; x.onclick = () => ny(k, f); v.append(x); } b.append(v);
  const aar = [...new Set(D.gjodsling.filter(r => r.skifte_id === f.id).map(r => r.dato.slice(0, 4)))].sort().reverse(), av = D.hosting.filter(r => r.skifte_id === f.id && r.kg && r.vann != null);
  if (aar.length || av.length) { b.append(el('h3', 'Regnet ut')); const u = el('dl', null, 'fakta');
    for (const y of aar) { const s = p => D.gjodsling.filter(r => r.skifte_id === f.id && r.dato.startsWith(y)).reduce((a, r) => a + r.areal * r.mengde * r[p] / 100, 0) / f.daa; u.append(el('dt', 'Gjødslet ' + y), el('dd', nf(s('n_pst')) + ' kg N og ' + nf(s('p_pst'), 2) + ' kg P per dekar')); }
    for (const r of av) u.append(el('dt', 'Avling ' + r.dato.slice(0, 4)), el('dd', nf(r.kg * (100 - r.vann) / 85 / r.areal, 0) + ' kg per dekar ved 15 % vann')); b.append(u); }
  b.append(el('h3', 'Logg')); const hs = hendelser(f.id); if (!hs.length) b.append(el('p', 'Ingenting lagt inn ennå.', 'm')); for (const { k, r } of hs) b.append(hendelse(k, r));
}
function hendelse(k, r) { const d = el('div', null, 'hend'), i = el('div'); i.append(el('strong', norsk(r.dato) + ' ' + S[k].navn), el('div', linje(k, r))); if (r.hvorfor) i.append(el('div', 'Hvorfor: ' + r.hvorfor, 'm'));
  const s = el('button', 'Slett'); s.disabled = !inne; s.onclick = async () => { if (!s.dataset.ok) { s.dataset.ok = 1; s.textContent = 'Sikker?'; return; } try { await slett(k, r.id); tegn(); } catch (e) { si('Fikk ikke slettet: ' + e.message); } }; d.append(i, s); return d; }

/* ---------- skjema ---------- */
function ny(k, f) { const start = { dato: idag() }; for (const x of S[k].felt) if (x.fra && f) start[x.n] = f[x.fra];
  if (k === 'sproyting' && f) { const s = D.saaing.filter(r => r.skifte_id === f.id).sort((a, b) => b.dato.localeCompare(a.dato))[0]; if (s) start.vekst = s.vekst; }
  dialog(S[k].navn + (f ? ', ' + navn(f) : ''), S[k].felt, start, async r => { if (f) r.skifte_id = f.id; if (k === 'sproyting') r.eppo = window.EPPO[r.vekst] || null; await lagre(k, r); }, S[k].info); }
function dialog(tittel, felt, start, lagreFn, tekst) {
  const d = $('dlg'), fm = el('form'); fm.append(Object.assign(el('h2', tittel, 'full'), { style: 'margin:0' })); if (tekst) fm.append(el('p', tekst, 'full m'));
  if (felt.some(f => f.krav)) fm.append(el('p', 'Felt merket med lov må stå i journalen.', 'full m'));
  for (const f of felt) { const l = el('label', null, f.t === 'lang' ? 'full' : ''), t = el('span', f.l + (f.p ? ' *' : '') + ' '); if (f.krav) t.append(el('span', 'lov', 'lov')); let i;
    if (f.t === 'valg') { i = el('select'); i.append(el('option', '')); for (const v of f.v) i.append(el('option', v)); } else if (f.t === 'lang') i = el('textarea'); else { i = el('input'); i.type = { dato: 'date', tid: 'time' }[f.t] || 'text'; if (f.t === 'tall') i.inputMode = 'decimal'; }
    i.name = f.n; i.required = !!f.p; if (f.h) i.placeholder = f.h; if (start[f.n] != null) i.value = f.t === 'tall' ? String(start[f.n]).replace('.', ',') : start[f.n]; l.append(t, i); fm.append(l); }
  const fe = el('p', '', 'full lov'), r = el('div', null, 'full rad'), ok = el('button', 'Lagre', 'hoved'), av = el('button', 'Avbryt'); av.type = 'button'; av.onclick = () => d.close(); r.append(ok, av); fm.append(fe, r);
  fm.onsubmit = async e => { e.preventDefault(); const o = {}; for (const f of felt) { let v = fm.elements[f.n].value.trim(); if (!v) continue; if (f.t === 'tall') { v = Number(v.replace(/\s/g, '').replace(',', '.')); if (!Number.isFinite(v)) { fe.textContent = f.l + ' må være et tall.'; fm.elements[f.n].focus(); return; } } o[f.n] = v; }
    ok.disabled = true; try { await lagreFn(o); d.close(); si(sb ? '' : LOK); tegn(); } catch (x) { fe.textContent = 'Fikk ikke lagret: ' + x.message; ok.disabled = false; } };
  d.replaceChildren(fm); d.showModal();
}

/* ---------- loggside ---------- */
$('ltype').append(...[['', 'Alle'], ...Object.entries(S).map(([k, s]) => [k, s.navn])].map(([v, t]) => Object.assign(el('option', t), { value: v })));
const utvalg = () => hendelser().filter(({ k, r }) => (!$('ltype').value || k === $('ltype').value) && (!$('laar').value || String(r.dato).startsWith($('laar').value)));
const felt = r => { const f = G.felt.find(f => f.id === r.skifte_id); return f ? navn(f) : 'Hele gården'; };
function tegnLogg() {
  const v = $('laar').value, aa = [...new Set(hendelser().map(h => String(h.r.dato).slice(0, 4)))]; $('laar').replaceChildren(...['', ...aa].map(a => Object.assign(el('option', a || 'Alle'), { value: a }))); $('laar').value = aa.includes(v) ? v : '';
  const u = utvalg(), w = el('div', null, 'tab'); if (!u.length) { $('ltab').replaceChildren(el('p', 'Ingenting lagt inn ennå. Velg et jorde i kartet for å begynne.', 'm')); return; }
  const t = el('table'), h = el('tr'); for (const x of ['Dato', 'Jorde', 'Type', 'Detaljer', 'Hvorfor']) h.append(el('th', x)); t.append(h);
  for (const { k, r } of u) { const q = el('tr'); for (const x of [norsk(r.dato), felt(r), S[k].navn, linje(k, r), r.hvorfor || '']) q.append(el('td', x)); t.append(q); } w.append(t); $('ltab').replaceChildren(w);
}
$('ltype').onchange = $('laar').onchange = tegnLogg; $('nylev').onclick = () => ny('levering');
$('csv').onclick = () => { const u = utvalg(), kol = ['dato', 'jorde', 'type', ...new Set(u.flatMap(({ k }) => S[k].felt.map(f => f.n)).filter(n => n !== 'dato'))]; const q = x => { x = x == null ? '' : typeof x === 'number' ? String(x).replace('.', ',') : String(x); if (/^[=+@-]/.test(x)) x = "'" + x; return '"' + x.replace(/"/g, '""') + '"'; };
  const t = '\ufeff' + [kol, ...u.map(({ k, r }) => kol.map(c => c === 'jorde' ? felt(r) : c === 'type' ? S[k].navn : r[c]))].map(r => r.map(q).join(';')).join('\r\n'); const a = el('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/csv' })); a.download = 'ostigard-logg.csv'; a.click(); };
for (const b of document.querySelectorAll('nav button')) b.onclick = () => { for (const x of document.querySelectorAll('nav button')) { const p = x === b; x.setAttribute('aria-pressed', p); $(x.dataset.v).hidden = !p; } $('nylev').disabled = !inne; map.invalidateSize(); };

/* ---------- innlogging ---------- */
const LOK = 'Prøvemodus: loggen lagres bare i denne nettleseren til databasen er koblet til.';
if (sb) {
  const oppdater = async s => { inne = !!s; $('inn').hidden = false; $('inn').textContent = s ? 'Logg ut' : 'Logg inn'; if (!s) { for (const k in D) D[k] = []; si('Logg inn for å se og føre loggen.'); } else try { await hent(); si(''); } catch (e) { si('Får ikke hentet loggen: ' + e.message); } tegn(); };
  $('inn').onclick = () => inne ? sb.auth.signOut() : dialog('Logg inn', [{ n: 'epost', l: 'E-post', t: 'tekst', p: 1 }], {}, async r => { const { error } = await sb.auth.signInWithOtp({ email: r.epost, options: { emailRedirectTo: location.href.split('#')[0] } }); if (error) throw error; setTimeout(() => si('Sjekk e-posten. Trykk på lenken der for å logge inn.')); });
  sb.auth.onAuthStateChange((_, s) => setTimeout(() => oppdater(s)));
} else { await hent(); si(LOK); }
tegn();
})();
