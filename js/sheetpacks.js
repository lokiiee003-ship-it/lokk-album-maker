/* Album sheet designs (the user's own album PSDs, emptied). Packs live in frames/sheets-*.js, or are loaded once from a
   pack file and then kept in this browser. Each sheet becomes a template (S.templates entry with `pack`). */
window.SHEET_PACKS = window.SHEET_PACKS || [];
const Sheets = (() => {
  let open = localStorage.getItem('lokk-dlist') ?? '*', filter = 0, names = [];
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
  const plain = t => t.isNew || t.items.every(i => i.kind === 'block' || (i.kind === 'photo' && !i.mask));
  const fits = t => { const r = (S.size.W / S.size.H) / (t.aspect || 1); return !t.pack || Math.max(r, 1 / r) <= 1.3 || (plain(t) && Math.max(r, 1 / r) <= 2.3); };
  /* designs the tool may pick by itself: no round photos and no big empty space (the others stay in the Designs tab) */
  const goodM = new WeakMap(), ROUND = /^(circle|arch|capsule|heart|oval)$/;
  function good(t) {
    if (!t.pack) return true; if (goodM.has(t)) return goodM.get(t);
    if (t.isNew && t.items.some(i => /^p:/.test(i.shape || '') && i.kind === 'photo')) { goodM.set(t, false); return false; }   // brush edges and circles: only when you pick them
    const p = t.items.filter(i => i.kind === 'photo' && (i.opacity ?? 1) >= .6); let c = 0;
    if (!p.some(i => ROUND.test(i.shape || ''))) for (let a = 0; a < 48; a++) for (let b = 0; b < 16; b++) { const x = (a + .5) / 48, y = (b + .5) / 16; if (p.some(i => x > i.nx && x < i.nx + i.nw && y > i.ny && y < i.ny + i.nh)) c++; }
    const ok = c / 768 >= .6; goodM.set(t, ok); return ok;
  }
  /* the design edited to hold exactly n photos: neighbouring places are joined, or the biggest ones are split.
     Returns { items, drop } (drop = places that had to be left out), or null when it cannot be done. */
  const memo = new Map();
  function adapt(t, n, hero) {
    const key = t.id + '|' + n + '|' + (hero ? 1 : 0); if (memo.has(key)) return memo.get(key);
    const A = t.aspect || 1, free = i => i.kind === 'photo' && !i.mask && (i.shape || 'rect') === 'rect', area = i => i.nw * i.nh, near = (p, q) => Math.abs(p - q) < .02;
    const paper = s => ({ kind: 'block', color: '#ffffff', nx: s.nx, ny: s.ny, nw: s.nw, nh: s.nh, shape: s.shape || 'rect' });   // the artwork may have a dark box under a photo place
    let L = t.items.map(i => ({ ...i })), drop = 0; const ph = () => L.filter(i => i.kind === 'photo');
    while (ph().length > n) {
      const P = ph(), c = P.filter(free); let best = null;
      for (const a of c) for (const b of c) {
        if (a === b) continue;
        const gx = (b.nx - a.nx - a.nw) * A, gy = b.ny - a.ny - a.nh;
        const side = near(a.ny, b.ny) && near(a.nh, b.nh) && gx > -.012 && gx < .05, over = near(a.nx * A, b.nx * A) && near(a.nw * A, b.nw * A) && gy > -.012 && gy < .05;
        if (!side && !over) continue;
        const u = { nx: Math.min(a.nx, b.nx), ny: Math.min(a.ny, b.ny) }; u.nw = Math.max(a.nx + a.nw, b.nx + b.nw) - u.nx; u.nh = Math.max(a.ny + a.nh, b.ny + b.nh) - u.ny;
        const ar = u.nw * A / u.nh, s = area(u) * (hero ? -1 : 1) + (Math.max(ar / 2.1, .6 / ar, 1) - 1) * 2;
        if (!best || s < best.s) best = { s, a, b, u };
      }
      if (best) {   // the joined place keeps the upper one's position in the stack
        const i = L.indexOf(best.a), j = L.indexOf(best.b), hi = Math.max(i, j); L[hi] = { ...L[hi], ...best.u }; L.splice(Math.min(i, j), 1);
      } else { const s = P.sort((a, b) => area(a) - area(b))[0]; L.splice(L.indexOf(s), 1, ...(s.mask ? [] : [paper(s)])); drop++; }
    }
    while (L && ph().length < n) {
      const c = ph().filter(free).sort((a, b) => area(b) - area(a)), s = hero && c.length > 1 ? c[1] : c[0]; if (!s) { L = null; break; }
      const wide = s.nw * A > s.nh, g = wide ? .012 / A : .012, a = { ...s }, b = { ...s };
      if (wide) { a.nw = b.nw = (s.nw - g) / 2; b.nx = s.nx + a.nw + g; } else { a.nh = b.nh = (s.nh - g) / 2; b.ny = s.ny + a.nh + g; }
      if (Math.min(a.nw * A, a.nh) < .12) { L = null; break; }
      L.splice(L.indexOf(s), 1, paper(s), a, b);
    }
    const out = L ? { items: L, drop } : null;
    memo.set(key, out); return out;
  }
  /* how much of a place is covered by photos and blocks on top of it (0-1, overlaps counted once) */
  function hidden(items, k) {
    const i = items[k], on = items.slice(k + 1).filter(o => o.kind !== 'art' && (o.opacity ?? 1) >= .2); let c = 0;
    for (let a = 0; a < 12; a++) for (let b = 0; b < 12; b++) { const x = i.nx + i.nw * (a + .5) / 12, y = i.ny + i.nh * (b + .5) / 12; if (on.some(o => x > o.nx && x < o.nx + o.nw && y > o.ny && y < o.ny + o.nh)) c++; }
    return c / 144;
  }
  const poor = new WeakMap();   // places where a photo would hardly be seen: mostly covered or very faded
  const poorCount = items => { if (!poor.has(items)) poor.set(items, items.filter((i, k) => i.kind === 'photo' && ((i.opacity ?? 1) < .6 || hidden(items, k) > .35)).length); return poor.get(items); };
  /* the place for a highlighted photo: the biggest one that is clear (not faded) and not covered by something on top */
  function heroPlace(items) {
    let best = null;
    items.forEach((i, k) => {
      if (i.kind !== 'photo' || (i.opacity ?? 1) < .9) return;
      const a = i.nw * i.nh; if ((!best || a > best.a) && hidden(items, k) < .12) best = { i, a };
    });
    return best;
  }
  /* has one place that is clearly bigger than the others */
  const clear = new WeakMap(), bigPlace = t => { if (!clear.has(t)) { const p = heroPlace(t.items), o = t.items.filter(i => i.kind === 'photo' && p && i !== p.i).map(i => i.nw * i.nh); clear.set(t, !!p && p.a > 1.35 * Math.max(0, ...o)); } return clear.get(t); };
  const fixOf = sp => sp.fix && sp.fix.id === sp.design ? sp.fix : null;
  /* put a design on a sheet; edit = places joined / split to the photo count, otherwise spare places stay empty */
  function set(sp, t, edit) { sp.design = 'tpl:' + t.id; sp.v = 0; sp.fix = { id: sp.design, adapt: !!edit }; }
  /* every design that can hold these photos, best first. hero = photo that must get one clearly bigger place */
  function cands(ids, o = {}) {
    const n = ids.length, used = {}, out = []; if (!n) return out;
    S.spreads.forEach(sp => { used[sp.design] = (used[sp.design] || 0) + 1; });
    for (const t of S.templates) {
      const k = tplSlots(t); if (!k || !fits(t) || !good(t)) continue;
      const ad = k === n ? { items: t.items, drop: 0 } : adapt(t, n, o.hero != null); if (!ad) continue;
      let c = cropCost(ad, ids, o.hero) + (k === n ? 0 : .2 + .08 * Math.abs(k - n) + ad.drop * .8) + .35 * (used['tpl:' + t.id] || 0);
      if (o.hero != null && n > 1) {
        const p = heroPlace(ad.items); if (!p) continue;
        const a = p.a, r = a / Math.max(...ad.items.filter(i => i.kind === 'photo' && i !== p.i).map(i => i.nw * i.nh)), mid = p.i.nx + p.i.nw / 2;
        if (a < .16 || r < 1.4 || (o.side && (o.side === 'L' ? mid > .45 : mid < .55))) continue;
        c -= Math.min(a, .5);
      }
      out.push({ t, adapt: k !== n, drop: ad.drop, c });
    }
    return out.sort((a, b) => a.c - b.c);
  }
  /* all designs for showing chosen photos: same count first, then with spare places, then split ones */
  function every(ids, L = S.templates) {
    const n = ids.length, rank = t => { const d = tplSlots(t) - n; return d >= 0 ? d : 50 - d; };
    return L.filter(t => fits(t) && tplSlots(t) && (tplSlots(t) >= n || adapt(t, n))).map((t, i) => ({ t, i, r: rank(t) })).sort((a, b) => a.r - b.r || a.i - b.i).map(x => x.t);
  }
  function cropCost(t, ids, hero) {   // how much the photos would be cut in this design
    const q = S.size.W / S.size.H, sl = t.items.filter(i => i.kind === 'photo').sort((a, b) => b.nw * b.nh - a.nw * a.nh), left = ids.map(id => S.photos[id].ar);
    let sum = 0; const tot = sl.length;
    if (hero != null && ids.includes(hero) && tot) { const hp = heroPlace(t.items), s = hp ? sl.splice(sl.indexOf(hp.i), 1)[0] : sl.shift(); sum += 1.5 * Math.abs(Math.log(s.nw / s.nh * q / S.photos[hero].ar)); left.splice(ids.indexOf(hero), 1); }
    for (const s of sl) { if (!left.length) break; let k = 0, bd = Infinity; left.forEach((ar, j) => { const d = Math.abs(Math.log(s.nw / s.nh * q / ar)); if (d < bd) { bd = d; k = j; } }); sum += bd; left.splice(k, 1); }
    return sum / Math.max(1, tot) + .3 * poorCount(t.items);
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
        const part = ids.slice(at, at + n), h = People.hero(part);
        for (const t of tplsFor(n)) { const c = cropCost(t, part, h) + (h != null && !bigPlace(t) ? .5 : 0) + .6 * (used['tpl:' + t.id] || 0) + .02 * Math.abs(n - 6) + (out.length && out[out.length - 1].n === n ? .04 : 0); if (!best || c < best.c) best = { c, n, t }; }
      }
      const n = best ? best.n : left > 9 ? 6 : left, d = best ? 'tpl:' + best.t.id : undefined;
      if (d) used[d] = (used[d] || 0) + 1;
      out.push({ ids: ids.slice(at, at + n), design: d, n }); at += n;
    }
    return out;
  }
  /* design for a sheet made by the tool: from the album sheets (edited to the photo count when needed) */
  function auto(sp, ids, idx, mix) {
    if (S.smart && !mix && ids.length) { sp.design = 'pro'; sp.v = 0; return; }   // every photo whole, page filled (js/smart.js)
    const h = heroFor(sp, ids), m = S.useTpl ? (h != null && ids.length > 1 && cands(ids, { hero: h }).find(c => !c.drop)) || cands(ids).find(c => !c.drop) : null;
    if (m) set(sp, m.t, m.adapt); else { sp.design = pickDesign(ids.length, Math.max(0, idx)); sp.v = 0; }
  }

  /* ---------- previews with your own photos ---------- */
  const cache = new Map();
  function preview(t, ids, hero) {
    const key = [t.id, ids.join(), hero, S.size.W, S.size.H, Project.id, People.ver, S.peopleOn].join('|'); if (cache.has(key)) return cache.get(key);
    const sp = { sid: 'pv_' + t.id, ids: [...ids], design: '', v: 0, accent: '#888888', bg: '#ffffff', items: [], hero }; set(sp, t, tplSlots(t) < ids.length); build(sp, 0);
    const s = Render.svgSpread(sp, S.size.W, S.size.H); if (cache.size > 300) cache.clear(); cache.set(key, s); return s;
  }
  /* what the Designs tab shows: ✓ photos, else the photos of the current sheet */
  function shown() {
    const pick = [...S.pick].filter(id => S.photos[id] && !S.photos[id].removed); if (pick.length) return { ids: pick, pick: true };
    const sp = curSp(); return { ids: sp ? freeIds(sp) : [], hero: sp && sp.hero };
  }
  const note = (t, n) => { const k = tplSlots(t); return !n ? `${k} photo` : k > n ? `${k} jaaga · ${k - n} khaali` : k < n ? `${n} photo (edit)` : `${n} photo ✓`; };
  function lazy(root, sel, html, within = root) {   // draw a preview only when it comes into view
    const w = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { w.unobserve(e.target); e.target.innerHTML = html(e.target); } }), { root, rootMargin: '300px' });
    within.querySelectorAll(sel).forEach(x => w.observe(x));
  }

  /* ---------- Designs tab ---------- */
  function panel() {
    const AL = all(); names = [...new Map(AL.filter(t => !t.isNew).map(t => [t.pack, t.packName]))]; const own = AL.filter(t => t.isNew); if (open === 'sh-new') open = 'premium';   // the sheets made here are premium sheets
    if (!open) open = '*'; if (open !== '*' && open !== 'basic' && open !== 'premium' && !names.some(n => n[0] === open)) open = '*';
    const V = shown(), base = open === 'basic' ? [] : open === 'premium' ? own : AL.filter(t => open === '*' || t.pack === open), cur = V.ids.length ? every(V.ids, base) : base.filter(fits), ns = [...new Set([...cur.map(tplSlots), ...(open === 'premium' ? V.ids.length ? [V.ids.length] : Basic.prem().map(k => DESIGNS[k].basic).filter(Boolean) : [])])].sort((a, b) => a - b);
    if (filter && !ns.includes(filter)) filter = 0;
    const sp = curSp();
    const head = V.pick ? `<div class="picked"><b>✓ ${V.ids.length} photos</b> — keLage ella sheets-allu ive photos ide. Bekaada sheet click maadi.<div class="istrip">${V.ids.map(id => `<img src="${S.photos[id].thumb}" alt="">`).join('')}</div></div>` : '';
    return head + `<h3>Basic designs</h3><label class="usetpl"><input type="checkbox" id="useTpl2"${S.useTpl && !S.smart ? ' checked' : ''}> <b>Photos upload maadidaga ee sheets-inda auto album maadu</b></label>
      <div class="fbar"><button class="fchip${open === '*' ? ' on' : ''}" data-spack="*">Ella (${AL.length + Basic.keys().filter(k => V.ids.length || DESIGNS[k].basic).length})</button><button class="fchip${open === 'premium' ? ' on' : ''}" data-spack="premium">★ Premium (${Basic.prem().length + own.length})</button><button class="fchip${open === 'basic' ? ' on' : ''}" data-spack="basic">Simple (${Basic.keys().filter(k => !DESIGNS[k].premium && (V.ids.length || DESIGNS[k].basic)).length})</button>${names.map(([id, nm]) => `<button class="fchip${id === open ? ' on' : ''}" data-spack="${id}">${nm} (${AL.filter(t => t.pack === id).length})</button>`).join('')}<button class="fchip" id="addPack" title="Design pack file (.js) add maadi">+ Pack file</button></div>` +
      `<p class="hint">${V.pick ? L('Click = ee photos jothe hosa sheet.', 'Click to make a new sheet with these photos.') : L('Click = ee sheet-ge aa design. Photos ✓ maadidre avu ella designs-allu kaaNutte.', 'Click to use a design on this sheet. Ticked photos are shown in every design.')}${base.length > cur.length ? ` <span class="muted">(${L(`${base.length - cur.length} sheets ee size / photo sankhye-ge sari aagalla`, `${base.length - cur.length} sheets do not suit this size or photo count`)})</span>` : ''}</p>
        ${ns.length ? `<div class="seg ffil"><button class="small${filter ? '' : ' on'}" data-sfil="0">Ella</button>${ns.map(n => `<button class="small${filter === n ? ' on' : ''}" data-sfil="${n}">${n} photo</button>`).join('')}</div>` : ''}
        <div class="frames shs">${(open === '*' || open === 'basic' || open === 'premium') && (!filter || open === 'premium') ? Basic.cards(V, open === '*' ? null : open, filter) : ''}${cur.filter(t => !filter || tplSlots(t) === filter).map(t => `<button class="frm${t.isNew ? ' wide' : ''}${sp && sp.design === 'tpl:' + t.id ? ' on' : ''}" data-sheetd="${t.id}">${V.ids.length || !t.preview ? `<span class="ipv" data-pv="${t.id}" style="aspect-ratio:${S.size.W}/${S.size.H}"></span>` : `<img loading="lazy" src="${t.preview}" alt="">`}<span>${t.name} · ${note(t, V.ids.length)}</span></button>`).join('')}</div>
        <div class="btnrow"><button data-basic="blank">${L('Khaali sheet', 'Blank sheet')}</button></div>`;
  }
  function bind(body) {
    body.querySelectorAll('[data-spack]').forEach(b => b.onclick = () => { open = b.dataset.spack; filter = 0; localStorage.setItem('lokk-dlist', open); renderTab(); });
    body.querySelectorAll('[data-sfil]').forEach(b => b.onclick = () => { filter = +b.dataset.sfil; renderTab(); });
    body.querySelectorAll('[data-sheetd]').forEach(b => b.onclick = () => apply(b.dataset.sheetd));
    const box = body.querySelector('.shs'), V = shown();
    if (box) Basic.bind(body, box, V);
    if (box) lazy(box, '[data-pv]', el => preview(S.templates.find(t => t.id === el.dataset.pv), V.ids, V.hero));
    body.querySelector('#useTpl2').onchange = e => setAuto(e.target.checked);
    body.querySelector('#addPack').onclick = () => $('#filePack').click();
  }
  function setAuto(on) { if (on) Smart.setOn(false); S.useTpl = on; localStorage.setItem('lokk-usetpl', on ? '1' : '0'); }
  function apply(id) {
    const t = S.templates.find(x => x.id === id), n = tplSlots(t); let sp = curSp(); const V = shown(), picked = V.pick ? V.ids : [];
    snap(true);
    if (picked.length || !sp) {
      const at = sp ? S.spreads.indexOf(sp) + 1 : 0;
      sp = { sid: uid(), ids: picked, design: 'tpl:' + id, v: 0, accent: picked.length ? autoAccent(picked) : S.theme, bg: '#ffffff', items: [] };
      S.spreads.splice(at, 0, sp); S.pick.clear(); S.tab = 'elements';   // next step
    }
    Frames.unbox(sp); set(sp, t, n < freeIds(sp).length); build(sp); Assist.hide(); S.cur = sp.sid; S.sel = null; S.multi = []; renderAll();
    const el = main.querySelector(`.sheet[data-sid="${sp.sid}"]`); if (el) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    const e = n - freeIds(sp).length;
    toast(`"${t.name}" ready` + (e > 0 ? ` · ${e} jaaga khaali: innu photo beku andre Photos tab-alli click maadi` : '') + (picked.length ? ' · Eega elements haaki' : ''), 6000, true);
  }
  return { load, importFile, fits, good, ranked, group, auto, adapt, heroPlace, fixOf, set, cands, every, note, lazy, shown, panel, bind, setAuto };
})();
