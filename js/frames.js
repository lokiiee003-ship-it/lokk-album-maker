/* Frame layouts (folders in the Designs tab). Packs live in frames/*.js, made from the user's own PSDs.
   A frame on a sheet = several items with the same `grp`; they move and resize together. */
const Frames = (() => {
  // every "LOKK Layouts NN" file goes into one folder
  const packs = (window.FRAME_PACKS || []).reduce((l, p) => {
    const nm = p.name.replace(/\s*\d+$/, ''), o = l.find(x => x.name === nm);
    if (o) { o.frames.push(...p.frames); Object.assign(o.assets, p.assets); } else l.push({ ...p, name: nm });
    return l;
  }, []);
  let filter = 0, open = localStorage.getItem('lokk-layouts') !== '0';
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
    const pk = packs[0], ns = pk ? [...new Set(pk.frames.map(slots))].sort((a, b) => a - b) : [];
    if (pk && filter !== 0 && !ns.includes(filter - 1)) filter = 0;
    return boxes() + (pk ? `<details class="card lays"${open ? ' open' : ''}><summary><b>Layouts</b> <span class="tag">${pk.frames.length}</span></summary><p class="hint">Layout click maadi = sheet mele barutte. ✓ maadida photos athava sheet-alli select maadida photo adralli kutkollutte.</p>
        <div class="seg ffil"><button class="small${filter ? '' : ' on'}" data-ffil="0">Ella</button>${ns.map(n => `<button class="small${filter === n + 1 ? ' on' : ''}" data-ffil="${n + 1}">${n ? n + ' photo' : 'Text / art'}</button>`).join('')}</div>
        <div class="frames">${pk.frames.filter(f => !filter || slots(f) === filter - 1).map(f => `<button class="frm" data-frame="${f.id}" title="${f.name}"><img src="${f.pv}" alt=""><span>${f.name}</span></button>`).join('')}</div></details>` : '');
  }
  function bind(body) {
    const x = body.querySelector('.bxs'); if (x) x.ontoggle = () => { S.boxOpen = x.open; };
    body.querySelectorAll('[data-box]').forEach(b => b.onclick = () => addBox(+b.dataset.box));
    const d = body.querySelector('.lays'); if (!d) return; d.ontoggle = () => { open = d.open; localStorage.setItem('lokk-layouts', open ? '1' : '0'); };
    body.querySelectorAll('[data-ffil]').forEach(b => b.onclick = () => { filter = +b.dataset.ffil; renderProps(); });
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
  function turn(origs, cx, cy, deg) {
    const c = Math.cos(deg * Math.PI / 180), n = Math.sin(deg * Math.PI / 180);
    for (const { i, o } of origs) {
      const dx = o.x + o.w / 2 - cx, dy = o.y + o.h / 2 - cy;
      i.x = cx + dx * c - dy * n - o.w / 2; i.y = cy + dx * n + dy * c - o.h / 2; i.rot = Math.round(((o.rot || 0) + deg) * 10) / 10;
    }
  }
  /* a layout seen straight, even when it is turned: its parts, its box, and the way back */
  function local(ms) {
    const r = ms[0].rot || 0, keep = ms.map(i => ({ ...i })), b = box(ms), cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    if (r) turn(ms.map((i, k) => ({ i, o: keep[k] })), cx, cy, -r);
    const parts = ms.map(i => ({ i, o: { ...i } })), bx = box(ms); ms.forEach((i, k) => Object.assign(i, keep[k]));
    return { r, cx, cy, parts, box: bx };
  }
  /* width and height on their own; (ax, ay) stays where it is. crop = the photo inside does not move, only the frame does */
  function stretch(l, kx, ky, ax, ay, crop) {
    for (const { i, o } of l.parts) {
      i.x = ax + (o.x - ax) * kx; i.y = ay + (o.y - ay) * ky; i.w = o.w * kx; i.h = o.h * ky; i.rot = o.rot;
      const k = Math.min(kx, ky); if (o.border) i.border = o.border * k;
      if (o.kind === 'text') { const cx = i.x + i.w / 2, cy = i.y + i.h / 2; i.size = o.size * k; fitText(i); i.x = cx - i.w / 2; i.y = cy - i.h / 2; }
      if (crop && o.kind === 'photo' && o.photo != null) Render.cropTo(i, o, i.x - o.x, i.y - o.y);
    }
    if (l.r) turn(l.parts.map(({ i }) => ({ i, o: { ...i } })), l.cx, l.cy, l.r);
  }
  const mid = b => [b.x + b.w / 2, b.y + b.h / 2];
  /* the whole layout as one box, for the handles on the sheet */
  function frame(ms) {
    const l = local(ms), a = l.r * Math.PI / 180, [mx, my] = mid(l.box), dx = mx - l.cx, dy = my - l.cy, x = l.cx + dx * Math.cos(a) - dy * Math.sin(a), y = l.cy + dx * Math.sin(a) + dy * Math.cos(a);
    return { x: x - l.box.w / 2, y: y - l.box.h / 2, w: l.box.w, h: l.box.h, rot: l.r, kind: 'group' };
  }
  function resize(sp, it, kx, ky = kx) { const l = local(of(sp, it)); stretch(l, kx, ky, ...mid(l.box)); }
  function fill(sp, it, b) {   // exactly this box (a page, the whole sheet)
    const ms = of(sp, it), f = frame(ms); if (f.rot) turn(ms.map(i => ({ i, o: { ...i } })), f.x + f.w / 2, f.y + f.h / 2, -f.rot);
    const l = local(ms); stretch(l, b.w / l.box.w, b.h / l.box.h, l.box.x, l.box.y); ms.forEach(i => { i.x += b.x - l.box.x; i.y += b.y - l.box.y; });
  }
  /* give the place the shape of its photo, so nothing is cut */
  function fit(sp, it) {
    const ms = of(sp, it), p = it.kind === 'photo' && it.photo != null ? it : ms.filter(i => i.kind === 'photo' && i.photo != null).sort((a, b) => b.w * b.h - a.w * a.h)[0]; if (!p) return false;
    const { W, H } = S.size, k = Math.sqrt(S.photos[p.photo].ar / (p.w / p.h)), l = local(ms), s = Math.min(1, W * .98 / (l.box.w * k), H * .98 / (l.box.h / k));
    stretch(l, k * s, s / k, ...mid(l.box)); Object.assign(p, { zoom: 1, px: .5, py: .5 }); return true;
  }
  const gnum = (k, v, max) => `<span class="rng"><input type="range" data-gk="${k}" min="0.3" max="${max}" step="0.05" value="${v}"><input type="number" class="val" data-gk="${k}" min="0.1" step="0.05" value="${r3(v)}"></span>`;
  const pages = at => `<div class="seg"><button class="small" ${at}="pl">${L('Left page full', 'Fill left page')}</button><button class="small" ${at}="pr">${L('Right page full', 'Fill right page')}</button><button class="small" ${at}="pf">${L('Full sheet', 'Fill sheet')}</button></div>`;
  const PB = { pl: [0, .5], pr: [.5, .5], pf: [0, 1] };
  const pageBox = k => ({ x: S.size.W * PB[k][0], y: 0, w: S.size.W * PB[k][1], h: S.size.H });
  function props(sp, it) {
    const ms = of(sp, it); if (!ms.length) return ''; const b = local(ms).box, { W, H } = S.size;
    return `<h3>Layout</h3>
      ${row('Width (in)', gnum('w', b.w, W))}${row('Height (in)', gnum('h', b.h, H))}
      <label class="row"><span>${L('Width + height ottige', 'Keep the shape')}</span><input type="checkbox" data-glock${S.glock ? ' checked' : ''}></label>
      <div class="btnrow"><button data-g="fit">${L('Photo cut illade fit maadi', 'Fit to photo (no cut)')}</button><button data-do="crop" class="${S.crop ? 'on' : ''}">${S.crop ? '✓ Crop' : 'Crop'}</button></div>
      ${pages('data-g')}
      <p class="hint">${L('Sheet mele: side-alli iro box eLedre width / height matra, corner eLedre ottige. Crop-alli eLedre photo alle irutte, frame matra badalagutte.', 'On the sheet: side handles change only the width or height, corners change both. In Crop, the photo stays and only the frame moves.')}</p>
      <div class="btnrow"><button data-g="small">− Chikkadu</button><button data-g="big">+ Doddadu</button><button data-g="dup">Duplicate</button></div>
      <div class="btnrow"><button data-g="front">Front</button><button data-g="back">Back</button><button data-g="free">Bere bere maadi</button><button data-g="del" class="danger">✕ Remove layout</button></div>`;
  }
  document.addEventListener('input', e => {
    const t = e.target; if (t.hasAttribute('data-glock')) { S.glock = t.checked; return; }
    const g = t.dataset && t.dataset.gk, sp = curSp(), it = selItem(); if (!g || !it || !it.grp || !(+t.value >= .1)) return;
    snap(); const b = local(of(sp, it)).box, k = +t.value / b[g]; resize(sp, it, g === 'w' || S.glock ? k : 1, g === 'h' || S.glock ? k : 1); drawSheet(sp);
    const n = local(of(sp, it)).box; document.querySelectorAll('[data-gk]').forEach(o => { if (o !== t) o.value = r3(n[o.dataset.gk]); });
  });

  /* ---------- plain boxes: one photo place, from a small box to a full side ---------- */
  const BOX = [['Single box', 'Single box', .56, .12, .38, .76], ['Chouka', 'Square', .6, .15, 0, .7], ['Agala', 'Wide', .54, .22, .42, .56], ['Uddha', 'Tall', .66, .06, .18, .88], ['Round corner', 'Round corner', .56, .12, .38, .76, 'round'], ['Circle', 'Circle', .6, .12, 0, .76, 'circle'],
    ['Left side full', 'Left side full', 0, 0, .5, 1], ['Right side full', 'Right side full', .5, 0, .5, 1], ['Full sheet', 'Full sheet', 0, 0, 1, 1], ['Left patti', 'Left strip', 0, 0, .25, 1], ['Madhya patti', 'Middle strip', .375, 0, .25, 1], ['Right patti', 'Right strip', .75, 0, .25, 1], ['Mele full', 'Top full', 0, 0, 1, .5], ['Kelage full', 'Bottom full', 0, .5, 1, .5]];
  const boxOf = b => { const { W, H } = S.size, h = b[5] * H; return { x: b[2] * W, y: b[3] * H, w: b[4] ? b[4] * W : h, h }; };
  function boxes() {
    const { W, H } = S.size;
    return `<details class="card bxs"${S.boxOpen === false ? '' : ' open'}><summary><b>Single boxes</b> <span class="tag">${BOX.length}</span></summary><p class="hint">${L('Click = box sheet mele. ✓ photo athava select maadida photo adralli kutkollutte.', 'Click to put a box on the sheet. A ticked or selected photo goes into it.')}</p><div class="bxg">${BOX.map((b, i) => { const r = boxOf(b); return `<button data-box="${i}" title="${L(b[0], b[1])}"><svg viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#fff"/><path transform="translate(${r.x} ${r.y})" d="${Render.shapePath(b[6] || 'rect', r.w, r.h)}" fill="#e11d2e"/><path d="M${W / 2} 0V${H}" stroke="#999" stroke-width="${W / 300}"/></svg><span>${L(b[0], b[1])}</span></button>`; }).join('')}</div></details>`;
  }
  /* a new design takes the photos of plain boxes back (decorated layouts stay) */
  const unbox = sp => { sp.items = sp.items.filter(i => !i.box); };
  function addBox(k) {
    const b = BOX[k], r = boxOf(b), all = b[4] === 1 && b[5] === 1; let sp = curSp(); snap(true);
    if (!sp) { sp = { sid: uid(), ids: [], design: 'blank', v: 0, accent: S.theme, bg: '#ffffff', items: [] }; S.spreads.push(sp); }
    const pick = [...S.pick].filter(id => S.photos[id] && !S.photos[id].removed), old = selItem(); let it;
    if (!pick.length && old && old.kind === 'photo' && !old.grp) { it = old; sp.items.splice(sp.items.indexOf(it), 1); Object.assign(it, r, { shape: b[6] || 'rect', rot: 0, zoom: 1, user: true, box: true }); delete it.mask; }
    else { it = photoItem(r, pick[0] ?? null, { shape: b[6] || 'rect', user: true, box: true }); S.pick.delete(pick[0]); }
    if (it.photo != null) People.crop(it);
    if (all) sp.items.unshift(it); else sp.items.push(it);
    S.cur = sp.sid; S.sel = it.id; S.multi = []; S.crop = false; syncIds(sp); renderAll();
    toast(`"${L(b[0], b[1])}" ${L('bantu', 'added')}` + (it.photo == null ? ' · ' + L('Photos tab-alli photo click maadi', 'click a photo in the Photos tab') : ''), 5000, true);
  }
  /* one more photo for a layout: an empty place first, then a place is shared by two, else a second copy beside it */
  function more(sp, it, id) {
    const ms = of(sp, it), gap = ms.find(i => i.kind === 'photo' && i.photo == null);
    const put = p => { p.photo = id; p.zoom = 1; p.px = .5; p.py = .4; People.crop(p); return p; };
    if (gap) return put(gap);
    const P = ms.filter(i => i.kind === 'photo').sort((a, b) => b.w * b.h - a.w * a.h), c = P.find(i => !i.mask && (i.shape || 'rect') === 'rect' && !i.rot);
    if (P.length > 1 && c) {
      const g = S.size.H * .008, n = { ...JSON.parse(JSON.stringify(c)), id: uid() };
      if (c.w > c.h) { c.w = (c.w - g) / 2; n.w = c.w; n.x = c.x + c.w + g; } else { c.h = (c.h - g) / 2; n.h = c.h; n.y = c.y + c.h + g; }
      sp.items.splice(sp.items.indexOf(c) + 1, 0, n); People.crop(c); return put(n);
    }
    const g = 'g' + uid(), b = box(ms), { W, H } = S.size, fam = it.fam || it.grp, gap2 = b.w * .05; ms.forEach(i => { i.fam = fam; });
    const groups = () => [...new Set(sp.items.filter(i => i.fam === fam).map(i => i.grp))].map(k => sp.items.filter(i => i.grp === k)), near = groups().map(box);
    const spots = near.flatMap(n => [n.x + n.w + gap2, n.x - b.w - gap2]), x = spots.find(x => x >= 0 && x + b.w <= W && !near.some(n => x < n.x + n.w && x + b.w > n.x && b.y < n.y + n.h && b.y + b.h > n.y));
    const cp = ms.map(i => ({ ...JSON.parse(JSON.stringify(i)), id: uid(), grp: g, x: i.x + (x == null ? 0 : x - b.x), ...(i.kind === 'photo' ? { photo: null } : {}) }));
    const slot = cp.filter(i => i.kind === 'photo').sort((a, b) => b.w * b.h - a.w * a.h)[0]; if (!slot) return null;
    sp.items.push(...cp);
    if (x == null) {   // no room beside it: all the copies go side by side, as big as they can be
      const G = groups(), n = G.length, cols = n <= 4 ? n : Math.ceil(n / 2), rows = Math.ceil(n / cols), cw = W * .96 / cols, ch = H * .94 / rows;
      G.forEach((m, k) => { const l = local(m), o = box(m), z = Math.min(1.5, cw * .94 / o.w, ch * .94 / o.h); stretch(l, z, z, ...mid(l.box)); const e = box(m), X = W * .02 + (k % cols + .5) * cw, Y = H * .03 + (Math.floor(k / cols) + .5) * ch; m.forEach(i => { i.x += X - e.x - e.w / 2; i.y += Y - e.y - e.h / 2; }); });
    }
    return put(slot);
  }
  function action(d) {
    const sp = curSp(), it = selItem(), ms = of(sp, it); if (!ms.length) return;
    snap(true);
    if (d === 'small' || d === 'big') resize(sp, it, d === 'big' ? 1.08 : 1 / 1.08);
    if (d === 'fit' && !fit(sp, it)) toast(L('Modalu photo haaki', 'Add a photo first'));
    if (PB[d]) fill(sp, it, pageBox(d));
    if (d === 'free') ms.forEach(i => { delete i.grp; });
    if (d === 'front' || d === 'back') { const rest = sp.items.filter(i => !ms.includes(i)); sp.items = d === 'front' ? [...rest, ...ms] : [...ms, ...rest]; }
    if (d === 'dup') { const g = 'g' + uid(), o = S.size.H * .04, cp = ms.map(i => ({ ...JSON.parse(JSON.stringify(i)), id: uid(), grp: g, x: i.x + o, y: i.y + o })); sp.items.push(...cp); S.sel = cp[ms.indexOf(it)].id; }
    if (d === 'del') { sp.items = sp.items.filter(i => !ms.includes(i)); S.sel = null; syncIds(sp); renderTab(); status(); toast('Layout remove aaythu', 6000, true); }
    drawSheet(sp); renderProps();
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (b) action(b.dataset.g); });
  return { packs, slots, load, panel, bind, add, of, box, turn, props, action, local, stretch, frame, resize, more, unbox, pages, pageBox };
})();
