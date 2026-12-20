/* Frame layouts (folders in the Designs tab). Packs live in frames/*.js, made from the user's own PSDs.
   A frame on a sheet = several items with the same `grp`; they move and resize together. */
const Frames = (() => {
  // every "LOKI Templates NN" file goes into one folder
  const packs = (window.FRAME_PACKS || []).reduce((l, p) => {
    const nm = p.name.replace(/\s*\d+$/, ''), o = l.find(x => x.name === nm);
    if (o) { o.frames.push(...p.frames); Object.assign(o.assets, p.assets); } else l.push({ ...p, name: nm });
    return l;
  }, []);
  let open = localStorage.getItem('lokk-framepack') ?? (packs[0] ? packs[0].id : ''), filter = 0;
  const slots = f => f.items.filter(i => i.kind === 'photo').length;

  function load() {
    for (const p of packs) for (const [id, a] of Object.entries(p.assets)) {
      const bin = atob(a.d.slice(a.d.indexOf(',') + 1)), u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      S.assets.set(id, { id, name: p.name, group: 'frame', w: a.w, h: a.h, url: URL.createObjectURL(new Blob([u8], { type: 'image/png' })) });
      a.d = '';
    }
  }

  function panel() {
    const pk = packs.find(p => p.id === open), ns = pk ? [...new Set(pk.frames.map(slots))].sort((a, b) => a - b) : [];
    if (pk && filter !== 0 && !ns.includes(filter - 1)) filter = 0;
    return `<h3>📁 My layouts</h3><div class="fbar">${packs.map(p => `<button class="fchip${p.id === open ? ' on' : ''}" data-fpack="${p.id}">📁 ${p.name} (${p.frames.length})</button>`).join('')}</div>` +
      (pk ? `<p class="hint">Layout click maadi = sheet mele barutte. ✓ maadida photos athava sheet-alli select maadida photo adralli kutkollutte.</p>
        <div class="seg ffil"><button class="small${filter ? '' : ' on'}" data-ffil="0">Ella</button>${ns.map(n => `<button class="small${filter === n + 1 ? ' on' : ''}" data-ffil="${n + 1}">${n ? n + ' photo' : 'Text / art'}</button>`).join('')}</div>
        <div class="frames">${pk.frames.filter(f => !filter || slots(f) === filter - 1).map(f => `<button class="frm" data-frame="${f.id}" title="${f.name}"><img src="${f.pv}" alt=""><span>${f.name}</span></button>`).join('')}</div>` : '');
  }
  function bind(body) {
    body.querySelectorAll('[data-fpack]').forEach(b => b.onclick = () => { open = open === b.dataset.fpack ? '' : b.dataset.fpack; localStorage.setItem('lokk-framepack', open); renderTab(); });
    body.querySelectorAll('[data-ffil]').forEach(b => b.onclick = () => { filter = +b.dataset.ffil; renderTab(); });
    body.querySelectorAll('[data-frame]').forEach(b => b.onclick = () => add(b.dataset.frame));
  }

  function add(fid) {
    const f = packs.flatMap(p => p.frames).find(x => x.id === fid), { W, H } = S.size;
    let sp = curSp(); snap(true);
    if (!sp) { sp = { sid: uid(), ids: [], design: 'blank', v: 0, accent: S.theme, bg: '#ffffff', items: [] }; S.spreads.push(sp); }
    const n = slots(f), old = selItem(), repl = n && old && old.kind === 'photo' && !old.grp ? old : null;
    const picked = S.pick.size ? [...S.pick] : multiItems().filter(i => i.kind === 'photo' && i.photo != null).map(i => i.photo);
    // size: as in the PSD (300 dpi), but never bigger than one page
    let w = Math.min(f.inW, W * .46, H * .9 * f.aspect), cx = W * .75, cy = H / 2;
    if (repl) { w = Math.min(Math.max(repl.w, repl.h * f.aspect), W * .9, H * .96 * f.aspect); cx = repl.x + repl.w / 2; cy = repl.y + repl.h / 2; }
    const h = w / f.aspect, x0 = cx - w / 2, y0 = cy - h / 2, grp = 'g' + uid();
    const items = f.items.map(i => {
      const r = { x: x0 + i.nx * w, y: y0 + i.ny * h, w: i.nw * w, h: i.nh * h };
      if (i.kind === 'photo') return photoItem(r, null, { shape: i.shape, ...(i.mask ? { mask: i.mask } : {}), grp, user: true });
      if (i.kind === 'text') {
        const t = { ...makeText('modern', 0, 0, H, i.text), font: i.font, color: i.color, weight: 400, spacing: 0, upper: false, size: r.h * 1.3 };
        fitText(t); t.x = r.x + r.w / 2 - t.w / 2; t.y = r.y + r.h / 2 - t.h / 2;
        return { ...t, grp, user: true };
      }
      return { id: uid(), kind: 'art', asset: i.asset, ...r, rot: 0, opacity: 1, tint: null, flip: false, grp, user: true };
    });
    // ✓ photos first, else the photo that was selected on the sheet; best shape match, biggest slot first
    const left = (picked.length ? picked : repl && repl.photo != null ? [repl.photo] : []).slice();
    for (const s of items.filter(i => i.kind === 'photo').sort((a, b) => b.w * b.h - a.w * a.h)) {
      if (!left.length) break;
      let k = 0, bd = Infinity;
      left.forEach((id, j) => { const d = Math.abs(Math.log(s.w / s.h / S.photos[id].ar)); if (d < bd - 1e-9) { bd = d; k = j; } });
      s.photo = left.splice(k, 1)[0];
    }
    if (repl && !picked.length) sp.items.splice(sp.items.indexOf(repl), 1, ...items); else sp.items.push(...items);
    S.pick.clear(); S.multi = []; S.crop = false; S.cur = sp.sid;
    S.sel = (items.find(i => i.kind === 'photo' && i.photo == null) || items.find(i => i.kind === 'photo') || items[0]).id;
    syncIds(sp); renderAll();
    const empty = items.filter(i => i.kind === 'photo' && i.photo == null).length;
    toast(`"${f.name}" sheet mele bantu` + (empty ? ` · ${empty} photo jaaga khaali: Photos tab-alli photo click maadi` : ''), 5000, true);
  }

  /* ---------- group helpers ---------- */
  const of = (sp, it) => it && it.grp ? sp.items.filter(i => i.grp === it.grp) : [];
  function box(ms) {
    const x = Math.min(...ms.map(i => i.x)), y = Math.min(...ms.map(i => i.y));
    return { x, y, w: Math.max(...ms.map(i => i.x + i.w)) - x, h: Math.max(...ms.map(i => i.y + i.h)) - y };
  }
  function scale(origs, ax, ay, k) {
    for (const { i, o } of origs) {
      i.x = ax + (o.x - ax) * k; i.y = ay + (o.y - ay) * k; i.w = o.w * k; i.h = o.h * k;
      if (o.size) i.size = o.size * k; if (o.border) i.border = o.border * k;
    }
  }
  function turn(origs, cx, cy, deg) {
    const c = Math.cos(deg * Math.PI / 180), n = Math.sin(deg * Math.PI / 180);
    for (const { i, o } of origs) {
      const dx = o.x + o.w / 2 - cx, dy = o.y + o.h / 2 - cy;
      i.x = cx + dx * c - dy * n - o.w / 2; i.y = cy + dx * n + dy * c - o.h / 2; i.rot = Math.round(((o.rot || 0) + deg) * 10) / 10;
    }
  }
  function resize(sp, it, k) { const ms = of(sp, it), b = box(ms); scale(ms.map(i => ({ i, o: { ...i } })), b.x + b.w / 2, b.y + b.h / 2, k); }
  function props(sp, it) {
    const ms = of(sp, it); if (!ms.length) return '';
    return `<h3>📁 Layout (${ms.length} parts)</h3><p class="hint">Drag maadidre ella ottige move. Corner eLedre ella ottige size change.</p>
      <div class="btnrow"><button data-g="small">− Chikkadu</button><button data-g="big">+ Doddadu</button><button data-g="dup">Duplicate</button></div>
      <div class="btnrow"><button data-g="front">Front</button><button data-g="back">Back</button><button data-g="free">Bere bere maadi</button><button data-g="del" class="danger">✕ Remove layout</button></div>`;
  }
  function action(d) {
    const sp = curSp(), it = selItem(), ms = of(sp, it); if (!ms.length) return;
    snap(true);
    if (d === 'small' || d === 'big') resize(sp, it, d === 'big' ? 1.08 : 1 / 1.08);
    if (d === 'free') ms.forEach(i => { delete i.grp; });
    if (d === 'front' || d === 'back') { const rest = sp.items.filter(i => !ms.includes(i)); sp.items = d === 'front' ? [...rest, ...ms] : [...ms, ...rest]; }
    if (d === 'dup') { const g = 'g' + uid(), o = S.size.H * .04, cp = ms.map(i => ({ ...JSON.parse(JSON.stringify(i)), id: uid(), grp: g, x: i.x + o, y: i.y + o })); sp.items.push(...cp); S.sel = cp[ms.indexOf(it)].id; }
    if (d === 'del') { sp.items = sp.items.filter(i => !ms.includes(i)); S.sel = null; syncIds(sp); renderTab(); status(); toast('Layout remove aaythu', 6000, true); }
    drawSheet(sp); renderProps();
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (b) action(b.dataset.g); });
  return { packs, load, panel, bind, add, of, box, scale, turn, props, action };
})();
