/* Frame layouts (folders in the Designs tab). Packs live in frames/*.js, made from the user's own PSDs.
   A frame on a sheet = several items with the same `grp`; they move and resize together. */
const Frames = (() => {
  // every "LOKK Layouts NN" file goes into one folder
  const packs = (window.FRAME_PACKS || []).reduce((l, p) => {
    const nm = p.name.replace(/\s*\d+$/, ''), o = l.find(x => x.name === nm);
    if (o) { o.frames.push(...p.frames); Object.assign(o.assets, p.assets); } else l.push({ ...p, name: nm });
    return l;
  }, []);
  let filter = 0;
  const slots = f => f.items.filter(i => i.kind === 'photo').length;

  function load() {
    for (const p of packs) for (const [id, a] of Object.entries(p.assets)) {
      const bin = atob(a.d.slice(a.d.indexOf(',') + 1)), u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      S.assets.set(id, { id, name: p.name, group: 'frame', w: a.w, h: a.h, url: URL.createObjectURL(new Blob([u8], { type: 'image/png' })) });
      a.d = '';
    }
  }

  /* Box sets, single boxes and layouts: one card with three tabs (Elements tab) */
  function panel() {
    const pk = packs[0], t = S.boxTab || 'sets', n = { sets: SETS.length, boxes: BOX.length, lays: pk ? pk.frames.length : 0 };
    const tabs = `<div class="seg btabs">${[['sets', 'Box sets'], ['boxes', L('Single box', 'Single boxes')], ['lays', 'Layouts']].filter(([k]) => n[k]).map(([k, l]) => `<button class="small${t === k ? ' on' : ''}" data-btab="${k}">${l} <span class="tag">${n[k]}</span></button>`).join('')}</div>`;
    return `<div class="boxall">${tabs}${t === 'boxes' ? boxes() : t === 'lays' && pk ? lays(pk) : sets()}</div>`;
  }
  function lays(pk) {
    const ns = [...new Set(pk.frames.map(slots))].sort((a, b) => a - b);
    if (filter !== 0 && !ns.includes(filter - 1)) filter = 0;
    return `<p class="hint">${L('Layout click maadi = sheet mele barutte. ✓ maadida photos athava sheet-alli select maadida photo adralli kutkollutte.', 'Click a layout to put it on the sheet. Ticked photos, or the selected photo, go into it.')}</p>
        <div class="seg ffil"><button class="small${filter ? '' : ' on'}" data-ffil="0">${L('Ella', 'All')}</button>${ns.map(n => `<button class="small${filter === n + 1 ? ' on' : ''}" data-ffil="${n + 1}">${n ? n + ' photo' : 'Text / art'}</button>`).join('')}</div>
        <div class="frames lays">${pk.frames.filter(f => !filter || slots(f) === filter - 1).map(f => `<button class="frm" data-frame="${f.id}" title="${f.name}"><img src="${f.pv}" alt=""><span>${f.name}</span></button>`).join('')}</div>`;
  }
  const again = () => { renderTab(); renderProps(); };
  function bind(body) {
    body.querySelectorAll('[data-btab]').forEach(b => b.onclick = () => { S.boxTab = b.dataset.btab; again(); });
    body.querySelectorAll('[data-set]').forEach(b => b.onclick = () => addSet(+b.dataset.set));
    body.querySelectorAll('[data-bo]').forEach(b => b.onclick = () => setOpt(b.dataset.bo, b.dataset.bv));
    body.querySelectorAll('[data-box]').forEach(b => b.onclick = () => addBox(+b.dataset.box));
    body.querySelectorAll('[data-ffil]').forEach(b => b.onclick = () => { filter = +b.dataset.ffil; again(); });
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
    const r = (ms[0].rot || 0) - (ms[0].rot0 || 0), keep = ms.map(i => ({ ...i })), b = box(ms), cx = b.x + b.w / 2, cy = b.y + b.h / 2;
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
  /* space between the boxes of a layout: the outside stays the same, every box gets smaller or bigger */
  const solid = o => o.kind === 'photo' || (o.kind === 'block' && !o.deco);
  function gapOf(parts) {
    const P = parts.map(p => p.o).filter(solid); let g = Infinity;
    for (let a = 0; a < P.length; a++) for (let b = 0; b < P.length; b++) { if (a === b) continue; const A = P[a], B = P[b];
      if (Math.min(A.y + A.h, B.y + B.h) - Math.max(A.y, B.y) > .05) { const d = B.x - (A.x + A.w); if (d > -.01) g = Math.min(g, d); }
      if (Math.min(A.x + A.w, B.x + B.w) - Math.max(A.x, B.x) > .05) { const d = B.y - (A.y + A.h); if (d > -.01) g = Math.min(g, d); } }
    return g === Infinity ? 0 : Math.max(0, g);
  }
  function space(sp, it, want) {
    const l = local(of(sp, it).filter(i => !i.cov)), B = l.box, now = gapOf(l.parts), d = Math.max(-now, want - now), small = Math.min(...l.parts.filter(p => solid(p.o)).map(p => Math.min(p.o.w, p.o.h)));
    if (!isFinite(small) || B.w - d <= 0 || B.h - d <= 0 || small - d < .3) return false;
    const kx = B.w / (B.w - d), ky = B.h / (B.h - d), X = v => B.x + (v - B.x - d / 2) * kx, Y = v => B.y + (v - B.y - d / 2) * ky;
    for (const { i, o } of l.parts) {
      if (solid(o)) { i.x = X(o.x + d / 2); i.y = Y(o.y + d / 2); i.w = (o.w - d) * kx; i.h = (o.h - d) * ky; }
      else { const cx = X(o.x + o.w / 2), cy = Y(o.y + o.h / 2); i.x = cx - o.w / 2; i.y = cy - o.h / 2; }
      i.rot = o.rot;
    }
    if (l.r) turn(l.parts.map(({ i }) => ({ i, o: { ...i } })), l.cx, l.cy, l.r);
    return true;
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
    return (it.bset != null ? `<h3>Box set</h3>${opts()}<p class="hint">${L('Bere set beku andre kelage click maadi.', 'For another set: click one below.')}</p>` : '') + `<h3>Layout</h3>
      ${row('Width (in)', gnum('w', b.w, W))}${row('Height (in)', gnum('h', b.h, H))}
      <label class="row"><span>${L('Width + height ottige', 'Keep the shape')}</span><input type="checkbox" data-glock${S.glock ? ' checked' : ''}></label>
      ${ms.filter(solid).length > 1 ? row(L('Boxes madhye space (in)', 'Space between boxes (in)'), `<span class="rng"><input type="range" data-gsp min="0" max="1.5" step="0.02" value="${r3(gapOf(local(ms).parts))}"><input type="number" class="val" data-gsp min="0" step="0.05" value="${r3(gapOf(local(ms).parts))}"></span>`) : ''}
      <div class="btnrow"><button data-g="fit">${L('Photo cut illade fit maadi', 'Fit to photo (no cut)')}</button><button data-do="crop" class="${S.crop ? 'on' : ''}">${S.crop ? '✓ Crop' : 'Crop'}</button></div>
      ${pages('data-g')}
      <p class="hint">${L('Sheet mele: side-alli iro box eLedre width / height matra, corner eLedre ottige. Crop-alli eLedre photo alle irutte, frame matra badalagutte.', 'On the sheet: side handles change only the width or height, corners change both. In Crop, the photo stays and only the frame moves.')}</p>
      <div class="btnrow"><button data-g="small">− Chikkadu</button><button data-g="big">+ Doddadu</button><button data-g="dup">Duplicate</button></div>
      <div class="btnrow"><button data-g="front">Front</button><button data-g="back">Back</button><button data-g="free">Bere bere maadi</button><button data-g="del" class="danger">✕ Remove layout</button></div>`;
  }
  document.addEventListener('input', e => {
    const t = e.target; if (t.hasAttribute('data-glock')) { S.glock = t.checked; return; }
    if (t.hasAttribute && t.hasAttribute('data-gsp')) { const sp = curSp(), it = selItem(); if (!it || !it.grp || !(+t.value >= 0)) return; snap(); space(sp, it, +t.value); Cover.sync(sp, it); drawSheet(sp);
      const n = r3(gapOf(local(of(sp, it)).parts)); document.querySelectorAll('[data-gsp]').forEach(o => { if (o !== t) o.value = n; }); const bx = local(of(sp, it)).box; document.querySelectorAll('[data-gk]').forEach(o => { o.value = r3(bx[o.dataset.gk]); }); return; }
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
    return `<p class="hint">${L('Click = box sheet mele. ✓ photo athava select maadida photo adralli kutkollutte.', 'Click to put a box on the sheet. A ticked or selected photo goes into it.')}</p><div class="bxg">${BOX.map((b, i) => { const r = boxOf(b); return `<button data-box="${i}" title="${L(b[0], b[1])}"><svg viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#fff"/><path transform="translate(${r.x} ${r.y})" d="${Render.shapePath(b[6] || 'rect', r.w, r.h)}" fill="#e11d2e"/><path d="M${W / 2} 0V${H}" stroke="#999" stroke-width="${W / 300}"/></svg><span>${L(b[0], b[1])}</span></button>`; }).join('')}</div>`;
  }
  /* ---------- box sets: several plain boxes for one page or the whole sheet, with or without stroke and space ---------- */
  const row_ = (b, fr, g) => { const t = fr.reduce((a, x) => a + x, 0), w = b.w - g * (fr.length - 1); let x = b.x; return fr.map(f => { const c = { x, y: b.y, w: w * f / t, h: b.h }; x += c.w + g; return c; }); };
  const col_ = (b, fr, g) => { const t = fr.reduce((a, x) => a + x, 0), h = b.h - g * (fr.length - 1); let y = b.y; return fr.map(f => { const c = { x: b.x, y, w: b.w, h: h * f / t }; y += c.h + g; return c; }); };
  const grid_ = (b, r, c, g) => col_(b, Array(r).fill(1), g).flatMap(x => row_(x, Array(c).fill(1), g)), at_ = (b, x, y, w, h) => ({ x: b.x + b.w * x, y: b.y + b.h * y, w: b.w * w, h: b.h * h });
  const sq_ = (b, cx, cy, k) => { const d = Math.min(b.w, b.h) * k; return { x: b.x + b.w * cx - d / 2, y: b.y + b.h * cy - d / 2, w: d, h: d, shape: 'circle' }; };
  const D_ = (c, color) => ({ ...c, deco: color });
  const SETS0 = [
    ['4 uddha box', '4 tall boxes', (b, g) => row_(b, [1, 1, 1, 1], g)], ['4 agala box', '4 wide boxes', (b, g) => col_(b, [1, 1, 1, 1], g)], ['4 dodda box', '4 big boxes', (b, g) => grid_(b, 2, 2, g)],
    ['4 chikka line', '4 small in a row', (b, g) => row_(at_(b, 0, .34, 1, .32), [1, 1, 1, 1], g)], ['4 chikka column', '4 small in a column', (b, g) => col_(at_(b, .36, 0, .28, 1), [1, 1, 1, 1], g)], ['4 chikka box', '4 small boxes', (b, g) => grid_(at_(b, .24, .22, .52, .56), 2, 2, g)],
    ['Dodda + chikka', 'Big + small beside', (b, g) => { const [l, r] = row_(b, [2.5, 1], g); return [l, at_(r, 0, .3, 1, .4)]; }], ['Chikka + dodda', 'Small + big', (b, g) => { const [l, r] = row_(b, [1, 2.5], g); return [at_(l, 0, .3, 1, .4), r]; }], ['Dodda, kelage chikka', 'Big, small below', (b, g) => { const [t, d] = col_(b, [2.6, 1], g); return [t, at_(d, .34, 0, .32, 1)]; }],
    ['Dodda + 2', 'Big + 2', (b, g) => { const [l, r] = row_(b, [2, 1], g); return [l, ...col_(r, [1, 1], g)]; }], ['Dodda + 3', 'Big + 3', (b, g) => { const [l, r] = row_(b, [2.4, 1], g); return [l, ...col_(r, [1, 1, 1], g)]; }], ['Dodda + 4', 'Big + 4', (b, g) => { const [l, r] = row_(b, [1.3, 1], g); return [l, ...grid_(r, 2, 2, g)]; }],
    ['3 ondara kelage ondu', '3 stacked', (b, g) => col_(b, [1, 1, 1], g)], ['3 column (chikka)', '3 stacked, small', (b, g) => col_(at_(b, .28, 0, .44, 1), [1, 1, 1], g)], ['3 metlu', '3 in steps', (b, g) => col_(b, [1, 1, 1], g).map((c, i) => ({ ...c, x: c.x + c.w * .19 * i, w: c.w * .62 }))],
    ['3 uddha', '3 tall', (b, g) => row_(b, [1, 1, 1], g)], ['2 uddha', '2 tall', (b, g) => row_(b, [1, 1], g)], ['2 agala', '2 wide', (b, g) => col_(b, [1, 1], g)],
    ['Mele 1, kelage 2', '1 above, 2 below', (b, g) => { const [t, d] = col_(b, [1.4, 1], g); return [t, ...row_(d, [1, 1], g)]; }], ['Mele 1, kelage 3', '1 above, 3 below', (b, g) => { const [t, d] = col_(b, [1.8, 1], g); return [t, ...row_(d, [1, 1, 1], g)]; }], ['Madhya dodda', 'Big in the middle', (b, g) => { const [l, m, r] = row_(b, [1, 1.9, 1], g); return [m, ...col_(l, [1, 1], g), ...col_(r, [1, 1], g)]; }],
    ['6 box', '6 boxes', (b, g) => grid_(b, 2, 3, g)], ['9 box', '9 boxes', (b, g) => grid_(b, 3, 3, g)], ['5 mix', '5 mixed', (b, g) => { const [t, d] = col_(b, [1, 1], g); return [...row_(t, [1.6, 1], g), ...row_(d, [1, 1, 1], g)]; }],
    ['Side patti + 3', 'Side panel + 3', (b, g, P) => [D_(at_(P, 0, 0, .3, 1), '@accent'), D_(at_(P, .325, 0, .012, 1), '@accent'), ...col_(at_(P, .12, .07, .52, .86), [1, 1, 1], g || P.h * .012)]], ['Side patti + dodda', 'Side panel + big', (b, g, P) => [D_(at_(P, .62, 0, .38, 1), '@light'), D_(at_(P, .94, 0, .06, 1), '@accent'), at_(P, .08, .1, .74, .8)]], ['Colour patti + 4', 'Colour band + 4', (b, g, P) => [D_(at_(P, 0, .3, 1, .4), '@accent'), D_(at_(P, 0, .27, 1, .012), '@accent'), D_(at_(P, 0, .718, 1, .012), '@accent'), ...row_(at_(P, .05, .16, .9, .68), [1, 1, 1, 1], g || P.h * .01)]],
    ['Dodda + circle', 'Big + circle', (b, g, P) => [at_(P, 0, 0, 1, 1), { ...sq_(P, .76, .72, .42), lift: 1 }]], ['Circle + 2', 'Circle + 2', (b, g, P) => [D_(at_(P, 0, 0, .34, 1), '@light'), sq_(P, .36, .5, .72), ...col_(at_(P, .72, .12, .24, .76), [1, 1], g || P.h * .012)]], ['Frame + 2', 'Frame + 2', (b, g, P) => [D_(at_(P, .04, .06, .92, .88), '@accent'), D_(at_(P, .048, .073, .904, .854), '#ffffff'), ...row_(at_(P, .1, .15, .8, .7), [1, 1], g || P.h * .012)]],
  ];
  const SETS = [...SETS0.map((s, i) => [s[0], s[1], i < 24 ? 'simple' : 'deco', s[2]]), ...BOXSETS.list];
  const BO = { side: 'R', stroke: '', gap: true, kind: '' }, pageOf = () => { const { W, H } = S.size; return { x: BO.side === 'R' ? W / 2 : 0, y: 0, w: BO.side === 'F' ? W : W / 2, h: H }; };
  const CC = new Map();
  function cellsOf(k) {
    const P = pageOf(), key = [k, BO.side, BO.gap, S.size.W, S.size.H].join('|'); if (CC.has(key)) return CC.get(key);
    const m = BO.gap ? P.h * .06 : 0, c = SETS[k][3]({ x: P.x + m, y: m, w: P.w - 2 * m, h: P.h - 2 * m }, BO.gap ? P.h * .03 : 0, P, BO.side).filter(Boolean); CC.set(key, c); return c;
  }
  const isPhoto = c => !c.deco && !c.art && !c.text, nPhotos = k => cellsOf(k).filter(isPhoto).length;
  /* small picture of a set: forms with fewer points */
  const thin = d => d.replace(/^p:/, '').split('Z').filter(Boolean).map(sub => { const q = sub.replace(/^M/, '').split('L'), st = Math.max(1, Math.floor(q.length / 36)); return 'M' + q.filter((_, i) => i % st === 0).map(v => v.split(' ').map(n => (+n).toFixed(3)).join(' ')).join('L') + 'Z'; }).join('');
  const TH = new Map();
  function thumb(i, ac) {
    const { W, H } = S.size, key = [i, BO.side, BO.gap, BO.stroke, ac, W, H].join('|'); if (TH.has(key)) return TH.get(key);
    const pal = Color.palette(ac), fill = c => c.deco ? (c.deco[0] === '@' ? pal[c.deco.slice(1)] : c.deco) : '#e11d2e', sw = H * .012;
    const one = c => { const tr = `translate(${r3(c.x)} ${r3(c.y)})${c.rot ? ` rotate(${c.rot} ${r3(c.w / 2)} ${r3(c.h / 2)})` : ''}`;
      if (c.text) return `<rect x="${r3(c.cx - c.size * c.text.length * .22)}" y="${r3(c.y + c.size * .25)}" width="${r3(c.size * c.text.length * .44)}" height="${r3(c.size * .45)}" rx="${r3(c.size * .2)}" fill="#888"/>`;
      if (c.art) { const a = S.assets.get(c.art); return a ? `<image href="${a.url}" transform="${tr}" width="${r3(c.w)}" height="${r3(c.h)}" opacity=".7"/>` : ''; }
      const d = c.shape && (c.shape.startsWith('p:') || Render.PATHS[c.shape]) ? thin(c.shape.startsWith('p:') ? c.shape : Render.shapePath(c.shape, 1, 1)) : null, path = d ? `<path transform="${tr} scale(${r3(c.w)} ${r3(c.h)})" d="${d}" fill="${fill(c)}" fill-rule="nonzero"${!c.deco && (BO.stroke || c.lift) ? ` stroke="${c.lift ? '#fff' : BO.stroke}" stroke-width="${r3(sw * 2 / Math.min(c.w, c.h))}" vector-effect="non-scaling-stroke"` : ''}/>` : `<path transform="${tr}" d="${Render.shapePath(c.shape || 'rect', c.w, c.h)}" fill="${fill(c)}"${c.deco ? '' : ` stroke="${c.lift ? '#fff' : BO.stroke || 'none'}" stroke-width="${r3(sw * (c.lift ? 1.6 : 1))}"`}/>`;
      return c.mask ? path.replace('fill="#e11d2e"', 'fill="#e11d2e" opacity=".55"') : path; };
    const cs = cellsOf(i), html = `<svg viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#fff"/>${[...cs.filter(c => c.deco && !c.top), ...cs.filter(isPhoto), ...cs.filter(c => (c.deco && c.top) || c.art || c.text)].map(one).join('')}<path d="M${W / 2} 0V${H}" stroke="#999" stroke-width="${W / 300}"/></svg>`;
    TH.set(key, html); return html;
  }
  const pen = () => BO.stroke ? { border: S.size.H * .007, borderColor: BO.stroke } : { border: 0 };
  function sets() {
    const { W, H } = S.size, ac = curSp() ? curSp().accent : S.theme, seg = (k, l) => `<div class="seg">${l.map(([v, n]) => `<button class="small${BO[k] === v ? ' on' : ''}" data-bo="${k}" data-bv="${v}">${n}</button>`).join('')}</div>`, it = selItem();
    return `<div class="sets"><p class="hint">${it && it.bset != null ? L('Bere set click maadidre ide photos adralli barutte.', 'Click another set to move the same photos into it.') : L('Photos ✓ maadi, set click maadi. Photo illade idre khaali boxes barutte.', 'Tick photos, then click a set. Without photos you get empty boxes.')}</p>
      ${opts()}
      <div class="chips">${BOXSETS.kinds.map(([k, kn, en]) => `<button class="fchip${BO.kind === k ? ' on' : ''}" data-bo="kind" data-bv="${k}">${L(kn, en)} (${k ? SETS.filter(s => s[2] === k).length : SETS.length})</button>`).join('')}</div>
      <div class="bxg">${SETS.map((b, i) => [b, i]).filter(([b]) => !BO.kind || b[2] === BO.kind).map(([b, i]) => `<button data-set="${i}" class="${it && it.bset === i ? 'on' : ''}" title="${L(b[0], b[1])} · ${nPhotos(i)} photo">${thumb(i, ac)}<span>${L(b[0], b[1])}</span></button>`).join('')}</div></div>`;
  }
  function opts() {
    const seg = (k, l) => `<div class="seg">${l.map(([v, n]) => `<button class="small${BO[k] === v ? ' on' : ''}" data-bo="${k}" data-bv="${v}">${n}</button>`).join('')}</div>`;
    return `<div class="sets">${seg('side', [['L', 'Left side'], ['R', 'Right side'], ['F', 'Full sheet']])}${seg('gap', [[true, L('Space ide', 'With space')], [false, L('Space illa', 'No space')]])}${seg('stroke', [['', L('Stroke illa', 'No stroke')], ['#ffffff', 'White'], ['#111111', 'Black'], ['#b8893b', 'Gold']])}</div>`;
  }
  function addSet(k) {
    let sp = curSp(); snap(true); if (!sp) { sp = { sid: uid(), ids: [], design: 'blank', v: 0, accent: S.theme, bg: '#ffffff', items: [] }; S.spreads.push(sp); }
    const old = selItem(), pick = [...S.pick].filter(id => S.photos[id] && !S.photos[id].removed), grp = 'g' + uid(), cells = cellsOf(k); let cv = null, ids = pick, at = sp.items.length;
    if (old && old.bset != null) { const ms = of(sp, old); at = sp.items.indexOf(ms[0]); ids = [...ms.filter(i => i.kind === 'photo' && i.photo != null).map(i => i.photo), ...pick]; cv = ms.find(i => i.cov); sp.items = sp.items.filter(i => !ms.includes(i) && !(i.tgrp === old.grp && i.text === i.t0)); }
    else if (!pick.length && old && old.kind === 'photo' && !old.grp && old.photo != null) { ids = [old.photo]; sp.items.splice(sp.items.indexOf(old), 1); at = sp.items.length; }
    const o = { grp, user: true, box: true, bset: k }, H = S.size.H, tilt = c => c.rot ? { rot: c.rot, rot0: c.rot } : {};
    const make = c => c.text ? (() => { const t = makeText(c.preset || 'script', c.cx, c.y, H, c.text); Object.assign(t, { size: c.size, user: true, tgrp: grp, t0: c.text }, c.color ? { color: c.color } : {}); fitText(t); t.x = c.cx - t.w / 2; return t; })()
      : c.art ? { id: uid(), kind: 'art', asset: c.art, x: c.x, y: c.y, w: c.w, h: c.h, rot: 0, opacity: 1, tint: c.tint || null, flip: false, ...o, ...tilt(c) }
      : c.deco ? { id: uid(), kind: 'block', x: c.x, y: c.y, w: c.w, h: c.h, rot: 0, color: c.deco, shape: c.shape || 'rect', opacity: c.opacity ?? 1, ...o, ...tilt(c) }
      : photoItem(c, null, { shape: c.shape || 'rect', ...(c.mask ? { mask: c.mask } : pen()), ...(c.lift ? { border: H * .012, borderColor: BO.stroke || '#ffffff', shadow: H * .01 } : {}), ...o, ...tilt(c) });
    const items = [...cells.filter(c => c.deco && !c.top), ...cells.filter(isPhoto), ...cells.filter(c => (c.deco && c.top) || c.art || c.text)].map(make), left = ids.slice();
    const P = items.filter(i => i.kind === 'photo'), hero = People.hero(left.slice(0, P.length)), use = left.splice(0, P.length);
    [...P].sort((a, b) => b.w * b.h - a.w * a.h).forEach((c, j) => {   // highlighted photo in the biggest box, then by shape
      if (!use.length) return; let b = 0, d = 1e9; use.forEach((id, q) => { const e = (j === 0 && id === hero ? -9 : 0) + Math.abs(Math.log(c.w / c.h / S.photos[id].ar)) + q * .01; if (e < d) { d = e; b = q; } }); c.photo = use.splice(b, 1)[0]; People.crop(c);
    });
    ids.filter(id => !left.includes(id)).forEach(id => S.pick.delete(id));
    sp.items.splice(at < 0 ? sp.items.length : at, 0, ...items); if (cv) Cover.set(sp, { list: items.filter(i => i.grp), grp }, cv.cv); S.cur = sp.sid; S.sel = (P.find(i => i.photo == null) || P[0]).id; S.multi = []; S.crop = false; syncIds(sp); renderAll();
    const e = P.filter(i => i.photo == null).length; toast(`"${L(SETS[k][0], SETS[k][1])}" ${L('bantu', 'added')}` + (e ? ` · ${e} ${L('box khaali: Photos tab-alli photo click maadi', 'empty: click photos in the Photos tab')}` : ''), 5000, true); return P.length;
  }
  function setOpt(k, v) {
    BO[k] = k === 'gap' ? v === 'true' : v; if (k === 'kind') return again(); const it = selItem(), sp = curSp();
    if (!it || it.bset == null) return again();
    if (k === 'stroke') { snap(true); of(sp, it).forEach(i => { if (i.kind === 'photo' && !i.mask && !i.shadow) Object.assign(i, pen()); }); drawSheet(sp); return again(); }
    addSet(it.bset);
  }
  /* a set by its name, or the longest name inside some words */
  function findSet(t) { t = ' ' + String(t).toLowerCase().replace(/[^a-z0-9+ ]/g, ' ').replace(/\s+/g, ' ') + ' '; let best = -1, bl = 0; SETS.forEach((s, i) => [s[0], s[1]].forEach(n => { n = n.toLowerCase().replace(/[^a-z0-9+ ]/g, ' ').replace(/\s+/g, ' ').trim(); if (n.length > bl && n.length > 4 && t.includes(' ' + n + ' ')) { best = i; bl = n.length; } })); return best; }
  /* for the assistant: the set that suits the words */
  function pickSet(a) {
    if (a.side) BO.side = /^l/i.test(a.side) ? 'L' : /^r/i.test(a.side) ? 'R' : 'F'; if (a.space != null) BO.gap = a.space !== false; if (a.stroke != null) BO.stroke = a.stroke;
    const n = +a.count || 4, st = String(a.style || ''), name = { 1: '', 2: /wide|column/.test(st) ? '2 wide' : /small/.test(st) ? 'Big + small beside' : '2 tall', 3: /tall|row/.test(st) ? '3 tall' : /small/.test(st) ? '3 stacked, small' : /big/.test(st) ? 'Big + 2' : '3 stacked', 4: /small/.test(st) ? (/column|wide|tall/.test(st) ? '4 small in a column' : /row/.test(st) ? '4 small in a row' : '4 small boxes') : /tall|row/.test(st) ? '4 tall boxes' : /wide|column/.test(st) ? '4 wide boxes' : '4 big boxes', 5: /mix/.test(st) ? '5 mixed' : 'Big + 4', 6: '6 boxes', 9: '9 boxes' }[n], k = SETS.findIndex(s => s[1] === name); return k;
  }

  /* a new design takes the photos of plain boxes back (decorated layouts stay) */
  const unbox = sp => { sp.items = sp.items.filter(i => !i.box && !(i.tgrp && i.text === i.t0)); };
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
    if (d === 'free') { const c = ms.find(i => i.cov); if (c) c.cov = ms.filter(i => i !== c).map(i => i.id); }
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
  return { packs, slots, load, panel, bind, add, of, box, turn, props, action, local, stretch, frame, resize, more, unbox, addSet, pickSet, findSet, nPhotos, SETS, pages, pageBox };
})();
