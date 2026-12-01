// Holt die öffentlichen Meldungen von ornitho.ch (Schweiz) und speichert sie geschützt in Firestore (Sammlung "orn", ein Dokument pro Tag).
// Läuft täglich über GitHub Actions. Nur für den persönlichen Gebrauch, ohne Beobachternamen.
// Aufruf: node scripts/fetch-ornitho.mjs [Tage]   (Standard: 2 Tage holen; Tage älter als 15 werden gelöscht)
// Benötigt die Umgebungsvariable FIREBASE_SERVICE_ACCOUNT (Inhalt der Dienstkonto-JSON-Datei, als GitHub-Secret).
import admin from 'firebase-admin';

const DAYS = Math.min(15, Math.max(1, parseInt(process.argv[2] || process.env.DAYS || '2', 10)));
const KEEP = 15;
const UA = 'Mozilla/5.0 (private Birding-App, 1x taeglich)';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const zh = d => new Date(d).toLocaleDateString('sv-SE', { timeZone: 'Europe/Zurich' });
const todayISO = zh(Date.now());
const [Y, M, D] = todayISO.split('-');
const RAR = { verycommon: 5, common: 4, unusual: 3, rare: 2, veryrare: 1, never: 0 };

if (!process.env.FIREBASE_SERVICE_ACCOUNT) { console.error('FIREBASE_SERVICE_ACCOUNT fehlt (GitHub-Secret einrichten, siehe Anleitung).'); process.exit(1) }
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const db = admin.firestore();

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

// Sitzung starten wie im Browser (mit Diagnose-Ausgabe)
for (const u of ['https://www.ornitho.ch/index.php?m_id=1&langu=de', `https://www.ornitho.ch/index.php?m_id=4&sp_DOffset=${DAYS}`]) {
  try { const r = await get(u); console.log('Diagnose', r.status, r.headers.get('content-type'), u.replace('https://www.ornitho.ch', '')) }
  catch (e) { console.log('Diagnose Fehler', String(e), u) }
}
try {
  const r = await get(base + '1'); const t = await r.text();
  console.log('Diagnose Seite 1:', r.status, r.headers.get('content-type'), 'Länge', t.length);
  console.log('Diagnose Anfang:', t.slice(0, 300).replace(/\s+/g, ' '));
} catch (e) { console.log('Diagnose Seite 1 Fehler:', String(e)) }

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
if (!rows.length) { console.log('Keine Meldungen erhalten – nichts geändert.'); process.exit(0) }

// Pro Tag ein kompaktes Dokument: Artenliste + Orte mit Artindex (als JSON-Text)
const at = new Date().toISOString();
const byDay = {};
for (const r of rows) (byDay[r.d] = byDay[r.d] || []).push(r);
for (const [day, list] of Object.entries(byDay)) {
  const sp = [], si = {}, pl = {};
  for (const r of list) {
    const k = r.l + '|' + r.n;
    if (si[k] == null) { si[k] = sp.length; sp.push([r.n, r.l, r.r]) }
    const pk = r.o + '|' + r.a + '|' + r.b;
    (pl[pk] = pl[pk] || [r.d, r.o, r.a, r.b, []])[4].push(r.c && r.c !== '1' ? [si[k], r.c] : si[k]);
  }
  const json = JSON.stringify({ sp, pl: Object.values(pl) });
  await db.collection('orn').doc(day).set({ d: day, at, json });
  console.log(`${day}: ${Object.keys(pl).length} Orte, ${sp.length} Arten, ${(json.length / 1024).toFixed(0)} KB`);
}

// Alte Tage löschen
const oldest = zh(Date.now() - (KEEP - 1) * 864e5);
const all = await db.collection('orn').get();
for (const doc of all.docs) if (doc.id < oldest) { await doc.ref.delete(); console.log('gelöscht:', doc.id) }
console.log('Fertig.');
