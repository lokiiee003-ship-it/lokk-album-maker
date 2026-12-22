/* The 250 sheets of js/newsheets.js in the tool: designs (Designs tab), their backgrounds without photos and text
   (Background tab), and the elements and colour panels on them (Elements tab). */
const NewSheets = (() => {
  const { polys, brush, list } = window.NEW_SHEETS, near = v => Math.abs(v) < .004;
  const shape = n => n ? 'p:' + polys[n - 1] : 'rect';
  /* a picture keeps its shape when the album has another shape than the sheet: it stays at the edge it was drawn on */
  function whole(b, a, n) {
    const k = Math.min(b.w / a.w, b.h / a.h), w = a.w * k, h = a.h * k, on = (p, q) => near(p) ? 0 : near(1 - p - q) ? 1 : .5;
    return { x: b.x + (b.w - w) * on(n.nx, n.nw), y: b.y + (b.h - h) * on(n.ny, n.nh), w, h };
  }
  const el = ([e, nx, ny, nw, nh]) => ({ kind: 'art', asset: 'pk_el' + e, nx, ny, nw, nh, keep: true });
  const block = ([, nx, ny, nw, nh, color, pg]) => ({ kind: 'block', nx, ny, nw, nh, color, shape: shape(pg) });
  function sheet([nm, aspect, bg, I, E, T]) {
    const items = [...I.filter(i => i[0] === 'N').map(i => ({ ...block(i), bdesign: true })), ...E.map(el)];
    for (const i of I) if (i[0] === 'T') items.push(block(i)); else if (i[0] !== 'N') items.push({ kind: 'photo', nx: i[1], ny: i[2], nw: i[3], nh: i[4], shape: shape(i[6]), ...(i[0] === 'O' ? { line: .004, shade: .006 } : {}) });
    if (T) {
      const [a, b, nx, ny, nw, z, c, c2] = T; items.push({ kind: 'text', key: 'script', text: a, nx, nw, ny: ny + z * .055, z, color: c });
      if (z > .035) items.push({ kind: 'text', key: 'modern', text: b, nx, nw, ny: ny + z * 1.35, z: Math.max(z * .17, .009), color: c2 });
    }
    return { id: 'new-' + nm, name: 'New ' + nm, aspect, bg, items, isNew: true };
  }
  (window.SHEET_PACKS = window.SHEET_PACKS || []).push({ id: 'sh-new', name: '✨ New sheets', assets: {}, sheets: list.map(sheet) });

  /* a title of the design; words and look you changed stay when the sheet is made again */
  function title(ti, W, H, sp, t, k) {
    const cx = (ti.nx + ti.nw / 2) * W, tt = t.id + ':' + k, old = sp.items.find(i => i.tt === tt), it = makeText(ti.key, cx, 0, H, ti.text), room = ti.nw * W;
    Object.assign(it, { tt, color: ti.color, size: ti.z * H, ...(ti.key === 'modern' ? { weight: 400, spacing: .06, upper: false } : {}) });
    if (old) for (const p of ['text', 'font', 'color', 'weight', 'italic', 'spacing', 'upper', 'shadow', 'stroke', 'strokeColor']) it[p] = old[p];
    fitText(it); if (it.w > room) { it.size *= room / it.w; fitText(it); }
    it.x = cx - it.w / 2; it.y = ti.ny * H; return it;
  }

  /* ---------- backgrounds: base colour, panels and elements only ---------- */
  const backs = [], seen = new Set();
  const white = c => /^#f[c-f]f[c-f]f[c-f]$/i.test(c);
  /* on a background the leaves stand in the corners and the dividers at the top or bottom, so photos do not hide them */
  function corners(E, ar) {
    const free = [[0, 0], [1, 0], [0, 1], [1, 1]], mid = [0, 1], out = [];
    for (const [e, x, y, w, h] of [...E].sort((p, q) => q[3] * q[4] - p[3] * p[4])) {
      const cx = x + w / 2, cy = y + h / 2, r = w * ar / h;
      if (r > 3) { if (!mid.length) continue; const v = mid.splice(mid.length > 1 && cy > .5 ? 1 : 0, 1)[0]; out.push(el([e, .5 - w / 2, v ? 1 - h : 0, w, h])); continue; }
      if (!free.length) continue;
      const k = free.map((c, i) => [Math.hypot((cx - c[0]) * 2, cy - c[1]), i]).sort((p, q) => p[0] - q[0])[0][1], [u, v] = free.splice(k, 1)[0], hh = Math.min(.42, Math.max(h, .3), .2 * ar / r), ww = hh * r / ar;
      out.push(el([e, u ? 1 - ww : 0, v ? 1 - hh : 0, ww, hh]));
    }
    return out;
  }
  for (const [nm, ar, bg, I, E] of list) {
    const edge = i => i[1] < .01 || i[2] < .01 || i[1] + i[3] > .99 || i[2] + i[4] > .99, P = I.filter(i => i[0] === 'N' && !(white(i[5]) && !white(bg)) && i[3] * i[4] > (i[2] < .01 && i[2] + i[4] > .99 ? .01 : edge(i) ? .1 : .25));   // no small loose boxes, no white holes
    let c = 0; const half = [0, 0]; for (let a = 0; a < 40; a++) for (let b = 0; b < 16; b++) { const x = (a + .5) / 40, y = (b + .5) / 16, t = P.filter(i => x > i[1] && x < i[1] + i[3] && y > i[2] && y < i[2] + i[4]).pop(); if (!white(t ? t[5] : bg)) { c++; half[a < 20 ? 0 : 1]++; } }
    if (c < 640 * .3) continue;   // nearly plain white
    const key = bg + P.map(i => i.slice(1, 6).map(v => typeof v === 'number' ? Math.round(v * 20) : v).join()).join('|'); if (seen.has(key)) continue; seen.add(key);
    backs.push({ name: 'New ' + nm, L: half[0] > 160, R: half[1] > 160, F: true, items: [{ kind: 'block', nx: 0, ny: 0, nw: 1, nh: 1, color: bg, shape: 'rect' }, ...P.map(block), ...corners(E, ar)] });
  }
  /* the layers of background n for an area: F = whole sheet, L / R = that page of it */
  function layers(n, a) {
    const s = a === 'F' ? 1 : 2, o = a === 'R' ? .5 : 0, out = [];
    for (const i of backs[n].items) {
      let { nx, nw } = i;
      if (a !== 'F') {
        if (i.kind === 'art') { if ((nx + nw / 2 >= .5) !== (a === 'R')) continue; nx = Math.min(Math.max(nx, o), o + .5 - Math.min(nw, .5)); nw = Math.min(nw, .5); }
        else { const x0 = Math.max(nx, o), x1 = Math.min(nx + nw, o + .5); if (x1 - x0 < .004) continue; if (i.shape !== 'rect' && x1 - x0 < nw - .004) continue; nx = x0; nw = x1 - x0; }
      }
      out.push({ ...i, nx: (nx - o) * s, nw: nw * s });
    }
    return out;
  }
  const item = (i, bdrop) => ({ id: uid(), kind: i.kind, ...(i.kind === 'art' ? { asset: i.asset, tint: null, flip: false } : { color: i.color, shape: i.shape }), sub: { nx: i.nx, ny: i.ny, nw: i.nw, nh: i.nh }, x: 0, y: 0, w: 1, h: 1, rot: 0, opacity: 1, user: true, fix: true, bdrop });
  function place(i, r) {   // a layer of a background goes to its place in the area
    const n = i.sub, b = { x: r.x + n.nx * r.w, y: r.y + n.ny * r.h, w: n.nw * r.w, h: n.nh * r.h }, a = i.kind === 'art' && S.assets.get(i.asset); return a ? whole(b, a, n) : b;
  }
  const make = (n, a) => layers(n, a).filter(i => i.kind !== 'art' || S.assets.has(i.asset)).map(i => { const it = item(i, a); return Object.assign(it, place(it, Backdrop.area(a))); });
  function card(n, a) {
    const r = Backdrop.area(a), its = make(n, a).map(i => ({ ...i, x: i.x - r.x }));
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${r.w} ${r.h}">${its.map(i => Render.svgItem({ sid: 'bk', accent: '#888888', items: [] }, i, 'bk' + n + a)).join('')}</svg>`;
  }

  /* ---------- elements of the sheets ---------- */
  const used = new Map(); list.forEach(s => s[4].forEach(e => used.set('pk_el' + e[0], (used.get('pk_el' + e[0]) || 0) + 1)));
  function panels() {   // colour panels and brush papers, as pictures that stretch to any size
    const cols = [], rgb = c => [1, 3, 5].map(k => parseInt(c.substr(k, 2), 16)), svg = (w, h, d, c) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" preserveAspectRatio="none"><path d="${d}" fill="${c}"/></svg>`);
    for (const s of list) for (const i of s[3]) if ((i[0] === 'N' || i[0] === 'T') && /^#[0-9a-f]{6}$/i.test(i[5])) { const v = rgb(i[5]); if (Math.min(...v) < 250 && cols.every(c => Math.hypot(...rgb(c).map((q, k) => q - v[k])) > 30)) cols.push(i[5]); }
    const add = (id, name, w, h, d, c) => S.assets.set(id, { id, name, kind: 'panel', group: 'own', sheet: true, w, h, url: svg(w, h, d, c) });
    cols.forEach((c, k) => add('np' + k, 'Colour panel ' + c, 1200, 800, 'M0 0H1200V800H0Z', c));
    brush.forEach(([pg, ar], k) => { const h = 1000, w = Math.round(h * ar), d = Render.shapePath('p:' + polys[pg - 1], w, h); ['#ffffff', '#f3e4d8', '#dfe7dc'].forEach((c, j) => add(`nb${k}_${j}`, 'Brush paper ' + ['white', 'cream', 'sage'][j], w, h, d, c)); });
  }
  const isUsed = a => !!a.sheet || used.has(a.id);
  return { whole, title, backs, make, place, card, panels, isUsed };
})();
