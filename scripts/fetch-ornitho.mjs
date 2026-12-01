// Holt die öffentlichen Meldungen von ornitho.ch (Schweiz) und schreibt data/orn.json.
// Läuft täglich über GitHub Actions. Nur für den persönlichen Gebrauch, ohne Beobachternamen.
// Aufruf: node scripts/fetch-ornitho.mjs [Tage]   (Standard: 2 Tage holen, ältere Tage bis 15 Tage behalten)
import fs from 'node:fs';

const DAYS = Math.min(15, Math.max(1, parseInt(process.argv[2] || process.env.DAYS || '2', 10)));
const KEEP = 15;
const OUT = 'data/orn.json';
const UA = 'Mozilla/5.0 (private Birding-App, 1x taeglich)';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const zh = d => new Date(d).toLocaleDateString('sv-SE', { timeZone: 'Europe/Zurich' });
const todayISO = zh(Date.now());
const [Y, M, D] = todayISO.split('-');
const RAR = { verycommon: 5, common: 4, unusual: 3, rare: 2, veryrare: 1, never: 0 };

let cookie = '';
async function get(url) {
  const r = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Language': 'de-CH,de', ...(cookie ? { Cookie: cookie } : {}) } });
  const sc = r.headers.getSetCookie ? r.headers.getSetCookie() : [];
  if (sc.length) cookie = [...new Set([...cookie.split('; ').filter(Boolean), ...sc.map(c => c.split(';')[0])])].join('; ');
  return r;
}

const base = 'https://www.ornitho.ch/index.php?m_id=1351&content=observations_by_page&backlink=skip&p_c=duration&p_cc=-&sp_tg=1'
  + `&sp_DateSynth=${D}.${M}.${Y}&sp_DChoice=offset&sp_DOffset=${DAYS}&sp_SChoice=category`
  + '&sp_Cat[never]=1&sp_Cat[veryrare]=1&sp_Cat[rare]=1&sp_Cat[unusual]=1&sp_Cat[escaped]=0&sp_Cat[common]=1&sp_Cat[verycommon]=1'
  + '&sp_PChoice=canton&sp_cC=' + '1'.repeat(26) + '0'.repeat(25)
  + '&sp_FChoice=list&sp_FGraphFormat=auto&sp_FMapFormat=none&sp_FDisplay=DATE_PLACE_SPECIES&sp_FOrder=ALPHA&sp_FOrderListSpecies=ALPHA'
  + '&sp_FListSpeciesChoice=DATA&sp_FOrderSynth=ALPHA&sp_FGraphChoice=DATA&sp_DFormat=DESC&sp_FAltScale=250&sp_FAltChoice=DATA&sp_FExportFormat=XLS&txid=1&mp_current_page=';

// Sitzung starten wie im Browser
await get('https://www.ornitho.ch/index.php?m_id=1&langu=de');
await get(`https://www.ornitho.ch/index.php?m_id=4&sp_DOffset=${DAYS}`);

const rows = [];
let page = 1;
for (; page <= 1200; page++) {
  let j = null;
  for (let t = 0; t < 3 && !j; t++) { try { j = await (await get(base + page)).json() } catch (e) { await sleep(2000) } }
  const d = j && j.data;
  if (!d || !d.length) break;
  for (const r of d) {
    if (r.is_hidden || r.is_admin_hidden) continue;
    const sa = r.species_array || {};
    if (sa.rarity === 'escaped') continue;
    const name = String(sa.name || '').replace(/\|/g, '');
    if (!name || !r.lat || !r.lon) continue;
    rows.push({ d: String(r.date_raw || '').slice(0, 10), o: (r.listSubmenu && r.listSubmenu.title) || '', a: +(+r.lat).toFixed(5), b: +(+r.lon).toFixed(5),
      n: name, l: sa.latin_name || '', r: RAR[sa.rarity] ?? 9, c: String(r.birds_count_raw || '') });
  }
  await sleep(400);
}
console.log(`Seiten: ${page - 1}, Meldungen: ${rows.length}, Tage: ${DAYS}`);
if (!rows.length) { console.log('Keine Meldungen erhalten – Datei bleibt unverändert.'); process.exit(0) }

// Alte Daten behalten (Tage, die jetzt nicht neu geholt wurden), bis 15 Tage zurück
const fetchedDays = new Set(rows.map(r => r.d));
const oldest = zh(Date.now() - (KEEP - 1) * 864e5);
try {
  const old = JSON.parse(fs.readFileSync(OUT, 'utf8'));
  for (const p of old.pl || []) {
    const [d, o, a, b, s] = p;
    if (d < oldest || fetchedDays.has(d) || d >= zh(Date.now() - (DAYS - 1) * 864e5)) continue;
    for (const e of s) { const [i, c] = Array.isArray(e) ? e : [e, '']; const sp = old.sp[i]; if (sp) rows.push({ d, o, a, b, n: sp[0], l: sp[1], r: sp[2], c }) }
  }
} catch (e) { /* erste Ausführung */ }

// Kompakt speichern: Artenliste + Orte mit Artindex
const sp = [], si = {}, pl = {};
for (const r of rows) {
  const k = r.l + '|' + r.n;
  if (si[k] == null) { si[k] = sp.length; sp.push([r.n, r.l, r.r]) }
  const pk = r.d + '|' + r.o;
  (pl[pk] = pl[pk] || [r.d, r.o, r.a, r.b, []])[4].push(r.c && r.c !== '1' ? [si[k], r.c] : si[k]);
}
const days = [...new Set(rows.map(r => r.d))].sort();
const out = { v: 1, from: days[0], to: days[days.length - 1], at: new Date().toISOString(), sp, pl: Object.values(pl) };
fs.mkdirSync('data', { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(out));
console.log(`Gespeichert: ${out.pl.length} Orte, ${sp.length} Arten, ${out.from} bis ${out.to}`);
