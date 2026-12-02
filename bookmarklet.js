(async () => {
  if (!/(^|\.)ornitho\.ch$/.test(location.hostname)) { alert('Bitte zuerst ornitho.ch öffnen und dann «Birding holen» antippen.'); return }
  const old = document.getElementById('birding-box'); if (old) old.remove();
  let P = { d: 5, r: 3, k: null };
  try { const m = location.hash.match(/birding=([^&]+)/); if (m) P = Object.assign(P, JSON.parse(decodeURIComponent(m[1]))) } catch (e) {}
  const K = ['AG','AI','AR','BE','BL','BS','FR','GE','GL','GR','JU','LU','NE','NW','OW','SG','SH','SO','SZ','TG','TI','UR','VD','VS','ZG','ZH'];
  const days = Math.min(15, Math.max(1, +P.d || 5)), r = [2, 3, 9].includes(+P.r) ? +P.r : 3;
  const ks = Array.isArray(P.k) && P.k.length ? P.k.filter(k => K.includes(k)) : K;
  const box = document.createElement('div'); box.id = 'birding-box';
  box.style.cssText = 'position:fixed;z-index:2147483647;left:50%;top:16px;transform:translateX(-50%);background:#163d2f;color:#fff;font:15px/1.45 system-ui,-apple-system,sans-serif;padding:16px 18px;border-radius:14px;box-shadow:0 8px 28px rgba(0,0,0,.45);width:min(92vw,430px)';
  document.body.appendChild(box);
  const btn = 'background:#f6c90e;color:#1d1603;border:0;border-radius:10px;height:40px;padding:0 14px;font-weight:700;font-size:15px;margin:10px 8px 0 0;cursor:pointer';
  const say = h => { box.innerHTML = '<b style="font-size:17px">Birding</b><br>' + h + '<br><button id="bh-x" style="' + btn + ';background:#fff;color:#163d2f">Schliessen</button>'; box.querySelector('#bh-x').onclick = () => box.remove() };
  const rTxt = r === 2 ? 'seltene Arten' : r === 3 ? 'wenig häufige und seltene Arten' : 'alle Arten';
  say(`Hole ${rTxt}, letzte ${days} Tage, ${ks.length === 26 ? 'ganze Schweiz' : ks.join(', ')} …`);
  const now = new Date(), dd = String(now.getDate()).padStart(2, '0'), mm = String(now.getMonth() + 1).padStart(2, '0');
  const cat = { never: 1, veryrare: 1, rare: 1, unusual: r >= 3 ? 1 : 0, escaped: 0, common: r >= 9 ? 1 : 0, verycommon: r >= 9 ? 1 : 0 };
  const bits = K.map(k => ks.includes(k) ? '1' : '0').join('') + '0'.repeat(25);
  const base = location.origin + '/index.php?m_id=1351&content=observations_by_page&backlink=skip&p_c=duration&p_cc=-&sp_tg=1'
    + `&sp_DateSynth=${dd}.${mm}.${now.getFullYear()}&sp_DChoice=offset&sp_DOffset=${days}&sp_SChoice=category`
    + Object.entries(cat).map(([k, v]) => `&sp_Cat[${k}]=${v}`).join('')
    + '&sp_PChoice=canton&sp_cC=' + bits
    + '&sp_FChoice=list&sp_FGraphFormat=auto&sp_FMapFormat=none&sp_FDisplay=DATE_PLACE_SPECIES&sp_FOrder=ALPHA&sp_FOrderListSpecies=ALPHA&sp_FListSpeciesChoice=DATA&sp_FOrderSynth=ALPHA&sp_FGraphChoice=DATA&sp_DFormat=DESC&sp_FAltScale=250&sp_FAltChoice=DATA&sp_FExportFormat=XLS&txid=1&mp_current_page=';
  const RAR = { verycommon: 5, common: 4, unusual: 3, rare: 2, veryrare: 1, never: 0 };
  const rows = [];
  let p = 1;
  for (; p <= 400; p++) {
    let j = null;
    try { j = await (await fetch(base + p, { credentials: 'include' })).json() } catch (e) {}
    const data = j && j.data; if (!data || !data.length) break;
    for (const x of data) {
      if (x.is_hidden || x.is_admin_hidden) continue;
      const sa = x.species_array || {}; if (sa.rarity === 'escaped') continue;
      const n = String(sa.name || '').replace(/\|/g, ''); if (!n || !x.lat || !x.lon) continue;
      rows.push({ d: String(x.date_raw || '').slice(0, 10), o: (x.listSubmenu && x.listSubmenu.title) || '', a: +(+x.lat).toFixed(5), b: +(+x.lon).toFixed(5), n, l: sa.latin_name || '', r: RAR[sa.rarity] ?? 9, c: String(x.birds_count_raw || '') });
    }
    box.firstChild && (box.innerHTML = `<b style="font-size:17px">Birding</b><br>Seite ${p} · ${rows.length} Meldungen …`);
    await new Promise(z => setTimeout(z, 300));
  }
  if (!rows.length) { say('Keine Meldungen gefunden. Bist du auf ornitho.ch und ist die Seite vollständig geladen?'); return }
  const out = {}, byDay = {};
  for (const x of rows) (byDay[x.d] = byDay[x.d] || []).push(x);
  for (const [day, list] of Object.entries(byDay)) {
    const sp = [], si = {}, pl = {};
    for (const x of list) {
      const k = x.l + '|' + x.n; if (si[k] == null) { si[k] = sp.length; sp.push([x.n, x.l, x.r]) }
      const pk = x.o + '|' + x.a + '|' + x.b; (pl[pk] = pl[pk] || [x.d, x.o, x.a, x.b, []])[4].push(x.c && x.c !== '1' ? [si[k], x.c] : si[k]);
    }
    out[day] = JSON.stringify({ sp, pl: Object.values(pl) });
  }
  const payload = { t: 'birding-orn', v: 2, at: new Date().toISOString(), p: { d: days, r, k: ks }, days: out };
  let ok = false;
  if (window.opener) {
    const ack = new Promise(res => { const h = e => { if (e.data && e.data.t === 'birding-ok') { removeEventListener('message', h); res(true) } }; addEventListener('message', h); setTimeout(() => res(false), 4000) });
    try { window.opener.postMessage(payload, '*'); ok = await ack } catch (e) {}
  }
  if (ok) { say(`Fertig: ${rows.length} Meldungen in deine App übertragen. Du kannst dieses Fenster schliessen.`); return }
  const txt = JSON.stringify(payload);
  say(`${rows.length} Meldungen geholt. Tippe auf «Kopieren», gehe zurück in die App und tippe dort im Info-Tab auf «Daten einfügen».<br><button id="bh-c" style="${btn}">Kopieren</button><textarea id="bh-t" readonly style="width:100%;height:60px;margin-top:10px;font-size:12px;border-radius:8px;border:0;padding:6px"></textarea>`);
  const ta = box.querySelector('#bh-t'); ta.value = txt;
  box.querySelector('#bh-c').onclick = async ev => {
    const b = ev.target;
    try { await navigator.clipboard.writeText(txt); b.textContent = 'Kopiert' }
    catch (e) { ta.focus(); ta.select(); ta.setSelectionRange(0, txt.length); try { document.execCommand('copy'); b.textContent = 'Kopiert' } catch (e2) { b.textContent = 'Bitte Text markieren und kopieren' } }
  };
})();
