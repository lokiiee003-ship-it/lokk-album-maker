/* A cover behind photos: a colour panel that hugs the boxes, with a thin line and photo strokes in the same colour.
   Works for a layout (it stays a part of it), for photos chosen together, for one photo, or for all photos of a page. */
const Cover = (() => {
  const DEF = { color: '@light', opacity: 1, pad: .035, line: .004, gap: .01, shape: 'rect' }, r3 = v => Math.round(v * 1000) / 1000;
  const photos = l => l.filter(i => i.kind === 'photo' && !i.blur);
  let one = 'page';   // a photo of the design is chosen: the cover is for it alone, for its page or for the sheet
  /* what the cover belongs to: { list, grp?, cover? } */
  function target(sp) {
    if (!sp) return null; const it = selItem(), ms = multiItems();
    if (ms.length) return find(sp, photos(ms));
    if (!it) return null;
    if (it.grp) { const all = Frames.of(sp, it), list = all.filter(i => !i.cov); return photos(list).length ? { list, grp: it.grp, cover: all.find(i => i.cov) } : null; }
    if (it.cov) return { list: sp.items.filter(i => it.cov.includes(i.id)), cover: it };
    return it.kind === 'photo' ? one === 'one' ? find(sp, [it]) : page(sp, one === 'F' ? 'F' : it.x + it.w / 2 < S.size.W / 2 ? 'L' : 'R') : null;
  }
  function find(sp, list) {
    if (!list.length) return null; const ids = list.map(i => i.id), c = sp.items.find(i => i.cov && !i.grp && ids.some(id => i.cov.includes(id)));
    return { list: c && list.length === 1 ? sp.items.filter(i => c.cov.includes(i.id)) : list, cover: c };
  }
  const page = (sp, k) => { const m = S.size.W / 2; return find(sp, photos(sp.items).filter(i => !i.grp && (k === 'F' || (i.x + i.w / 2 < m) === (k === 'L')))); };

  /* the cover goes around its photos */
  function place(t) {
    const c = t.cover, H = S.size.H, l = t.grp ? Frames.local(t.list) : { r: 0, box: Frames.box(t.list) }, b = l.box, p = c.cv.pad * H;
    Object.assign(c, { x: b.x - p, y: b.y - p, w: b.w + 2 * p, h: b.h + 2 * p, rot: 0, line: c.cv.line * H, lgap: c.cv.gap * H });
    if (l.r) Frames.turn([{ i: c, o: { ...c } }], l.cx, l.cy, l.r);
  }
  /* photos of a design go nearly to the edge: they get a little smaller together, so that the cover is seen all around */
  function room(sp, t, k) {
    const { W, H } = S.size, c = t.cover, e = (c.cv.pad + c.cv.line + (c.cv.line ? c.cv.gap : 0) + .015) * H, b = Frames.box(t.list), x0 = (k === 'R' ? W / 2 : 0) + e, w = (k === 'F' ? W : W / 2) - 2 * e, h = H - 2 * e;
    if (b.x >= x0 - .01 && b.y >= e - .01 && b.x + b.w <= x0 + w + .01 && b.y + b.h <= e + h + .01) return;
    const z = Math.min(1, w / b.w, h / b.h), X = Math.min(Math.max(b.x + b.w / 2, x0 + b.w * z / 2), x0 + w - b.w * z / 2) - b.w * z / 2, Y = Math.min(Math.max(b.y + b.h / 2, e + b.h * z / 2), e + h - b.h * z / 2) - b.h * z / 2;
    const move = i => { i.x = X + (i.x - b.x) * z; i.y = Y + (i.y - b.y) * z; i.w *= z; i.h *= z; };
    for (const i of sp.items) {
      if (i === c || i.bdesign || i.back || i.grp || i.lock) continue; const x = i.x + i.w / 2, y = i.y + i.h / 2; if (!t.list.includes(i) && !(x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h)) continue;
      move(i); if (i.cell) move(i.cell); if (i.size) i.size *= z; if (i.border) i.border *= z;
    }
  }
  /* covers of whole pages are remembered, so another layout of the sheet gets them too */
  const which = (sp, t) => t.grp ? '' : ['L', 'R', 'F'].find(k => { const p = page(sp, k); return p && p.list.length === t.list.length && p.list.every(i => t.list.includes(i)); }) || '';
  function keep(sp, t) {
    const k = which(sp, t); if (!k) return; const p = photos(t.list).find(i => !i.mask);
    const o = sp.covers && sp.covers.d === sp.design && k !== 'F' ? sp.covers.on : {}; delete o.F;
    sp.covers = { d: sp.design, on: { ...o, [k]: { cv: t.cover ? { ...t.cover.cv } : null, sw: p ? (p.border || 0) / S.size.H : 0, sc: p && p.borderColor } } }; if (!t.cover) delete sp.covers.on[k];
  }
  function again(sp) {
    if (!sp.covers) return; if (sp.covers.d !== sp.design) { delete sp.covers; return; }
    for (const [k, v] of Object.entries(sp.covers.on)) { const t = page(sp, k); if (!t) continue; if (v.cv) set(sp, t, v.cv, true); if (v.sw) stroke(t, v.sw, v.sc); }
  }
  /* put a cover on, or change the one that is there */
  function set(sp, t, o = {}, quiet) {
    let c = t.cover;
    if (!c) {
      c = t.cover = { id: uid(), kind: 'block', rot: 0, shape: 'rect', deco: true, cov: t.list.map(i => i.id), cv: { ...DEF }, color: DEF.color, opacity: 1, ...(t.grp ? { grp: t.grp, user: true, box: !!t.list[0].box, ...(t.list[0].bset != null ? { bset: t.list[0].bset } : {}) } : {}) };
      const low = Math.max(0, Math.min(...t.list.map(i => sp.items.indexOf(i)))), bg = t.grp || t.list.length < 2 ? -1 : sp.items.reduce((m, i, k) => (i.bdesign || i.back) && k < low ? k : m, -1);
      sp.items.splice(bg < 0 ? low : bg + 1, 0, c);   // under the words of the page too
    }
    if (!t.grp) c.cov = t.list.map(i => i.id);
    Object.assign(c.cv, o); Object.assign(c, { color: c.cv.color, opacity: c.cv.opacity, shape: c.cv.shape }); const k = which(sp, t); if (k) room(sp, t, k); place(t); if (!quiet) keep(sp, t);
    if (!t.grp) sp.items = sp.items.filter(i => { const x = i.x + i.w / 2, y = i.y + i.h / 2; return !(i.back && i.h < S.size.H * .98 && (i.w <= S.size.W / 2 || c.w > S.size.W / 2) && x > c.x && x < c.x + c.w && y > c.y && y < c.y + c.h); });   // the cover that came with the sheet
    return c;
  }
  /* photo strokes: w = part of the sheet height, 0 = none */
  function stroke(t, w, color) { photos(t.list).forEach(i => { if (!i.mask) { i.border = w * S.size.H; if (color) i.borderColor = color; } }); }
  const strokeOf = t => { const p = photos(t.list).find(i => !i.mask); return p ? (p.border || 0) / S.size.H : 0; };
  /* after the boxes were changed by a setting */
  const sync = (sp, it) => { const c = it && it.grp && sp.items.find(i => i.grp === it.grp && i.cov); if (c) place({ grp: it.grp, cover: c, list: Frames.of(sp, it).filter(i => i !== c) }); };

  /* ---------- right panel ---------- */
  const COL = [['@light', 'Light'], ['@accent', 'Sheet colour'], ['@dark', 'Dark'], ['#ffffff', 'White'], ['#f7efe2', 'Cream'], ['#e4ead9', 'Sage'], ['#f8e3e1', 'Blush'], ['#dde9f1', 'Sky'], ['#e9e1f5', 'Lilac'], ['#c2a274', 'Sand'], ['#b8893b', 'Gold'], ['#111111', 'Black']];
  const rng = (k, v, min, max, step) => `<span class="rng"><input type="range" data-cvr="${k}" min="${min}" max="${max}" step="${step}" value="${r3(v)}"></span>`;
  let area = 'R';
  function panel(sp) {
    const it = selItem(), none = !it && !multiItems().length, t = none ? page(sp, area) : target(sp); if (!t && !none) return '';
    const c = t && t.cover, v = c ? c.cv : DEF, H = S.size.H, sw = t ? strokeOf(t) : 0, sc = t && photos(t.list)[0], cols = [...COL, ...Color.swatches(sp.ids.filter(id => S.photos[id]).map(id => S.photos[id].hist), 4).map(x => [x, x])];
    const chip = (attr, on) => `<div class="swatches">${cols.map(([k, n]) => `<span class="sw${on === k ? ' on' : ''}" ${attr}="${k}" title="${n}" style="background:${Render.col(k, sp)}"></span>`).join('')}<input type="color" ${attr}in value="${/^#[0-9a-f]{6}$/i.test(Render.col(on, sp)) ? Render.col(on, sp) : '#ffffff'}"></div>`;
    return `<details class="card cvbox" id="cvBox"${S.cvOpen === false ? '' : ' open'}><summary><b>${L('Photos hinde cover + stroke', 'Cover behind photos + stroke')}</b></summary>
      ${none ? `<div class="seg">${[['L', 'Left page'], ['R', 'Right page'], ['F', 'Full sheet']].map(([k, n]) => `<button class="small${area === k ? ' on' : ''}" data-cva="${k}">${n}</button>`).join('')}</div>` : ''}
      ${it && it.kind === 'photo' && !it.grp && !multiItems().length ? `<div class="seg">${[['page', L('Ee page', 'This page')], ['F', L('Full sheet', 'Full sheet')], ['one', L('Ee photo', 'This photo')]].map(([k, n]) => `<button class="small${one === k ? ' on' : ''}" data-cvo="${k}">${n}</button>`).join('')}</div>` : ''}
      ${!t ? `<p class="hint">${L('Ee page-alli photo box illa.', 'There are no photo boxes on this page.')}</p>` : `
      <p class="hint">${c ? L('Cover colour:', 'Cover colour:') : L('Colour click maadi, boxes hinde cover barutte.', 'Click a colour to put a cover behind the boxes.')}</p>${chip('data-cvc', c ? v.color : '')}
      ${c ? `${row(L('Cover size', 'Cover size'), rng('pad', v.pad, 0, .14, .002))}${row('Opacity', rng('opacity', v.opacity, .1, 1, .05))}
      ${row(L('Cover line (ade colour)', 'Cover line (same colour)'), rng('line', v.line, 0, .02, .001))}${v.line ? row(L('Line dooara', 'Line distance'), rng('gap', v.gap, .002, .04, .001)) : ''}
      <div class="seg"><button class="small${v.shape === 'rect' ? ' on' : ''}" data-cvs="rect">${L('Square corner', 'Square corners')}</button><button class="small${v.shape === 'round' ? ' on' : ''}" data-cvs="round">${L('Round corner', 'Round corners')}</button></div>
      <div class="btnrow"><button data-cvx="off" class="danger">✕ ${L('Cover tegi', 'Remove cover')}</button></div>` : ''}
      <h3>${L('Photo stroke', 'Photo stroke')}</h3>
      <div class="btnrow"><button data-cvx="same"${c ? '' : ' disabled'}>${L('Cover colour stroke', 'Stroke in the cover colour')}</button><button data-cvx="nostroke">${L('Stroke illa', 'No stroke')}</button></div>
      ${row(L('Stroke dappa', 'Stroke width'), rng('sw', sw, 0, .03, .001))}${sw ? chip('data-cvb', sc && sc.borderColor) : ''}`}</details>`;
  }
  const now = () => { const sp = curSp(); return !sp ? null : !selItem() && !multiItems().length ? page(sp, area) : target(sp); };
  const done = () => { drawSheet(curSp()); drawOverlay(); renderProps(); };
  function color(k, live) { const sp = curSp(), t = now(); if (!t) return; snap(!live); const old = t.cover && t.cover.color; set(sp, t, { color: k }); if (old) photos(t.list).forEach(i => { if (i.border && i.borderColor === old) i.borderColor = k; }); live ? drawSheet(sp) : done(); }   // strokes in the cover colour follow it
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-cvc],[data-cvb],[data-cvs],[data-cvx],[data-cva],[data-cvo]'); if (!b) return; const d = b.dataset, sp = curSp();
    if (d.cvo) { one = d.cvo; return renderProps(); }
    if (d.cva) { area = d.cva; return renderProps(); }
    const t = now(); if (!t) return;
    if (d.cvc) return color(d.cvc);
    snap(true);
    if (d.cvb) stroke(t, strokeOf(t) || .006, d.cvb);
    if (d.cvs && t.cover) set(sp, t, { shape: d.cvs });
    if (d.cvx === 'same' && t.cover) stroke(t, strokeOf(t) || .006, t.cover.color);
    if (d.cvx === 'nostroke') stroke(t, 0);
    if (d.cvx === 'off' && t.cover) { sp.items = sp.items.filter(i => i !== t.cover); if (S.sel === t.cover.id) S.sel = t.list[0] ? t.list[0].id : null; }
    if (d.cvx === 'off') t.cover = null; keep(sp, t); done();
  });
  document.addEventListener('input', e => {
    const x = e.target; if (!x.matches) return;
    if (x.matches('[data-cvcin]')) return color(x.value, true);
    const t = now(), sp = curSp(); if (!t) return;
    if (x.matches('[data-cvbin]')) { snap(); stroke(t, strokeOf(t) || .006, x.value); return drawSheet(sp); }
    const k = x.dataset && x.dataset.cvr; if (!k) return; snap();
    if (k === 'sw') setTimeout(() => keep(sp, t)); if (k === 'sw') { const p = photos(t.list)[0]; stroke(t, +x.value, p && p.border ? null : t.cover ? t.cover.color : '#ffffff'); } else if (t.cover) set(sp, t, { [k]: +x.value });
    drawSheet(sp);
  });
  document.addEventListener('change', e => { if (e.target.matches && e.target.matches('[data-cvcin],[data-cvbin],[data-cvr="line"],[data-cvr="sw"]')) renderProps(); });
  document.addEventListener('toggle', e => { if (e.target.id === 'cvBox') S.cvOpen = e.target.open; }, true);
  return { panel, again, set, target, stroke, sync, place, page };
})();
