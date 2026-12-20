/* Album sheet designs (the user's own album PSDs, emptied). Packs live in frames/sheets-*.js, or are loaded once from a
   pack file and then kept in this browser. Each sheet becomes a template (S.templates entry with `pack`). */
window.SHEET_PACKS = window.SHEET_PACKS || [];
const Sheets = (() => {
  let open = localStorage.getItem('lokk-sheetpack') ?? '*', filter = 0, names = [];
  const blob = d => { const c = d.indexOf(','), bin = atob(d.slice(c + 1)), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); return new Blob([u8], { type: d.slice(5, d.indexOf(';')) }); };
  const all = () => S.templates.filter(t => t.pack);

  function use(p) {   // put one pack into the tool
    const b = {};
    for (const [id, a] of Object.entries(p.assets)) {
      const f = blob(a.d), t = a.t ? blob(a.t) : null; b[id] = { id, name: p.name, group: 'frame', pack: p.id, w: a.w, h: a.h, blob: f, small: t };
      S.assets.set(id, { ...b[id], blob: undefined, small: undefined, url: URL.createObjectURL(f), tu: t && URL.createObjectURL(t) });
      a.d = a.t = '';
    }
    const ids = new Set(p.sheets.map(s => s.id));
    S.templates = [...S.templates.filter(t => !ids.has(t.id)), ...p.sheets.map(s => ({ ...s, pack: p.id, packName: p.name }))];
    return Object.values(b);
  }
  function load() { for (const p of window.SHEET_PACKS) use(p); }
  async function importFile(f) {
    const s = await f.text(), p = JSON.parse(s.slice(s.indexOf('({') + 1, s.lastIndexOf('})') + 1));
    if (!p.sheets || !p.assets || !p.id) throw new Error('idu design pack alla');
    const list = use(p);
    if (DB.ok()) { for (const a of list) await DB.put('assets', a); for (const t of S.templates.filter(t => t.pack === p.id)) await DB.put('templates', t); }
    return p.sheets.length;
  }

  /* ---------- choosing ---------- */
  // plain boxes may stretch to any album size; drawn art only when the shape is close to the PSD's
  const plain = t => t.items.every(i => i.kind === 'block' || (i.kind === 'photo' && !i.mask));
  const fits = t => { const r = (S.size.W / S.size.H) / (t.aspect || 1); return !t.pack || Math.max(r, 1 / r) <= 1.3 || (plain(t) && Math.max(r, 1 / r) <= 2.3); };
  function cropCost(t, ids) {   // how much the photos would be cut in this design
    const q = S.size.W / S.size.H, sl = t.items.filter(i => i.kind === 'photo').sort((a, b) => b.nw * b.nh - a.nw * a.nh), left = ids.map(id => S.photos[id].ar);
    let sum = 0;
    for (const s of sl) { if (!left.length) break; let k = 0, bd = Infinity; left.forEach((ar, j) => { const d = Math.abs(Math.log(s.nw / s.nh * q / ar)); if (d < bd) { bd = d; k = j; } }); sum += bd; left.splice(k, 1); }
    return sum / Math.max(1, sl.length);
  }
  function ranked(ids) {
    const n = {}; S.spreads.forEach(sp => { n[sp.design] = (n[sp.design] || 0) + 1; });
    return tplsFor(ids.length).map(t => ({ t, c: cropCost(t, ids) + .35 * (n['tpl:' + t.id] || 0) })).sort((a, b) => a.c - b.c).map(x => x.t);
  }
  /* auto album: 4-9 photos a sheet, picked so that the designs vary and the photos are cut least; null = no designs to use */
  function group(ids) {
    const sizes = [4, 5, 6, 7, 8, 9].filter(n => tplsFor(n).length); if (!S.useTpl || !sizes.length || ids.length < 4) return null;
    const used = {}, out = []; let at = 0; S.spreads.forEach(sp => { used[sp.design] = (used[sp.design] || 0) + 1; });
    while (at < ids.length) {
      const left = ids.length - at; let best = null;
      for (const n of sizes) {
        if (n > left || (left - n && left - n < sizes[0])) continue;
        for (const t of tplsFor(n)) { const c = cropCost(t, ids.slice(at, at + n)) + .6 * (used['tpl:' + t.id] || 0) + .02 * Math.abs(n - 6) + (out.length && out[out.length - 1].n === n ? .04 : 0); if (!best || c < best.c) best = { c, n, t }; }
      }
      const n = best ? best.n : left > 9 ? 6 : left, d = best ? 'tpl:' + best.t.id : undefined;
      if (d) used[d] = (used[d] || 0) + 1;
      out.push({ ids: ids.slice(at, at + n), design: d, n }); at += n;
    }
    return out;
  }
  const auto = (ids, idx) => { const m = S.useTpl && ids.length ? ranked(ids) : []; return m.length ? 'tpl:' + m[0].id : pickDesign(ids.length, Math.max(0, idx)); };

  /* ---------- Designs tab ---------- */
  function panel() {
    const L = all(); names = [...new Map(L.map(t => [t.pack, t.packName]))];
    if (open && open !== '*' && !names.some(n => n[0] === open)) open = '*';
    const cur = open ? L.filter(t => open === '*' || t.pack === open) : [], ns = [...new Set(cur.map(tplSlots))].sort((a, b) => a - b);
    if (filter && !ns.includes(filter)) filter = 0;
    const sp = curSp();
    return `<h3>📖 My album sheets</h3><label class="usetpl"><input type="checkbox" id="useTpl2"${S.useTpl ? ' checked' : ''}> <b>Photos upload maadidaga ee sheets-inda auto album maadu</b></label>
      <div class="fbar">${names.length > 1 ? `<button class="fchip${open === '*' ? ' on' : ''}" data-spack="*">Ella (${L.length})</button>` : ''}${names.map(([id, nm]) => `<button class="fchip${id === open || (open === '*' && names.length === 1) ? ' on' : ''}" data-spack="${id}">📁 ${nm} (${L.filter(t => t.pack === id).length})</button>`).join('')}<button class="fchip" id="addPack" title="Design pack file (.js) add maadi">+ Pack file</button></div>` +
      (cur.length ? `<p class="hint">Click = ee sheet-ge aa design. Photos ✓ maadi click maadidre hosa sheet.</p>
        <div class="seg ffil"><button class="small${filter ? '' : ' on'}" data-sfil="0">Ella</button>${ns.map(n => `<button class="small${filter === n ? ' on' : ''}" data-sfil="${n}">${n} photo</button>`).join('')}</div>
        <div class="frames shs">${cur.filter(t => !filter || tplSlots(t) === filter).map(t => `<button class="frm${sp && sp.design === 'tpl:' + t.id ? ' on' : ''}" data-sheetd="${t.id}"><img loading="lazy" src="${t.preview}" alt=""><span>${t.name} · ${tplSlots(t)} photo</span></button>`).join('')}</div>` : '');
  }
  function bind(body) {
    body.querySelectorAll('[data-spack]').forEach(b => b.onclick = () => { open = open === b.dataset.spack ? '' : b.dataset.spack; localStorage.setItem('lokk-sheetpack', open); renderTab(); });
    body.querySelectorAll('[data-sfil]').forEach(b => b.onclick = () => { filter = +b.dataset.sfil; renderTab(); });
    body.querySelectorAll('[data-sheetd]').forEach(b => b.onclick = () => apply(b.dataset.sheetd));
    body.querySelector('#useTpl2').onchange = e => setAuto(e.target.checked);
    body.querySelector('#addPack').onclick = () => $('#filePack').click();
  }
  function setAuto(on) { S.useTpl = on; localStorage.setItem('lokk-usetpl', on ? '1' : '0'); }
  function apply(id) {
    const t = S.templates.find(x => x.id === id), n = tplSlots(t); let sp = curSp(); const picked = [...S.pick].slice(0, n);
    snap(true);
    if (picked.length || !sp) {
      const at = sp ? S.spreads.indexOf(sp) + 1 : 0;
      sp = { sid: uid(), ids: picked, design: 'tpl:' + id, v: 0, accent: picked.length ? autoAccent(picked) : S.theme, bg: '#ffffff', items: [] };
      S.spreads.splice(at, 0, sp); S.pick.clear();
    } else if (freeIds(sp).length > n) return toast(`Ee sheet-alli ${freeIds(sp).length} photo ide, "${t.name}" ${n} photo-ge maatra. ${freeIds(sp).length} photo design aarisi`, 5000);
    sp.design = 'tpl:' + id; build(sp); S.cur = sp.sid; S.sel = null; S.multi = []; renderAll();
    const el = main.querySelector(`.sheet[data-sid="${sp.sid}"]`); if (el) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    const e = n - freeIds(sp).length; toast(`"${t.name}" ready` + (e > 0 ? ` · ${e} photo jaaga khaali` : ''), 4500, true);
  }
  return { load, importFile, fits, ranked, group, auto, panel, bind, setAuto };
})();
