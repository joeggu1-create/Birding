import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail, signOut } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import { getFirestore, collection, doc, setDoc, deleteDoc, onSnapshot, getDocs } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";
import { getStorage, ref as sref, uploadBytesResumable, getDownloadURL, deleteObject } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-storage.js";
import { firebaseConfig } from "./config.js?v=12";

const fb = initializeApp(firebaseConfig);
const auth = getAuth(fb), fs = getFirestore(fb), st = getStorage(fb);

/* ---------- Helfer ---------- */
const ICON = {"gear": "<svg class=\"ic\" width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><circle cx=\"12\" cy=\"12\" r=\"3\"/><path d=\"M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z\"/></svg>", "pin": "<svg class=\"ic\" width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M12 22s7-7.1 7-12a7 7 0 1 0-14 0c0 4.9 7 12 7 12z\"/><circle cx=\"12\" cy=\"10\" r=\"2.5\"/></svg>", "ext": "<svg class=\"ic\" width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M7 17L17 7M9 7h8v8\"/></svg>", "check": "<svg class=\"ic\" width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M5 12.5l4.5 4.5L19 7.5\"/></svg>", "star": "<svg class=\"ic\" width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"currentColor\" aria-hidden=\"true\"><path d=\"M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8z\"/></svg>"};

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const slug = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,80) || 'art';
const str = v => typeof v === 'string' ? v : '';
const BIRD = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M10 40c7-1 11-6 14-12 3-7 10-11 17-9l8-4-2 7c2 10-6 20-18 21l-7 7-1-7c-4 0-8-1-11-3z"/></svg>';
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2,6);
const today = () => new Date().toLocaleDateString('sv-SE');

let BASE = [], uid = null, unsubs = [];
let photos = {}, custom = {}, sights = {}, filter = 'all', query = '', cur = null, sel = null, busy = false, view = 'fotos';
let ornNone = false, ORN = null, oShow = 60, oMode = 'list', oRes = [], MAP = null, LAYERS = null, markers = null;

/* ---------- Login ---------- */
const AERR = {'auth/invalid-credential':'E-Mail oder Passwort ist falsch.','auth/wrong-password':'E-Mail oder Passwort ist falsch.','auth/user-not-found':'Kein Konto mit dieser E-Mail.','auth/email-already-in-use':'Mit dieser E-Mail gibt es schon ein Konto.','auth/weak-password':'Das Passwort braucht mindestens 6 Zeichen.','auth/invalid-email':'Die E-Mail-Adresse ist ungültig.','auth/too-many-requests':'Zu viele Versuche. Bitte kurz warten.','auth/network-request-failed':'Keine Internetverbindung.','auth/admin-restricted-operation':'Neue Konten sind deaktiviert.','auth/missing-password':'Bitte Passwort eingeben.','auth/user-disabled':'Dieses Konto ist gesperrt.'};
const aerr = e => AERR[e && e.code] || ('Fehler: ' + (e && (e.code || e.message) || 'unbekannt'));
$('#loginF').addEventListener('submit', async e => { e.preventDefault(); $('#lErr').textContent = '';
  const b = $('#lGo'); b.disabled = true; b.textContent = 'Anmelden …';
  try { await signInWithEmailAndPassword(auth, $('#lMail').value.trim().toLowerCase(), $('#lPw').value); $('#lPw').value = ''; toast('Erfolgreich angemeldet') }
  catch (er) { $('#lErr').textContent = aerr(er) }
  b.disabled = false; b.textContent = 'Anmelden' });
$('#lForgot').addEventListener('click', async () => { const m = $('#lMail').value.trim();
  if (!m) { $('#lErr').textContent = 'Gib zuerst deine E-Mail ein.'; return }
  try { await sendPasswordResetEmail(auth, m); $('#lErr').textContent = 'E-Mail zum Zurücksetzen wurde gesendet.' } catch (er) { $('#lErr').textContent = aerr(er) } });
$('#logout').addEventListener('click', async () => { await signOut(auth); toast('Abgemeldet') });

onAuthStateChanged(auth, user => {
  unsubs.forEach(u => u()); unsubs = []; photos = {}; custom = {}; sights = {};
  uid = user ? user.uid : null;
  $('#login').hidden = !!user; $('#app').hidden = !user; $('#login').style.display = user ? 'none' : ''; $('#app').style.display = user ? '' : 'none';
  if (!user) return;
  $('#who').innerHTML = ICON.check + ' Angemeldet als ' + esc(user.email || ''); $('#lErr').textContent = ''; note('');
  const base = `users/${uid}`;
  unsubs.push(onSnapshot(collection(fs, base, 'photos'), s => { const o = {}; s.forEach(d => { const n = norm(d.data()); if (n) o[d.id] = n }); photos = o; render(); if (cur && !busy) fillDetail(); if (view === 'sichtungen') { renderOrn(); renderSights() } if (view === 'info') renderInfo() }, e => note('Fotos konnten nicht geladen werden (' + e.code + ').')));
  unsubs.push(onSnapshot(collection(fs, base, 'species'), s => { const o = {}; s.forEach(d => { const v = d.data(); if (v && typeof v.name === 'string') o[d.id] = { name: v.name, lat: str(v.lat) } }); custom = o; render() }));
  unsubs.push(onSnapshot(collection(fs, base, 'sightings'), s => { const o = {}; s.forEach(d => { const v = d.data(); if (v && typeof v.art === 'string') { const l = str(v.link); o[d.id] = { art: v.art, ort: str(v.ort), coord: str(v.coord), date: str(v.date), note: str(v.note), link: /^https:\/\//.test(l) ? l : '', at: +v.at || 0 } } }); sights = o; if (view === 'sichtungen') renderSights() }));
  unsubs.push(onSnapshot(doc(fs, `users/${uid}/settings/main`), d => { const v = d.data && d.data(); if (v) { S = cleanS(v); try { localStorage.setItem('iSet', JSON.stringify(S)) } catch (e) {} if (view === 'info') renderInfo() } }, () => {}));
  render(); setView(location.hash.slice(1) || S.start); loadOrn();
});
function note(t) { $('#note').textContent = t }
function toast(msg) { let t = document.getElementById('toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t) }
  t.innerHTML = ICON.check + ' ' + esc(msg); t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 2600) }

/* ---------- Fotoliste ---------- */
function norm(d) {
  if (!d || !Array.isArray(d.items)) return null;
  const items = d.items.filter(x => x && typeof x.id === 'string' && typeof x.url === 'string' && /^https:\/\//.test(x.url)).map(x => ({ id: x.id, url: x.url, thumbUrl: str(x.thumbUrl), path: str(x.path), thumbPath: str(x.thumbPath), date: str(x.date), place: str(x.place), note: str(x.note), size: +x.size || 0, w: +x.w || 0, h: +x.h || 0, file: str(x.file), at: +x.at || 0 }));
  return items.length ? { name: str(d.name), cover: str(d.cover), items } : null;
}
const safeUrl = u => /^https:\/\//.test(u) ? u : '';
const full = it => safeUrl(it.url);
const thumb = it => safeUrl(it.thumbUrl) || full(it);
const coverOf = p => p && (p.items.find(x => x.id === p.cover) || p.items[0]);

function species() {
  const list = BASE.map(([n, l]) => ({ id: slug(n), name: n, lat: l, own: false }));
  for (const [id, c] of Object.entries(custom)) list.push({ id, name: c.name, lat: c.lat || '', own: true });
  const ids = new Set(list.map(s => s.id));
  for (const [id, p] of Object.entries(photos)) if (!ids.has(id)) list.push({ id, name: p.name || id, lat: '', own: true });
  return list.sort((a, b) => a.name.localeCompare(b.name, 'de'));
}
function render() {
  const all = species(), done = all.filter(s => photos[s.id]).length;
  const nPh = Object.values(photos).reduce((a, p) => a + p.items.length, 0);
  $('#cnt').textContent = done + ' / ' + all.length;
  $('#pct').textContent = 'Arten fotografiert · ' + (all.length ? Math.round(done / all.length * 100) : 0) + ' % · ' + nPh + ' Fotos';
  $('#barI').style.width = (all.length ? done / all.length * 100 : 0) + '%';
  const q = query.trim().toLowerCase();
  const vis = all.filter(s => (filter === 'all' || (filter === 'done') === !!photos[s.id]) && (!q || s.name.toLowerCase().includes(q) || s.lat.toLowerCase().includes(q)));
  $('#grid').innerHTML = vis.map(s => { const p = photos[s.id], c = coverOf(p), n = p ? p.items.length : 0;
    return `<button class="sp${p ? ' done' : ''}" data-id="${esc(s.id)}"><div class="ph">${c ? `<img loading="lazy" alt="" src="${esc(thumb(c))}">` : BIRD}${n > 1 ? `<span class="nb">${n} Fotos</span>` : ''}</div><div class="t"><b>${esc(s.name)}</b><em>${esc(s.lat)}</em></div></button>` }).join('');
  $('#none').hidden = vis.length > 0;
}
function openSp(id) {
  const s = species().find(x => x.id === id); if (!s) return; cur = s;
  const c = coverOf(photos[id]); sel = c ? c.id : null;
  $('#dName').textContent = s.name; $('#dLat').textContent = s.lat;
  $('#busy').textContent = ''; fillDetail(); $('#ov').classList.add('on');
}
function fillDetail() {
  if (!cur) return; const p = photos[cur.id];
  const it = p && (p.items.find(x => x.id === sel) || coverOf(p)); sel = it ? it.id : null;
  $('#dBig').innerHTML = it ? `<img alt="Foto: ${esc(cur.name)}" src="${esc(full(it))}">` : BIRD;
  $('#strip').innerHTML = p && p.items.length > 1 ? p.items.map(x => `<button data-p="${esc(x.id)}" aria-pressed="${x.id === sel}" aria-label="Foto ansehen"><img alt="" loading="lazy" src="${esc(thumb(x))}">${x.id === (p.cover || p.items[0].id) ? `<i>${ICON.star}</i>` : ''}</button>`).join('') : '';
  $('#upTxt').textContent = p ? 'Weitere Fotos hochladen' : 'Fotos hochladen';
  $('#delSp').hidden = !cur.own; $('#meta').hidden = !it;
  if (it) {
    $('#mDate').value = it.date; $('#mPlace').value = it.place; $('#mNote').value = it.note; $('#orig').href = full(it);
    const isCover = it.id === (p.cover || p.items[0].id); $('#mkCover').disabled = isCover; $('#mkCover').innerHTML = isCover ? ICON.star + ' Titelbild' : 'Als Titelbild';
    $('#info').textContent = [it.w && it.h ? it.w + ' × ' + it.h + ' px' : '', it.size ? (it.size / 1048576).toFixed(1) + ' MB' : '', it.file].filter(Boolean).join(' · ');
    $('#delPhoto').dataset.armed = ''; $('#delPhoto').textContent = 'Foto entfernen';
  }
}
function closeAll() { $('#ov').classList.remove('on'); $('#ov2').classList.remove('on'); cur = null; sel = null }

function loadImg(b) { return new Promise((res, rej) => { const u = URL.createObjectURL(b), i = new Image(); i.onload = () => res({ i, u }); i.onerror = () => { URL.revokeObjectURL(u); rej(new Error('Bildformat wird nicht unterstützt')) }; i.src = u }) }
function toJpeg(img, max, q) { return new Promise((res, rej) => { const r = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)); const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * r); c.height = Math.round(img.naturalHeight * r); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); c.toBlob(b => b ? res(b) : rej(new Error('Umwandlung fehlgeschlagen')), 'image/jpeg', q) }) }
async function exifDate(f) {
  try { const t = new TextDecoder('latin1').decode(await f.slice(0, 131072).arrayBuffer()); const m = t.match(/(\d{4}):(\d{2}):(\d{2}) \d{2}:\d{2}:\d{2}/); if (m && +m[1] > 1990) return m[1] + '-' + m[2] + '-' + m[3] } catch (e) {}
  return new Date(f.lastModified || Date.now()).toLocaleDateString('sv-SE');
}
function put(path, blob, onP) {
  return new Promise((res, rej) => { const t = uploadBytesResumable(sref(st, path), blob, { contentType: blob.type || 'image/jpeg', cacheControl: 'public,max-age=31536000' });
    t.on('state_changed', s => onP && onP(s.bytesTransferred / s.totalBytes), rej, async () => res(await getDownloadURL(t.snapshot.ref))) });
}
const savePh = (id, p) => p && p.items.length ? setDoc(doc(fs, `users/${uid}/photos/${id}`), { name: p.name, cover: p.cover, items: p.items }) : deleteDoc(doc(fs, `users/${uid}/photos/${id}`));

async function upload(files) {
  if (!cur || busy || !files.length) return; busy = true; const s = cur; let ok = 0; const err = [];
  $('#prog').hidden = false;
  for (const [k, f] of files.entries()) {
    $('#busy').textContent = `Foto ${k + 1} von ${files.length} wird hochgeladen …`; $('#progI').style.width = '0';
    try {
      const date = await exifDate(f); let w = 0, h = 0, tb = null;
      try { const { i, u } = await loadImg(f); w = i.naturalWidth; h = i.naturalHeight; tb = await toJpeg(i, 640, .82); URL.revokeObjectURL(u) } catch (e) {}
      const id = newId(), ext = (f.name.match(/\.(jpe?g|png|heic|heif|webp)$/i) || ['', 'jpg'])[1].toLowerCase();
      const path = `users/${uid}/photos/${s.id}/${id}.${ext}`, tpath = `users/${uid}/photos/${s.id}/${id}_thumb.jpg`;
      const url = await put(path, f, p => $('#progI').style.width = (p * 90) + '%');
      const thumbUrl = tb ? await put(tpath, tb) : '';
      const it = { id, url, thumbUrl, path, thumbPath: tb ? tpath : '', date, place: '', note: '', size: f.size, w, h, file: f.name.slice(0, 120), at: Date.now() };
      const p = photos[s.id] ? { ...photos[s.id], items: [...photos[s.id].items] } : { name: s.name, cover: id, items: [] };
      p.items.push(it); if (!p.cover) p.cover = id;
      await savePh(s.id, p); photos[s.id] = p; ok++;
      if (cur && cur.id === s.id) { sel = id; fillDetail() } render();
    } catch (e) { err.push(f.name + ': ' + (e && (e.code || e.message) || 'Fehler')) }
  }
  busy = false; $('#prog').hidden = true;
  $('#busy').textContent = (ok ? ok + (ok === 1 ? ' Foto' : ' Fotos') + ' gespeichert.' : 'Nichts gespeichert.') + (err.length ? ' · ' + err.join(' · ') : '');
}
async function removeFiles(it) { for (const p of [it.path, it.thumbPath]) if (p) await deleteObject(sref(st, p)).catch(() => {}) }
async function removePhoto() {
  if (!cur || !sel || busy) return; const b = $('#delPhoto');
  if (b.dataset.armed !== '1') { b.dataset.armed = '1'; b.textContent = 'Wirklich entfernen?'; return }
  const id = cur.id, old = photos[id], it = old.items.find(x => x.id === sel); if (!it) return;
  const p = { ...old, items: old.items.filter(x => x.id !== sel) }; if (p.cover === sel) p.cover = p.items[0] ? p.items[0].id : '';
  busy = true;
  try { await savePh(id, p); if (p.items.length) photos[id] = p; else delete photos[id]; await removeFiles(it); sel = null; $('#busy').textContent = 'Foto entfernt.' } catch (e) { $('#busy').textContent = 'Entfernen fehlgeschlagen.' }
  busy = false; render(); fillDetail();
}
async function makeCover() {
  if (!cur || !sel || busy) return; const id = cur.id, p = { ...photos[id], cover: sel }; busy = true;
  try { await savePh(id, p); photos[id] = p; $('#busy').textContent = 'Titelbild gesetzt.' } catch (e) { $('#busy').textContent = 'Speichern fehlgeschlagen.' }
  busy = false; render(); fillDetail();
}
async function saveMeta() {
  if (!cur || !sel || busy) return; const id = cur.id;
  const upd = { date: $('#mDate').value, place: $('#mPlace').value.trim().slice(0, 120), note: $('#mNote').value.trim().slice(0, 1000) };
  const p = { ...photos[id], items: photos[id].items.map(x => x.id === sel ? { ...x, ...upd } : x) }; busy = true;
  try { await savePh(id, p); photos[id] = p; $('#busy').textContent = 'Angaben gespeichert.' } catch (e) { $('#busy').textContent = 'Speichern fehlgeschlagen.' }
  busy = false;
}
async function delSpecies() {
  if (!cur || !cur.own || busy) return; const b = $('#delSp');
  if (b.dataset.armed !== '1') { b.dataset.armed = '1'; b.textContent = 'Art und alle Fotos löschen?'; return }
  b.dataset.armed = ''; b.textContent = 'Art löschen'; const id = cur.id, p = photos[id];
  try { await deleteDoc(doc(fs, `users/${uid}/species/${id}`)); if (p) { await savePh(id, null); for (const it of p.items) await removeFiles(it) }
    delete custom[id]; delete photos[id]; closeAll(); render() } catch (e) { $('#busy').textContent = 'Löschen fehlgeschlagen.' }
}
async function addSpecies(ev) {
  ev.preventDefault(); const name = $('#aName').value.trim(), lat = $('#aLat').value.trim(); if (!name) return;
  const id = slug(name); if (species().some(s => s.id === id)) { $('#aName').setCustomValidity('Diese Art ist schon in der Liste'); $('#aName').reportValidity(); return }
  try { await setDoc(doc(fs, `users/${uid}/species/${id}`), { name, lat }); custom[id] = { name, lat }; $('#addF').reset(); closeAll(); render(); openSp(id) }
  catch (e) { $('#aName').setCustomValidity('Speichern fehlgeschlagen'); $('#aName').reportValidity() }
}

/* ---------- Sichtungen: Merkliste ---------- */
function lv95(E, N) { const y = (E - 2600000) / 1e6, x = (N - 1200000) / 1e6;
  const l = 2.6779094 + 4.728982 * y + 0.791484 * y * x + 0.1306 * y * x * x - 0.0436 * y ** 3;
  const p = 16.9023892 + 3.238272 * x - 0.270978 * y * y - 0.002528 * x * x - 0.0447 * y * y * x - 0.0140 * x ** 3;
  return [p * 100 / 36, l * 100 / 36] }
function parseCo(t) {
  t = String(t || '').replace(/['’`\s]/g, ' '); const n = (t.match(/-?\d+(?:\.\d+)?/g) || []).map(Number); if (n.length < 2) return null;
  const [a, b] = n;
  if (a >= 2400000 && a <= 2900000 && b >= 1000000 && b <= 1350000) return lv95(a, b);
  if (b >= 2400000 && b <= 2900000 && a >= 1000000 && a <= 1350000) return lv95(b, a);
  if (a >= 450000 && a <= 900000 && b >= 50000 && b <= 350000) return lv95(a + 2000000, b + 1000000);
  if (b >= 450000 && b <= 900000 && a >= 50000 && a <= 350000) return lv95(b + 2000000, a + 1000000);
  if (a >= 44 && a <= 49 && b >= 4 && b <= 12) return [a, b];
  if (b >= 44 && b <= 49 && a >= 4 && a <= 12) return [b, a];
  return null;
}
function gmaps(a, b) { return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(a.toFixed(5) + ',' + b.toFixed(5)) }
function topo(la, lo) { const p = (la * 3600 - 169028.66) / 1e4, l = (lo * 3600 - 26782.5) / 1e4;
  const E = 2600072.37 + 211455.93 * l - 10938.51 * l * p - 0.36 * l * p * p - 44.54 * l ** 3, N = 1200147.07 + 308807.95 * p + 3745.25 * l * l + 76.63 * p * p - 194.56 * l * l * p + 119.79 * p ** 3;
  return 'https://map.geo.admin.ch/#/map?lang=de&center=' + Math.round(E) + ',' + Math.round(N) + '&z=7&crosshair=marker&bgLayer=ch.swisstopo.pixelkarte-farbe' }
function mapsUrl(s) { const c = parseCo(s.coord); if (c) return gmaps(c[0], c[1]); return s.ort ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(s.ort + ', Schweiz') : '' }
function spByName(n) { const k = slug(n); return species().find(s => s.id === k || s.name.toLowerCase() === n.toLowerCase()) }
const fmtDay = d => d ? new Date(d + 'T12:00').toLocaleDateString('de-CH', { weekday: 'short', day: 'numeric', month: 'short' }) : '';

function renderSights() {
  const list = Object.entries(sights).map(([id, s]) => ({ id, ...s })).sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.at - a.at);
  $('#sList').innerHTML = list.map(s => { const sp = spByName(s.art), has = sp && photos[sp.id], u = mapsUrl(s), c = parseCo(s.coord);
    return `<article class="si"><div class="sh"><b>${esc(s.art)}</b>${sp ? (has ? '<span class="tag ok">Foto vorhanden</span>' : '<span class="tag new">Noch kein Foto</span>') : ''}</div>
    <div class="sm">${esc([fmtDay(s.date), s.ort].filter(Boolean).join(' · '))}${c ? ` <span class="co">${c[0].toFixed(5)}, ${c[1].toFixed(5)}</span>` : ''}</div>
    ${s.note ? `<div class="sn">${esc(s.note)}</div>` : ''}
    <div class="row">${u ? `<a class="btn pri lk" href="${esc(u)}" target="_blank" rel="noopener">In Google Maps öffnen ${ICON.ext}</a>${c ? `<a class="btn lk" href="${esc(topo(c[0], c[1]))}" target="_blank" rel="noopener">swisstopo-Karte ${ICON.ext}</a>` : ''}<button class="btn" data-copy="${esc(u)}">Link kopieren</button>` : '<span class="sn">Ort oder Koordinaten fehlen für Google Maps.</span>'}
    ${s.link ? `<a class="btn lk" href="${esc(s.link)}" target="_blank" rel="noopener">Meldung ${ICON.ext}</a>` : ''}${sp ? `<button class="btn" data-sp="${esc(sp.id)}">Zur Art</button>` : ''}<button class="btn warn" data-del="${esc(s.id)}">Löschen</button></div>
    <input class="cp" readonly hidden></article>` }).join('');
  $('#sNone').hidden = list.length > 0;
}
$('#sHere').addEventListener('click', () => { const b = $('#sHere');
  if (!navigator.geolocation) { toast('Standort nicht verfügbar'); return }
  b.disabled = true; b.lastChild.textContent = ' Suche Standort …';
  navigator.geolocation.getCurrentPosition(p => { $('#sCo').value = p.coords.latitude.toFixed(5) + ', ' + p.coords.longitude.toFixed(5); $('#sCo').dispatchEvent(new Event('input')); b.disabled = false; b.lastChild.textContent = ' Aktuellen Standort einfügen' },
    () => { toast('Standort nicht verfügbar – bitte Ortungsdienste erlauben'); b.disabled = false; b.lastChild.textContent = ' Aktuellen Standort einfügen' }, { enableHighAccuracy: true, timeout: 15000 }) });
$('#sCo').addEventListener('input', e => { const v = e.target.value.trim(), c = parseCo(v); $('#sCoH').textContent = !v ? '' : c ? 'Erkannt: ' + c[0].toFixed(5) + ', ' + c[1].toFixed(5) : 'Format nicht erkannt – es wird dann der Ort verwendet.' });
$('#sF').addEventListener('submit', async e => { e.preventDefault();
  const s = { art: $('#sArt').value.trim(), ort: $('#sOrt').value.trim(), coord: $('#sCo').value.trim(), date: $('#sDate').value, note: $('#sNote').value.trim(), link: '', at: Date.now() };
  if (!s.art) return; if (!s.ort && !parseCo(s.coord)) { $('#sBusy').textContent = 'Bitte Ort oder Koordinaten angeben.'; return }
  const id = newId();
  try { await setDoc(doc(fs, `users/${uid}/sightings/${id}`), s); sights[id] = s; $('#sF').reset(); $('#sDate').value = today(); $('#sCoH').textContent = ''; $('#sBusy').textContent = 'Gespeichert.'; renderSights() }
  catch (er) { $('#sBusy').textContent = 'Speichern fehlgeschlagen.' } });
async function copyBtn(b) { const u = b.dataset.copy, inp = b.closest('.si') && b.closest('.si').querySelector('.cp');
  try { await navigator.clipboard.writeText(u); b.textContent = 'Kopiert'; setTimeout(() => b.textContent = 'Link kopieren', 1800) }
  catch (er) { if (inp) { inp.hidden = false; inp.value = u; inp.focus(); inp.select(); b.textContent = 'Link markiert – jetzt kopieren' } } }
$('#sList').addEventListener('click', async e => { const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.copy) copyBtn(b);
  else if (b.dataset.sp) { location.hash = ''; setView('fotos'); openSp(b.dataset.sp) }
  else if (b.dataset.del) { if (b.dataset.armed !== '1') { b.dataset.armed = '1'; b.textContent = 'Wirklich löschen?'; return }
    const id = b.dataset.del; try { await deleteDoc(doc(fs, `users/${uid}/sightings/${id}`)); delete sights[id]; renderSights() } catch (er) { b.textContent = 'Fehler' } } });

/* ---------- Sichtungen: ornitho-Meldungen ---------- */
const RAR = ['nie beobachtet', 'sehr selten', 'selten', 'wenig häufig', 'häufig', 'sehr häufig'];
function photoName(n) { const sp = spByName(n); return sp && photos[sp.id] ? 2 : sp ? 1 : 0 }
async function loadOrn() {
  try { const snap = await getDocs(collection(fs, 'orn'));
    const sp = [], si = {}, raw = []; let atMax = '';
    snap.forEach(d => { const v = d.data(); if (!v || typeof v.json !== 'string') return; if (str(v.at) > atMax) atMax = str(v.at);
      let o; try { o = JSON.parse(v.json) } catch (e) { return }
      if (!Array.isArray(o.sp) || !Array.isArray(o.pl)) return;
      const map = o.sp.map(x => { const k = str(x[1]) + '|' + str(x[0]); if (si[k] == null) { si[k] = sp.length; sp.push({ n: str(x[0]), l: str(x[1]), r: typeof x[2] === 'number' ? x[2] : 9 }) } return si[k] });
      for (const p of o.pl) if (Array.isArray(p) && Array.isArray(p[4])) raw.push([p[0], p[1], p[2], p[3], p[4].map(e => Array.isArray(e) ? [map[e[0]], e[1]] : map[e])]) });
    if (!raw.length) throw 0;
    const days = raw.map(p => str(p[0])).sort(), o = { at: atMax, from: days[0], to: days[days.length - 1] };
    const pl = raw.filter(p => Array.isArray(p) && typeof p[2] === 'number' && typeof p[3] === 'number' && Array.isArray(p[4])).map(p => {
      const o2 = str(p[1]).replace(/\s*\[[^\]]*\]/g, '').replace(/^(.+) \/ \1 (\([A-Z]{2}\))$/, '$1 $2'), m = o2.match(/\(([A-Z]{2})\)\s*$/);
      return { d: str(p[0]), o: o2, kt: m ? m[1] : '', a: p[2], b: p[3], s: p[4].map(e => Array.isArray(e) ? { i: e[0], c: str(e[1]) } : { i: e, c: '' }).filter(e => sp[e.i]) } });
    ORN = { at: str(o.at), from: str(o.from), to: str(o.to), sp, pl };
    const kts = [...new Set(pl.map(p => p.kt).filter(Boolean))].sort();
    const at = ORN.at ? new Date(ORN.at) : null;
    $('#oStand').textContent = `Daten vom ${fmtDay(ORN.from)} bis ${fmtDay(ORN.to)} · aktualisiert ${at ? at.toLocaleString('de-CH', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'unbekannt'}`;
    ornNone = false; renderOrn(); renderInfo();
  } catch (e) { ORN = null; ornNone = true; $('#oStand').textContent = 'Noch keine Meldungen geholt – im Tab «Info» auf «Meldungen von ornitho.ch holen» tippen.'; $('#oList').innerHTML = ''; $('#oCount').textContent = ''; renderInfo() }
}
function placeCard(p) { const u = gmaps(p.a, p.b), t = topo(p.a, p.b);
  return `<article class="si"><div class="sh"><b>${esc(p.o)}</b></div>
    <div class="sm">${esc(fmtDay(p.d))} · <span class="co">${p.a.toFixed(5)}, ${p.b.toFixed(5)}</span></div>
    <div class="chips">${p.s.map(e => { const sp = ORN.sp[e.i], h = photoName(sp.n);
      return `<span class="chip${sp.r <= 2 ? ' rare' : ''}${h === 1 ? ' need' : ''}" title="${esc(sp.l + ' · ' + (RAR[sp.r] || ''))}">${e.c ? `<i>${esc(e.c)}</i> ` : ''}${esc(sp.n)}</span>` }).join('')}</div>
    <div class="row"><a class="btn pri lk" href="${esc(u)}" target="_blank" rel="noopener">In Google Maps öffnen ${ICON.ext}</a><a class="btn lk" href="${esc(t)}" target="_blank" rel="noopener">swisstopo-Karte ${ICON.ext}</a><button class="btn" data-copy="${esc(u)}">Link kopieren</button></div>
    <input class="cp" readonly hidden></article>` }
function popCard(p) {
  return `<div class="pop"><b>${esc(p.o)}</b><div class="sm">${esc(fmtDay(p.d))}</div>
    <div class="chips">${p.s.map(e => { const sp = ORN.sp[e.i], h = photoName(sp.n);
      return `<span class="chip${sp.r <= 2 ? ' rare' : ''}${h === 1 ? ' need' : ''}">${e.c ? `<i>${esc(e.c)}</i> ` : ''}${esc(sp.n)}</span>` }).join('')}</div>
    <div class="pbtn"><a href="${esc(gmaps(p.a, p.b))}" target="_blank" rel="noopener">Google Maps ${ICON.ext}</a><a href="${esc(topo(p.a, p.b))}" target="_blank" rel="noopener">swisstopo-Karte ${ICON.ext}</a></div></div>` }
function renderOrn() {
  if (!ORN) return;
  const q = $('#oQ').value.trim().toLowerCase(), kset = new Set(oKts), rmax = +$('#oR').value || 9, days = +$('#oDays').value || 2;
  const cut = new Date(Date.now() - (days - 1) * 864e5).toLocaleDateString('sv-SE');
  const res = [];
  for (const p of ORN.pl) {
    if (!kset.has(p.kt)) continue;
    if (p.d < cut) continue;
    const placeHit = q && p.o.toLowerCase().includes(q);
    const s = p.s.filter(e => { const sp = ORN.sp[e.i]; if (sp.r > rmax) return false; return !q || placeHit || sp.n.toLowerCase().includes(q) || sp.l.toLowerCase().includes(q) });
    if (s.length) res.push({ ...p, s });
  }
  res.sort((x, y) => y.d.localeCompare(x.d) || Math.min(...x.s.map(e => ORN.sp[e.i].r)) - Math.min(...y.s.map(e => ORN.sp[e.i].r)) || y.s.length - x.s.length);
  oRes = res;
  $('#oCount').textContent = res.length ? `${res.length} Orte gefunden` : 'Keine Meldungen für diese Auswahl.';
  if (oMode === 'map') { drawMarkers(true); $('#oMore').hidden = true; return }
  $('#oList').innerHTML = res.slice(0, oShow).map(placeCard).join('');
  $('#oMore').hidden = res.length <= oShow;
}
['#oQ', '#oR', '#oDays'].forEach(s => $(s).addEventListener(s === '#oQ' ? 'input' : 'change', () => { oShow = 60; if (s === '#oDays') { try { localStorage.setItem(s.slice(1), $(s).value) } catch (e) {} } renderOrn() }));
try { const d = localStorage.getItem('oDays'); if (d) $('#oDays').value = d } catch (e) {}
$('#oMore').addEventListener('click', () => { oShow += 60; renderOrn() });
$('#oList').addEventListener('click', e => { const b = e.target.closest('button[data-copy]'); if (b) copyBtn(b) });

/* ---------- Karte (swisstopo live) ---------- */
function initMap() {
  if (MAP || !window.L) return;
  const wmts = l => `https://wmts.geo.admin.ch/1.0.0/${l}/default/current/3857/{z}/{x}/{y}.jpeg`;
  const att = '© <a href="https://www.swisstopo.admin.ch/" target="_blank" rel="noopener">swisstopo</a>';
  LAYERS = { karte: L.tileLayer(wmts('ch.swisstopo.pixelkarte-farbe'), { maxZoom: 19, maxNativeZoom: 18, minZoom: 7, attribution: att }),
             luft: L.tileLayer(wmts('ch.swisstopo.swissimage'), { maxZoom: 20, maxNativeZoom: 20, minZoom: 7, attribution: att }) };
  MAP = L.map('map', { renderer: L.canvas({ tolerance: 14 }), tap: true, zoomControl: true, maxBounds: [[45.3, 5.4], [48.3, 11.1]], layers: [LAYERS.karte] }).setView([46.8, 8.2], 8);
  markers = L.layerGroup().addTo(MAP);
  MAP.on('popupopen', e => { const el = e.popup.getElement(); el && el.querySelectorAll('button[data-copy]').forEach(b => b.onclick = () => copyBtn(b)) });
}
function drawMarkers(fit) {
  if (!MAP) return; markers.clearLayers();
  for (const p of oRes) { const rare = p.s.some(e => ORN.sp[e.i].r <= 2);
    L.circleMarker([p.a, p.b], { radius: 7 + Math.min(5, p.s.length / 3), color: rare ? '#1a1400' : '#ffffff', weight: 2, fillColor: rare ? '#f6c90e' : '#163d2f', fillOpacity: .9 })
      .bindPopup(() => popCard(p), { maxWidth: 280, minWidth: 230, autoPanPadding: [20, 60] }).addTo(markers) }
  if (fit && oKts.length < 26 && oRes.length) MAP.fitBounds(oRes.map(p => [p.a, p.b]), { padding: [30, 30], maxZoom: 12 });
  else if (fit) MAP.setView([46.8, 8.2], 8);
}
function setMode(m) { oMode = m; document.querySelectorAll('#oMode button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === m));
  $('#oList').hidden = m === 'map'; $('#oMap').hidden = m !== 'map';
  try { localStorage.setItem('oMode', m) } catch (e) {}
  if (m === 'map') { initMap(); setTimeout(() => { MAP && MAP.invalidateSize(); renderOrn() }, 50) } else renderOrn() }
document.querySelectorAll('#oMode button').forEach(b => b.addEventListener('click', () => setMode(b.dataset.m)));
document.querySelectorAll('.lsw button[data-l]').forEach(b => b.addEventListener('click', () => { if (!MAP) return;
  for (const [k, l] of Object.entries(LAYERS)) { if (k === b.dataset.l) l.addTo(MAP); else MAP.removeLayer(l) }
  document.querySelectorAll('.lsw button[data-l]').forEach(x => x.setAttribute('aria-pressed', x === b)) }));
$('#locate').addEventListener('click', () => { if (!MAP || !navigator.geolocation) return;
  navigator.geolocation.getCurrentPosition(p => { const ll = [p.coords.latitude, p.coords.longitude]; MAP.setView(ll, 13); L.circleMarker(ll, { radius: 7, color: '#fff', weight: 2, fillColor: '#e63946', fillOpacity: 1 }).addTo(markers) }, () => toast('Standort nicht verfügbar'), { enableHighAccuracy: true, timeout: 10000 }) });

/* ---------- Info-Tab ---------- */
const KTS = ['AG','AI','AR','BE','BL','BS','FR','GE','GL','GR','JU','LU','NE','NW','OW','SG','SH','SO','SZ','TG','TI','UR','VD','VS','ZG','ZH'];
const RLAB = ['nie beobachtet', 'sehr selten', 'selten', 'wenig häufig', 'häufig', 'sehr häufig'];
let S = { kt: [...KTS], rar: 3, days: 5, start: 'info' }, iOpen = null;
try { const v = JSON.parse(localStorage.getItem('iSet') || 'null'); if (v) S = { ...S, ...v } } catch (e) {}
function cleanS(v) { return { kt: Array.isArray(v.kt) ? v.kt.filter(k => KTS.includes(k)) : S.kt, rar: [2, 3, 9].includes(+v.rar) ? +v.rar : 3, days: [2, 5, 15].includes(+v.days) ? +v.days : 5, start: ['info', 'fotos', 'sichtungen'].includes(v.start) ? v.start : 'info' } }
function fillSettings() {
  $('#iKt').innerHTML = KTS.map(k => `<label><input type="checkbox" value="${k}"${S.kt.includes(k) ? ' checked' : ''}>${k}</label>`).join('');
  document.querySelectorAll('input[name=iR]').forEach(r => r.checked = +r.value === S.rar);
  $('#iDays').value = String(S.days); $('#iStart').value = S.start;
}
function renderInfo() {
  const ktTxt = S.kt.length === KTS.length ? 'ganze Schweiz' : S.kt.length ? S.kt.join(', ') : 'keine Kantone gewählt';
  const rTxt = S.rar === 2 ? 'nur seltene Arten' : S.rar === 3 ? 'wenig häufige und seltene Arten' : 'alle Arten';
  if (!ORN) { $('#iSum').textContent = ornNone ? 'Noch keine Meldungen geholt. Tippe oben auf «Meldungen von ornitho.ch holen».' : 'Lade Meldungen …'; $('#iList').innerHTML = ''; $('#iNone2').hidden = true; return }
  const cut = new Date(Date.now() - (S.days - 1) * 864e5).toLocaleDateString('sv-SE'), kset = new Set(S.kt);
  const by = new Map();
  for (const p of ORN.pl) {
    if (p.d < cut || !kset.has(p.kt)) continue;
    for (const e of p.s) { const sp = ORN.sp[e.i]; if (sp.r > S.rar) continue;
      if (!by.has(e.i)) by.set(e.i, { sp, pls: [] }); by.get(e.i).pls.push({ ...p, c: e.c }) }
  }
  const list = [...by.entries()].map(([i, v]) => ({ i, ...v, last: v.pls.reduce((m, p) => p.d > m ? p.d : m, '') }))
    .sort((a, b) => a.sp.r - b.sp.r || b.last.localeCompare(a.last) || b.pls.length - a.pls.length);
  const geholt = ORN.at ? new Date(ORN.at).toLocaleString('de-CH', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
  if (!S.kt.length) { $('#iSum').textContent = 'Kein Kanton gewählt – öffne «Einstellungen» und wähle mindestens einen Kanton (oder «Alle»).'; $('#iList').innerHTML = ''; $('#iNone2').hidden = true; return }
  $('#iSum').textContent = `${list.length} Arten · letzte ${S.days} Tage · ${rTxt} · ${ktTxt}${geholt ? ' · geholt ' + geholt : ''}`;
  $('#iList').innerHTML = list.map(x => { const h = photoName(x.sp.n), open = iOpen === x.i;
    const pls = open ? x.pls.sort((a, b) => b.d.localeCompare(a.d)).map(p => `<div class="pl"><div><b>${esc(p.o)}</b></div><div class="sm">${esc(fmtDay(p.d))}${p.c ? ' · ' + esc(p.c) + ' Ind.' : ''}</div>
      <div class="row"><a class="btn pri lk" href="${esc(gmaps(p.a, p.b))}" target="_blank" rel="noopener">Google Maps ${ICON.ext}</a><a class="btn lk" href="${esc(topo(p.a, p.b))}" target="_blank" rel="noopener">swisstopo ${ICON.ext}</a></div></div>`).join('') : '';
    return `<article class="isp"><button data-i="${x.i}" aria-expanded="${open}"><b>${esc(x.sp.n)}</b><span class="rb r${x.sp.r}">${esc(RLAB[x.sp.r] || '')}</span>
      <span class="sm">${x.pls.length} ${x.pls.length === 1 ? 'Ort' : 'Orte'} · zuletzt ${esc(fmtDay(x.last))}${h === 1 ? ' · <span class="tag new">Noch kein Foto</span>' : ''}</span></button>
      ${open ? `<div class="pls"><div class="row"><button class="btn" data-map="${esc(x.sp.n)}">Alle Orte auf der Karte</button></div>${pls}</div>` : ''}</article>` }).join('');
  $('#iNone2').hidden = list.length > 0;
}
$('#iSetBtn').addEventListener('click', () => { const f = $('#iSet'), show = f.hidden; f.hidden = !show; $('#iSetBtn').setAttribute('aria-expanded', show); if (show) fillSettings() });
$('#iAll').addEventListener('click', () => document.querySelectorAll('#iKt input').forEach(c => c.checked = true));
$('#iNone').addEventListener('click', () => document.querySelectorAll('#iKt input').forEach(c => c.checked = false));
$('#iSet').addEventListener('submit', async e => { e.preventDefault();
  const r = document.querySelector('input[name=iR]:checked');
  S = cleanS({ kt: [...document.querySelectorAll('#iKt input:checked')].map(c => c.value), rar: r ? r.value : 3, days: $('#iDays').value, start: $('#iStart').value });
  try { localStorage.setItem('iSet', JSON.stringify(S)) } catch (er) {}
  try { if (uid) await setDoc(doc(fs, `users/${uid}/settings/main`), S); $('#iBusy').textContent = 'Gespeichert.'; $('#iSet').hidden = true; $('#iSetBtn').setAttribute('aria-expanded', 'false') }
  catch (er) { $('#iBusy').textContent = 'Nur auf diesem Gerät gespeichert.' }
  renderInfo() });
$('#iList').addEventListener('click', e => {
  const m = e.target.closest('button[data-map]');
  if (m) { $('#oQ').value = m.dataset.map; $('#oDays').value = String(S.days); $('#oR').value = '9'; setOKts(S.kt);
    location.hash = 'sichtungen'; oMode = 'map'; setView('sichtungen'); return }
  const b = e.target.closest('button[data-i]'); if (!b) return;
  iOpen = iOpen === +b.dataset.i ? null : +b.dataset.i; renderInfo() });

/* ---------- Kantone im Sichtungen-Tab (Mehrfachauswahl) ---------- */
let oKts = null;
function setOKts(list, save = true) {
  oKts = KTS.filter(k => list.includes(k));
  $('#oKtGrid').innerHTML = KTS.map(k => `<label><input type="checkbox" value="${k}"${oKts.includes(k) ? ' checked' : ''}>${k}</label>`).join('');
  $('#oKtSum').textContent = 'Kantone: ' + (oKts.length === 26 ? 'alle' : oKts.length ? oKts.join(', ') : 'keine');
  if (save) { try { localStorage.setItem('oKts', JSON.stringify(oKts)) } catch (e) {} }
  oShow = 60; renderOrn();
}
$('#oKtGrid').addEventListener('change', () => setOKts([...document.querySelectorAll('#oKtGrid input:checked')].map(c => c.value)));
$('#oKtAll').addEventListener('click', () => setOKts(KTS));
$('#oKtNone').addEventListener('click', () => setOKts([]));
$('#oKtInfo').addEventListener('click', () => setOKts(S.kt));
try { const v = JSON.parse(localStorage.getItem('oKts') || 'null'); setOKts(Array.isArray(v) ? v : S.kt, false) } catch (e) { setOKts(S.kt, false) }

const RARTAB = {"Dendrocopos major":5,"Buntspecht":5,"Dendrocoptes medius":3,"Mittelspecht":3,"Nannus troglodytes":5,"Zaunkönig":5,"Turdus viscivorus":5,"Misteldrossel":5,"Poecile palustris":5,"Sumpfmeise":5,"Garrulus glandarius":5,"Eichelhäher":5,"Regulus ignicapilla":4,"Sommergoldhähnchen":4,"Mareca penelope":3,"Pfeifente":3,"Anas crecca":4,"Krickente":4,"Spatula clypeata":3,"Löffelente":3,"Alcedo atthis":3,"Eisvogel":3,"Regulus regulus":5,"Wintergoldhähnchen":5,"Passer montanus":5,"Feldsperling":5,"Chloris chloris":5,"Grünfink":5,"Anser anser":3,"Graugans":3,"Tadorna tadorna":3,"Brandgans":3,"Ardea alba":3,"Silberreiher":3,"Turdus iliacus":3,"Rotdrossel":3,"Streptopelia decaocto":5,"Türkentaube":5,"Milvus milvus":5,"Rotmilan":5,"Picus viridis":5,"Grünspecht":5,"Pica pica":5,"Elster":5,"Sylvia atricapilla":5,"Mönchsgrasmücke":5,"Coccothraustes coccothraustes":4,"Kernbeisser":4,"Cygnus olor":5,"Höckerschwan":5,"Anas platyrhynchos":5,"Stockente":5,"Mareca strepera":4,"Schnatterente":4,"Aythya ferina":4,"Tafelente":4,"Aythya fuligula":5,"Reiherente":5,"Podiceps cristatus":5,"Haubentaucher":5,"Phalacrocorax carbo":5,"Kormoran":5,"Ardea cinerea":5,"Graureiher":5,"Accipiter nisus":3,"Sperber":3,"Buteo buteo":5,"Mäusebussard":5,"Falco tinnunculus":5,"Turmfalke":5,"Gallinula chloropus":4,"Teichhuhn":4,"Fulica atra":5,"Blässhuhn":5,"Vanellus vanellus":3,"Kiebitz":3,"Chroicocephalus ridibundus":5,"Lachmöwe":5,"Larus fuscus":3,"Heringsmöwe":3,"Larus michahellis":5,"Mittelmeermöwe":5,"Columba palumbus":5,"Ringeltaube":5,"Erithacus rubecula":5,"Rotkehlchen":5,"Turdus merula":5,"Amsel":5,"Phylloscopus collybita":5,"Zilpzalp":5,"Cyanistes caeruleus":5,"Blaumeise":5,"Parus major":5,"Kohlmeise":5,"Corvus corone corone":5,"Rabenkrähe":5,"Passer domesticus":5,"Haussperling":5,"Fringilla coelebs":5,"Buchfink":5,"Spinus spinus":4,"Erlenzeisig":4,"Aegithalos caudatus":5,"Schwanzmeise":5,"Lophophanes cristatus":5,"Haubenmeise":5,"Periparus ater":5,"Tannenmeise":5,"Pyrrhula pyrrhula":4,"Gimpel":4,"Turdus pilaris":5,"Wacholderdrossel":5,"Rallus aquaticus":3,"Wasserralle":3,"Sturnus vulgaris":5,"Star":5,"Netta rufina":4,"Kolbenente":4,"Mergus merganser":5,"Gänsesäger":5,"Corvus corax":5,"Kolkrabe":5,"Fringilla montifringilla":4,"Bergfink":4,"Circus macrourus":1,"Steppenweihe":1,"Gavia arctica":3,"Prachttaucher":3,"Tachybaptus ruficollis":4,"Zwergtaucher":4,"Botaurus stellaris":3,"Rohrdommel":3,"Astur gentilis":3,"Habicht":3,"Actitis hypoleucos":3,"Flussuferläufer":3,"Dryocopus martius":4,"Schwarzspecht":4,"Motacilla cinerea":4,"Gebirgsstelze":4,"Motacilla alba":5,"Bachstelze":5,"Sitta europaea":5,"Kleiber":5,"Certhia brachydactyla":5,"Gartenbaumläufer":5,"Pyrrhocorax graculus":5,"Alpendohle":5,"Circus cyaneus":3,"Kornweihe":3,"Aythya nyroca":3,"Moorente":3,"Haliaeetus albicilla":1,"Seeadler":1,"Microcarbo pygmaeus":1,"Zwergscharbe":1,"Aquila chrysaetos":3,"Steinadler":3,"Loxia curvirostra":5,"Fichtenkreuzschnabel":5,"Nucifraga caryocatactes":5,"Tannenhäher":5,"Strix aluco":3,"Waldkauz":3,"Gallinago gallinago":3,"Bekassine":3,"Phoenicurus ochruros":5,"Hausrotschwanz":5,"Pluvialis apricaria":2,"Goldregenpfeifer":2,"Anthus pratensis":3,"Wiesenpieper":3,"Larus canus":3,"Sturmmöwe":3,"Falco peregrinus":3,"Wanderfalke":3,"Falco cherrug":1,"Würgfalke":1,"Carduelis carduelis":5,"Stieglitz":5,"Anthus spinoletta":4,"Bergpieper":4,"Turdus philomelos":5,"Singdrossel":5,"Coloeus monedula":4,"Dohle":4,"Corvus frugilegus":5,"Saatkrähe":5,"Emberiza citrinella":4,"Goldammer":4,"Schoeniclus schoeniclus":4,"Rohrammer":4,"Cinclus cinclus":4,"Wasseramsel":4,"Larus sp.":4,"unbest. Grossmöwe":4,"Anas acuta":3,"Spiessente":3,"Podiceps nigricollis":4,"Schwarzhalstaucher":4,"Emberiza cia":3,"Zippammer":3,"Cisticola juncidis":1,"Zistensänger":1,"Clangula hyemalis":2,"Eisente":2,"Mergus serrator":3,"Mittelsäger":3,"Columba livia f. domestica":5,"Strassentaube":5,"Emberiza leucocephalos":1,"Fichtenammer":1,"Certhia familiaris":5,"Waldbaumläufer":5,"Circus aeruginosus":3,"Rohrweihe":3,"Cygnus cygnus":3,"Singschwan":3,"Calidris alpina":3,"Alpenstrandläufer":3,"Numenius arquata":3,"Grosser Brachvogel":3,"Ardea ibis":3,"Kuhreiher":3,"Alauda arvensis":4,"Feldlerche":4,"Linaria cannabina":4,"Bluthänfling":4,"Ciconia ciconia":4,"Weissstorch":4,"Prunella modularis":4,"Heckenbraunelle":4,"Dryobates minor":3,"Kleinspecht":3,"Lanius excubitor":3,"Raubwürger":3,"Gavia immer":2,"Eistaucher":2,"Anser albifrons":2,"Blässgans":2,"Bucephala clangula":4,"Schellente":4,"Grus grus":3,"Kranich":3,"Columba oenas":3,"Hohltaube":3,"Hirundo rustica":5,"Rauchschwalbe":5,"Cettia cetti":1,"Seidensänger":1,"Panurus biarmicus":3,"Bartmeise":3,"Saxicola rubicola":3,"Schwarzkehlchen":3,"Serinus serinus":4,"Girlitz":4,"Poecile montanus rhenanus / salicarius":3,"Weidenmeise":3,"Circus sp.":3,"unbest. Weihe":3,"Tyto alba":3,"Schleiereule":3,"Aythya marila":2,"Bergente":2,"Podiceps auritus":2,"Ohrentaucher":2,"Gavia stellata":3,"Sterntaucher":3,"Poecile montanus":4,"Mönchsmeise (Alpen-_oder_Weidenmeise)":4,"Aythya ferina x nyroca":3,"Hybrid Tafel- x Moorente":3,"Larus cachinnans":3,"Steppenmöwe":3,"Phasianus colchicus":3,"Jagdfasan":3,"Anser cf. domestica":5,"Hausgans":5,"Aythya fuligula x nyroca":3,"Hybrid Reiher- x Moorente":3,"Somateria mollissima":3,"Eiderente":3,"Podiceps grisegena":3,"Rothalstaucher":3,"Emberiza cirlus":3,"Zaunammer":3,"Acanthis flammea cabaret":3,"Alpenbirkenzeisig":3,"Lymnocryptes minimus":2,"Zwergschnepfe":2,"Tringa ochropus":3,"Waldwasserläufer":3,"Passeriformes sp.":5,"unbest. Sperlingsvogel":5,"Tichodroma muraria":3,"Mauerläufer":3,"Aythya ferina x fuligula":3,"Hybrid Tafel- x Reiherente":3,"Hydrocoloeus minutus":3,"Zwergmöwe":3,"Ptyonoprogne rupestris":3,"Felsenschwalbe":3,"Aves sp.":5,"unbestimmter Vogel":5,"Ichthyaetus melanocephalus":3,"Schwarzkopfmöwe":3,"Corvus corone cornix":5,"Nebelkrähe":5,"Passer italiae":4,"Italiensperling":4,"Aythya fuligula x marila":3,"Hybrid Reiher- x Bergente":3,"Larus argentatus":2,"Silbermöwe":2,"Anas platyrhynchos f. domestica":5,"Hausente":5,"Melanitta fusca":3,"Samtente":3,"Falco columbarius":3,"Merlin":3,"Turdus torquatus":4,"Ringdrossel":4,"Carduelis citrinella":3,"Zitronenzeisig":3,"Aegithalos caudatus caudatus":2,"Schwanzmeise (ssp. caudatus)":2,"Scolopax rusticola":3,"Waldschnepfe":3,"Fringillidae sp.":4,"Fink, unbestimmt":4,"Haselhuhn":4,"Tetrastes bonasia":4,"Alpenschneehuhn":4,"Lagopus muta":4,"Auerhuhn":4,"Tetrao urogallus":4,"Birkhuhn":4,"Lyrurus tetrix":4,"Wachtel":4,"Coturnix coturnix":4,"Steinhuhn":4,"Alectoris graeca":4,"Rebhuhn":4,"Perdix perdix":4,"Ziegenmelker":4,"Caprimulgus europaeus":4,"Alpensegler":4,"Tachymarptis melba":4,"Mauersegler":4,"Apus apus":4,"Fahlsegler":4,"Apus pallidus":4,"Kuckuck":4,"Cuculus canorus":4,"Turteltaube":4,"Streptopelia turtur":4,"Wachtelkönig":4,"Crex crex":4,"Tüpfelsumpfhuhn":4,"Porzana porzana":4,"Kleines Sumpfhuhn":4,"Zapornia parva":4,"Flussregenpfeifer":4,"Charadrius dubius":4,"Flussseeschwalbe":4,"Sterna hirundo":4,"Zwergdommel":4,"Botaurus minutus":4,"Purpurreiher":4,"Ardea purpurea":4,"Wespenbussard":4,"Pernis apivorus":4,"Bartgeier":4,"Gypaetus barbatus":4,"Schlangenadler":4,"Circaetus gallicus":4,"Schwarzmilan":4,"Milvus migrans":4,"Raufusskauz":4,"Aegolius funereus":4,"Sperlingskauz":4,"Glaucidium passerinum":4,"Steinkauz":4,"Athene noctua":4,"Zwergohreule":4,"Otus scops":4,"Waldohreule":4,"Asio otus":4,"Uhu":4,"Bubo bubo":4,"Wiedehopf":4,"Upupa epops":4,"Bienenfresser":4,"Merops apiaster":4,"Wendehals":4,"Jynx torquilla":4,"Dreizehenspecht":4,"Picoides tridactylus":4,"Weissrückenspecht":4,"Dendrocopos leucotos":4,"Grauspecht":4,"Picus canus":4,"Baumfalke":4,"Falco subbuteo":4,"Pirol":4,"Oriolus oriolus":4,"Neuntöter":4,"Lanius collurio":4,"Alpenkrähe":4,"Pyrrhocorax pyrrhocorax":4,"Corvus corone":4,"Corvus cornix":4,"Mönchsmeise":4,"Heidelerche":4,"Lullula arborea":4,"Uferschwalbe":4,"Riparia riparia":4,"Mehlschwalbe":4,"Delichon urbicum":4,"Waldlaubsänger":4,"Phylloscopus sibilatrix":4,"Berglaubsänger":4,"Phylloscopus bonelli":4,"Fitis":4,"Phylloscopus trochilus":4,"Drosselrohrsänger":4,"Acrocephalus arundinaceus":4,"Teichrohrsänger":4,"Acrocephalus scirpaceus":4,"Sumpfrohrsänger":4,"Acrocephalus palustris":4,"Orpheusspötter":4,"Hippolais polyglotta":4,"Gelbspötter":4,"Hippolais icterina":4,"Rohrschwirl":4,"Locustella luscinioides":4,"Feldschwirl":4,"Locustella naevia":4,"Gartengrasmücke":4,"Sylvia borin":4,"Klappergrasmücke":4,"Curruca curruca":4,"Dorngrasmücke":4,"Curruca communis":4,"Troglodytes troglodytes":4,"Grauschnäpper":4,"Muscicapa striata":4,"Nachtigall":4,"Luscinia megarhynchos":4,"Blaukehlchen":4,"Luscinia svecica":4,"Trauerschnäpper":4,"Ficedula hypoleuca":4,"Halsbandschnäpper":4,"Ficedula albicollis":4,"Gartenrotschwanz":4,"Phoenicurus phoenicurus":4,"Steinrötel":4,"Monticola saxatilis":4,"Blaumerle":4,"Monticola solitarius":4,"Braunkehlchen":4,"Saxicola rubetra":4,"Steinschmätzer":4,"Oenanthe oenanthe":4,"Schneesperling":4,"Montifringilla nivalis":4,"Alpenbraunelle":4,"Prunella collaris":4,"Schafstelze":4,"Motacilla flava":4,"Brachpieper":4,"Anthus campestris":4,"Baumpieper":4,"Anthus trivialis":4,"Karmingimpel":4,"Carpodacus erythrinus":4,"Birkenzeisig":4,"Acanthis flammea":4,"Grauammer":4,"Emberiza calandra":4,"Emberiza schoeniclus":4,"Knäkente":4,"Spatula querquedula":4,"Zwergsäger":4,"Mergellus albellus":4,"Fischadler":4,"Pandion haliaetus":4};
/* ---------- KML-Import (offizieller Export von ornitho.ch) ---------- */
const MONATE = { januar: 1, februar: 2, 'märz': 3, maerz: 3, april: 4, mai: 5, juni: 6, juli: 7, august: 8, september: 9, oktober: 10, november: 11, dezember: 12,
  janvier: 1, 'février': 2, mars: 3, avril: 4, juin: 6, juillet: 7, 'août': 8, septembre: 9, octobre: 10, novembre: 11, 'décembre': 12 };
function kmlDate(t) { const m = String(t).match(/(\d{1,2})\.?\s+([A-Za-zÄÖÜäöüéû]+)\s+(\d{4})/); if (!m) return ''; const mo = MONATE[m[2].toLowerCase()]; return mo ? `${m[3]}-${String(mo).padStart(2, '0')}-${m[1].padStart(2, '0')}` : '' }
const unent = s => String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&amp;/g, '&');
function parseKml(text) {
  const rows = [];
  for (const blk of String(text).split('<Placemark').slice(1)) {
    const nm = (blk.match(/<name>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/name>/) || [])[1] || '';
    const ds = unent((blk.match(/<description>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/description>/) || [])[1] || '');
    const co = (blk.match(/<coordinates>\s*([-\d.]+)\s*,\s*([-\d.]+)/) || []);
    const sp = ds.match(/<b>\s*([^<]+?)\s*<\/b>\s*<span[^>]*>\s*\(([^)]+)\)/);
    const ort = (ds.match(/Ort<\/b>\s*:\s*<br\/?>\s*([^<]+?)\s*(?:-\s*[A-Za-zÄÖÜäöüé ]+\s*)?(?:\[[\d\s/.]+\])?\s*<br/) || [])[1] || '';
    const d = kmlDate(ds.split('<br')[0]);
    if (!sp || !co[1] || !d) continue;
    const cnt = (nm.trim().match(/^(\S+)\s/) || [])[1] || '';
    rows.push({ d, o: ort.replace(/\s*-\s*Schweiz\s*$/, '').trim(), a: +(+co[2]).toFixed(5), b: +(+co[1]).toFixed(5), n: sp[1].trim(), l: sp[2].trim(), r: RARTAB[sp[2].trim()] ?? RARTAB[sp[1].trim()] ?? 2, c: cnt === '1' ? '' : cnt });
  }
  return rows;
}
function rowsToPayload(rows, p) {
  const out = {}, byDay = {};
  for (const x of rows) (byDay[x.d] = byDay[x.d] || []).push(x);
  for (const [day, list] of Object.entries(byDay)) {
    const sp = [], si = {}, pl = {};
    for (const x of list) {
      const k = x.l + '|' + x.n; if (si[k] == null) { si[k] = sp.length; sp.push([x.n, x.l, x.r]) }
      const pk = x.o + '|' + x.a + '|' + x.b; (pl[pk] = pl[pk] || [x.d, x.o, x.a, x.b, []])[4].push(x.c ? [si[k], x.c] : si[k]);
    }
    out[day] = JSON.stringify({ sp, pl: Object.values(pl) });
  }
  return { t: 'birding-orn', v: 2, at: new Date().toISOString(), p, days: out };
}

$('#iKml').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  $('#iImp').textContent = 'Lese KML-Datei …';
  try {
    const rows = parseKml(await f.text());
    if (!rows.length) { $('#iImp').textContent = 'In dieser Datei wurden keine Beobachtungen gefunden. Ist es ein KML-Export von ornitho.ch?'; return }
    await importOrn(rowsToPayload(rows, { src: 'kml', file: f.name.slice(0, 80) }));
  } catch (er) { $('#iImp').textContent = 'Die Datei konnte nicht gelesen werden.' }
});

/* ---------- Import von ornitho.ch (über das Lesezeichen «Birding holen») ---------- */
const BM_SRC = "(async () => {\n  if (!/(^|\\.)ornitho\\.ch$/.test(location.hostname)) { alert('Bitte zuerst ornitho.ch öffnen und dann «Birding holen» antippen.'); return }\n  const old = document.getElementById('birding-box'); if (old) old.remove();\n  let P = { d: 5, r: 3, k: null };\n  try { const m = location.hash.match(/birding=([^&]+)/); if (m) P = Object.assign(P, JSON.parse(decodeURIComponent(m[1]))) } catch (e) {}\n  const K = ['AG','AI','AR','BE','BL','BS','FR','GE','GL','GR','JU','LU','NE','NW','OW','SG','SH','SO','SZ','TG','TI','UR','VD','VS','ZG','ZH'];\n  const days = Math.min(15, Math.max(1, +P.d || 5)), r = [2, 3, 9].includes(+P.r) ? +P.r : 3;\n  const ks = Array.isArray(P.k) && P.k.length ? P.k.filter(k => K.includes(k)) : K;\n  const box = document.createElement('div'); box.id = 'birding-box';\n  box.style.cssText = 'position:fixed;z-index:2147483647;left:50%;top:16px;transform:translateX(-50%);background:#163d2f;color:#fff;font:15px/1.45 system-ui,-apple-system,sans-serif;padding:16px 18px;border-radius:14px;box-shadow:0 8px 28px rgba(0,0,0,.45);width:min(92vw,430px)';\n  document.body.appendChild(box);\n  const btn = 'background:#f6c90e;color:#1d1603;border:0;border-radius:10px;height:40px;padding:0 14px;font-weight:700;font-size:15px;margin:10px 8px 0 0;cursor:pointer';\n  const say = h => { box.innerHTML = '<b style=\"font-size:17px\">Birding</b><br>' + h + '<br><button id=\"bh-x\" style=\"' + btn + ';background:#fff;color:#163d2f\">Schliessen</button>'; box.querySelector('#bh-x').onclick = () => box.remove() };\n  const rTxt = r === 2 ? 'seltene Arten' : r === 3 ? 'wenig häufige und seltene Arten' : 'alle Arten';\n  say(`Hole ${rTxt}, letzte ${days} Tage, ${ks.length === 26 ? 'ganze Schweiz' : ks.join(', ')} …`);\n  const now = new Date(), dd = String(now.getDate()).padStart(2, '0'), mm = String(now.getMonth() + 1).padStart(2, '0');\n  const cat = { never: 1, veryrare: 1, rare: 1, unusual: r >= 3 ? 1 : 0, escaped: 0, common: r >= 9 ? 1 : 0, verycommon: r >= 9 ? 1 : 0 };\n  const bits = K.map(k => ks.includes(k) ? '1' : '0').join('') + '0'.repeat(25);\n  const base = location.origin + '/index.php?m_id=1351&content=observations_by_page&backlink=skip&p_c=duration&p_cc=-&sp_tg=1'\n    + `&sp_DateSynth=${dd}.${mm}.${now.getFullYear()}&sp_DChoice=offset&sp_DOffset=${days}&sp_SChoice=category`\n    + Object.entries(cat).map(([k, v]) => `&sp_Cat[${k}]=${v}`).join('')\n    + '&sp_PChoice=canton&sp_cC=' + bits\n    + '&sp_FChoice=list&sp_FGraphFormat=auto&sp_FMapFormat=none&sp_FDisplay=DATE_PLACE_SPECIES&sp_FOrder=ALPHA&sp_FOrderListSpecies=ALPHA&sp_FListSpeciesChoice=DATA&sp_FOrderSynth=ALPHA&sp_FGraphChoice=DATA&sp_DFormat=DESC&sp_FAltScale=250&sp_FAltChoice=DATA&sp_FExportFormat=XLS&txid=1&mp_current_page=';\n  const RAR = { verycommon: 5, common: 4, unusual: 3, rare: 2, veryrare: 1, never: 0 };\n  const rows = [];\n  let p = 1;\n  for (; p <= 400; p++) {\n    let j = null;\n    try { j = await (await fetch(base + p, { credentials: 'include' })).json() } catch (e) {}\n    const data = j && j.data; if (!data || !data.length) break;\n    for (const x of data) {\n      if (x.is_hidden || x.is_admin_hidden) continue;\n      const sa = x.species_array || {}; if (sa.rarity === 'escaped') continue;\n      const n = String(sa.name || '').replace(/\\|/g, ''); if (!n || !x.lat || !x.lon) continue;\n      rows.push({ d: String(x.date_raw || '').slice(0, 10), o: (x.listSubmenu && x.listSubmenu.title) || '', a: +(+x.lat).toFixed(5), b: +(+x.lon).toFixed(5), n, l: sa.latin_name || '', r: RAR[sa.rarity] ?? 9, c: String(x.birds_count_raw || '') });\n    }\n    box.firstChild && (box.innerHTML = `<b style=\"font-size:17px\">Birding</b><br>Seite ${p} · ${rows.length} Meldungen …`);\n    await new Promise(z => setTimeout(z, 300));\n  }\n  if (!rows.length) { say('Keine Meldungen gefunden. Bist du auf ornitho.ch und ist die Seite vollständig geladen?'); return }\n  const out = {}, byDay = {};\n  for (const x of rows) (byDay[x.d] = byDay[x.d] || []).push(x);\n  for (const [day, list] of Object.entries(byDay)) {\n    const sp = [], si = {}, pl = {};\n    for (const x of list) {\n      const k = x.l + '|' + x.n; if (si[k] == null) { si[k] = sp.length; sp.push([x.n, x.l, x.r]) }\n      const pk = x.o + '|' + x.a + '|' + x.b; (pl[pk] = pl[pk] || [x.d, x.o, x.a, x.b, []])[4].push(x.c && x.c !== '1' ? [si[k], x.c] : si[k]);\n    }\n    out[day] = JSON.stringify({ sp, pl: Object.values(pl) });\n  }\n  const payload = { t: 'birding-orn', v: 2, at: new Date().toISOString(), p: { d: days, r, k: ks }, days: out };\n  let ok = false;\n  if (window.opener) {\n    const ack = new Promise(res => { const h = e => { if (e.data && e.data.t === 'birding-ok') { removeEventListener('message', h); res(true) } }; addEventListener('message', h); setTimeout(() => res(false), 4000) });\n    try { window.opener.postMessage(payload, '*'); ok = await ack } catch (e) {}\n  }\n  if (ok) { say(`Fertig: ${rows.length} Meldungen in deine App übertragen. Du kannst dieses Fenster schliessen.`); return }\n  const txt = JSON.stringify(payload);\n  say(`${rows.length} Meldungen geholt. Tippe auf «Kopieren», gehe zurück in die App und tippe dort im Info-Tab auf «Daten einfügen».<br><button id=\"bh-c\" style=\"${btn}\">Kopieren</button><textarea id=\"bh-t\" readonly style=\"width:100%;height:60px;margin-top:10px;font-size:12px;border-radius:8px;border:0;padding:6px\"></textarea>`);\n  const ta = box.querySelector('#bh-t'); ta.value = txt;\n  box.querySelector('#bh-c').onclick = async ev => {\n    const b = ev.target;\n    try { await navigator.clipboard.writeText(txt); b.textContent = 'Kopiert' }\n    catch (e) { ta.focus(); ta.select(); ta.setSelectionRange(0, txt.length); try { document.execCommand('copy'); b.textContent = 'Kopiert' } catch (e2) { b.textContent = 'Bitte Text markieren und kopieren' } }\n  };\n})();";
const BM_URL = 'javascript:' + encodeURIComponent(BM_SRC);
$('#bmLink').href = BM_URL;
$('#bmLink').addEventListener('click', e => { e.preventDefault(); $('#iImp').textContent = 'Diesen Knopf nicht anklicken, sondern mit der Maus in die Lesezeichenleiste ziehen.' });
$('#bmCopy').addEventListener('click', async e => { const b = e.target;
  try { await navigator.clipboard.writeText(BM_URL); b.textContent = 'Kopiert' }
  catch (er) { const t = document.createElement('textarea'); t.value = BM_URL; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); b.textContent = 'Kopiert' } catch (e2) { b.textContent = 'Kopieren nicht möglich' } t.remove() } });
$('#iFetch').addEventListener('click', () => {
  const q = encodeURIComponent(JSON.stringify({ d: S.days, r: S.rar, k: S.kt }));
  window.open(`https://www.ornitho.ch/index.php?m_id=4&sp_DOffset=${S.days}#birding=${q}`, '_blank');
  $('#iImp').textContent = 'ornitho.ch ist geöffnet – tippe dort auf dein Lesezeichen «Birding holen».';
});
window.addEventListener('message', e => {
  if (e.origin !== 'https://www.ornitho.ch' && e.origin !== 'https://ornitho.ch') return;
  const v = e.data; if (!v || v.t !== 'birding-orn') return;
  try { e.source && e.source.postMessage({ t: 'birding-ok' }, e.origin) } catch (er) {}
  importOrn(v);
});
$('#iPasteGo').addEventListener('click', async () => { let v;
  try { v = JSON.parse($('#iPaste').value.trim()) } catch (e) { $('#iImp').textContent = 'Das sieht nicht nach Birding-Daten aus. Bitte auf ornitho.ch nochmals «Kopieren» tippen.'; return }
  if (await importOrn(v)) $('#iPaste').value = '' });
async function importOrn(v) {
  if (!v || v.t !== 'birding-orn' || !v.days || typeof v.days !== 'object') { $('#iImp').textContent = 'Ungültige Daten.'; return false }
  if (!uid) { $('#iImp').textContent = 'Bitte zuerst anmelden.'; return false }
  const entries = Object.entries(v.days).filter(([d, j]) => /^\d{4}-\d{2}-\d{2}$/.test(d) && typeof j === 'string' && j.length < 950000);
  if (!entries.length) { $('#iImp').textContent = 'Keine Meldungen in den Daten.'; return false }
  $('#iImp').textContent = 'Speichere Meldungen …';
  try {
    const at = typeof v.at === 'string' ? v.at.slice(0, 40) : new Date().toISOString(), f = JSON.stringify(v.p || {}).slice(0, 500);
    const keep = new Set(entries.map(x => x[0]));
    for (const [d, json] of entries) await setDoc(doc(fs, 'orn', d), { d, at, json, f });
    const snap = await getDocs(collection(fs, 'orn'));
    for (const x of snap.docs) if (!keep.has(x.id)) await deleteDoc(x.ref);
    await loadOrn();
    $('#iImp').textContent = `Meldungen übernommen (${entries.length} ${entries.length === 1 ? 'Tag' : 'Tage'}).`;
    if (view !== 'info') { location.hash = 'info'; setView('info') }
    return true;
  } catch (e) { $('#iImp').textContent = 'Speichern fehlgeschlagen: ' + (e && (e.code || e.message)); return false }
}

/* ---------- Navigation & Events ---------- */
function setView(v) { view = ['sichtungen', 'info', 'fotos'].includes(v) ? v : 'fotos';
  document.querySelectorAll('.tabs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === view));
  $('#sv').hidden = view !== 'sichtungen'; $('#iv').hidden = view !== 'info'; $('main').hidden = view !== 'fotos'; $('.tools').hidden = view !== 'fotos';
  if (view === 'info') renderInfo();
  if (view === 'sichtungen') { $('#artList').innerHTML = species().map(s => `<option value="${esc(s.name)}">`).join(''); renderSights(); if (oMode === 'map') setMode('map'); else renderOrn() } }
document.querySelectorAll('.tabs button').forEach(b => b.addEventListener('click', () => { location.hash = b.dataset.v; setView(b.dataset.v) }));
window.addEventListener('hashchange', () => setView(location.hash.slice(1)));
$('#grid').addEventListener('click', e => { const b = e.target.closest('.sp'); if (b) openSp(b.dataset.id) });
$('#strip').addEventListener('click', e => { const b = e.target.closest('button[data-p]'); if (b) { sel = b.dataset.p; fillDetail() } });
$('#q').addEventListener('input', e => { query = e.target.value; render() });
document.querySelectorAll('.seg[aria-label=Filter] button').forEach(b => b.addEventListener('click', () => { filter = b.dataset.f; document.querySelectorAll('.seg[aria-label=Filter] button').forEach(x => x.setAttribute('aria-pressed', x === b)); render() }));
$('#file').addEventListener('change', e => { const f = [...e.target.files]; e.target.value = ''; upload(f) });
$('#delPhoto').addEventListener('click', removePhoto);
$('#mkCover').addEventListener('click', makeCover);
$('#delSp').addEventListener('click', delSpecies);
$('#saveMeta').addEventListener('click', saveMeta);
$('#close').addEventListener('click', closeAll);
$('#addBtn').addEventListener('click', () => { $('#ov2').classList.add('on'); setTimeout(() => $('#aName').focus(), 50) });
$('#aCancel').addEventListener('click', closeAll);
$('#aName').addEventListener('input', e => e.target.setCustomValidity(''));
$('#addF').addEventListener('submit', addSpecies);
['#ov', '#ov2'].forEach(s => $(s).addEventListener('click', e => { if (e.target === e.currentTarget) closeAll() }));
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeAll();
  if ($('#ov').classList.contains('on') && cur && photos[cur.id] && (e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) {
    const it = photos[cur.id].items, i = it.findIndex(x => x.id === sel); sel = it[(i + (e.key === 'ArrowRight' ? 1 : -1) + it.length) % it.length].id; fillDetail() } });
$('#sDate').value = today();
try { if (localStorage.getItem('oMode') === 'map') oMode = 'map' } catch (e) {}

/* ---------- Start ---------- */
(async () => {
  try { BASE = await (await fetch('data/arten.json')).json() } catch (e) { BASE = [] }
  render();
  if (firebaseConfig.apiKey.startsWith('HIER')) { $('#login').hidden = false; $('#lErr').textContent = 'Firebase ist noch nicht eingerichtet: Bitte config.js ausfüllen (siehe Anleitung).' }
})();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
