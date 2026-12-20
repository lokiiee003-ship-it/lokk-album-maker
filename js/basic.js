/* Basic designs: simple page grids with a theme (paper colour, frame, band). They take any number of photos and join the others in DESIGNS.
   lay: grid (two columns) · rows (stacked) · lead (one big, small ones below) · side (one big, small ones beside) · one (as few, as big as possible) */
(() => {
  const T = {
    clean2:     ['Clean', { lay: 'grid', bg: '#ffffff', m: .06, g: .03, n: 8 }],
    gridclean:  ['Grid Clean', { lay: 'grid', bg: '#ffffff', m: .05, g: .012, line: '#2b2f36', n: 12 }],
    quad:       ['Quad Grid', { lay: 'grid', bg: '#ffffff', m: .08, g: .008, line: '#2b2f36', n: 8 }],
    minimal:    ['Minimal', { lay: 'one', bg: '#ffffff', m: .13, g: .04, line: '#2b2f36', n: 2 }],
    magazine:   ['Magazine', { lay: 'lead', bg: '#ffffff', m: .07, g: .025, band: ['#0b2545', .36, .13], n: 6 }],
    editorial:  ['Editorial', { lay: 'lead', bg: '#ffffff', m: .12, g: .025, band: ['#0b2545', .36, .13], n: 10, low: 2 }],
    photobook:  ['Photobook', { lay: 'rows', bg: '#f5ecdc', m: .11, g: .04, n: 4 }],
    classic:    ['Classic', { lay: 'rows', bg: '#0d1b33', m: .11, g: .04, line: '#d0a24c', n: 4 }],
    portrait:   ['Portrait', { lay: 'one', bg: '#f5ecdc', m: .1, g: .04, n: 2 }],
    landscape:  ['Landscape', { lay: 'one', bg: '#ffffff', m: .05, g: .025, n: 2 }],
    duo:        ['Duo', { lay: 'rows', bg: '#e6ebf1', m: .12, g: .05, n: 4 }],
    fullpage:   ['Full-Bleed', { lay: 'one', bg: '#1d232b', m: 0, g: .006, n: 2 }],
    travel:     ['Travel', { lay: 'lead', bg: '#e6f0fa', m: .08, g: .025, n: 10, low: 2 }],
    elegant:    ['Elegant', { lay: 'rows', bg: '#fdeef0', m: .12, g: .045, line: '#b8923a', n: 4 }],
    annivers:   ['Anniversary', { lay: 'rows', bg: '#fae6e6', m: .12, g: .045, line: '#b23a48', n: 4 }],
    babysoft:   ['Baby Soft', { lay: 'grid', bg: '#e6f1fc', m: .08, g: .04, shape: 'round', n: 8 }],
    rounded:    ['Rounded Cards', { lay: 'rows', bg: '#e3f4ea', m: .08, g: .04, shape: 'round', n: 6 }],
    pastel:     ['Soft Pastel', { lay: 'grid', bg: '#f0eaf8', m: .08, g: .035, shape: 'round', n: 12 }],
    festival:   ['Festival', { lay: 'grid', bg: '#fff1d2', m: .08, g: .035, band: ['#cc8a14', .34, .13], n: 8 }],
    poster:     ['Bold Poster', { lay: 'one', bg: '#1e1226', m: .09, g: .03, band: ['#c98bd0', .38, .15], n: 2 }],
    corporate:  ['Corporate', { lay: 'grid', bg: '#e6ebf1', m: .08, g: .012, line: '#33445c', band: ['#4a5f7c', .34, .14], n: 8 }],
    collage2:   ['Collage', { lay: 'grid', bg: '#232c37', m: .02, g: .006, n: 16 }],
    scrapbook:  ['Scrapbook', { lay: 'grid', bg: '#c9a878', m: .09, g: .045, mat: '#ffffff', shadow: .006, n: 8 }],
    idsheet:    ['ID Sheet', { lay: 'grid', bg: '#ffffff', m: .07, g: .014, line: '#14304f', n: 16 }],
    vintage:    ['Vintage', { lay: 'grid', bg: '#f1e7d8', m: .08, g: .045, line: '#e0cfb4', n: 8 }],
    monobw:     ['Mono B&W', { lay: 'rows', bg: '#ffffff', m: .12, g: .03, line: '#14304f', bw: true, n: 4 }],
    monogrid:   ['Mono Grid', { lay: 'grid', bg: '#ffffff', m: .05, g: .01, line: '#2b2f36', bw: true, n: 12 }],
    vibrant:    ['Vibrant', { lay: 'rows', bg: '#dfe8fb', m: .09, g: .045, n: 6 }],
    royal:      ['Royal', { lay: 'side', bg: '#4a1020', m: .08, g: .03, line: '#d8b25c', n: 8 }],
    haldi:      ['Haldi', { lay: 'side', bg: '#ffe08a', m: .08, g: .03, mat: '#ffffff', n: 8 }],
    mehendi:    ['Mehendi', { lay: 'lead', bg: '#dfe8cf', m: .08, g: .03, mat: '#ffffff', n: 8 }],
    night:      ['Night', { lay: 'side', bg: '#111114', m: .06, g: .02, n: 8 }],
  };
  const grid = (n, b, g, cols) => {   // n cells; a short last row is stretched to the full width
    const out = [], rows = Math.ceil(n / cols), h = (b.h - g * (rows - 1)) / rows;
    for (let r = 0, i = 0; r < rows; r++) { const c = Math.min(cols, n - i), w = (b.w - g * (c - 1)) / c; for (let k = 0; k < c; k++, i++) out.push({ x: b.x + k * (w + g), y: b.y + r * (h + g), w, h }); }
    return out;
  };
  const most = (n, b) => Math.max(1, Math.min(n, Math.round(Math.sqrt(n * b.w / b.h / 1.15))));   // columns that keep cells near a normal photo shape
  function page(n, b, g, t, tall) {   // tall = mostly upright photos: side by side, so that heads are not cut
    if (!n) return []; if (n === 1) return [{ ...b }];
    if (tall && n <= 3 && b.w > b.h && !/lead|side/.test(t.lay)) return grid(n, b, g, n);
    if (t.lay === 'rows') return n <= 3 ? grid(n, b, g, 1) : grid(n, b, g, n > 8 ? 3 : 2);
    if (t.lay === 'lead') { const k = n - 1, cols = k <= 3 ? k : t.low && k === 4 ? 2 : Math.min(4, Math.ceil(k / 2)), rows = Math.ceil(k / cols), h = b.h * (rows > 1 ? .54 : .62); return [{ ...b, h }, ...grid(k, { ...b, y: b.y + h + g, h: b.h - h - g }, g, cols)]; }
    if (t.lay === 'side') { const k = n - 1, w = b.w * .6; return [{ ...b, w }, ...grid(k, { ...b, x: b.x + w + g, w: b.w - w - g }, g, k > 4 ? 2 : 1)]; }
    if (t.lay === 'one' && n === 2) return grid(2, b, g, b.w > b.h ? 2 : 1);
    return grid(n, b, g, n <= 4 ? 2 : most(n, b));
  }
  for (const [k, [name, t]] of Object.entries(T)) DESIGNS[k] = { name, basic: t.n, build({ list, W, H, v }) {
    const items = [], m = H * t.m, g = H * t.g, pw = W / 2, n = list.length;
    if (t.band) items.push({ id: uid(), kind: 'block', x: 0, y: H * t.band[1], w: W, h: H * t.band[2], rot: 0, color: t.band[0], shape: 'rect', opacity: 1 });
    const L = { x: m, y: m, w: pw - (m ? 2 * m : g / 2), h: H - 2 * m }, R = { ...L, x: m ? pw + m : pw + g / 2 }, put = c => items.push({ id: uid(), kind: 'photo', x: c.x, y: c.y, w: c.w, h: c.h, rot: 0, photo: c.id, px: .5, py: .4, zoom: 1,
      shape: t.shape || 'rect', border: t.mat ? H * .016 : t.line ? H * .004 : 0, borderColor: t.mat || t.line || '#ffffff', shadow: H * (t.shadow || 0), bw: !!t.bw, fade: 0, blur: 0, opacity: 1 });
    if (n === 1) { put({ x: m, y: m, w: W - 2 * m, h: H - 2 * m, id: list[0].id }); return { bg: t.bg, items }; }
    const q = v % 3;   // Layout ▶: as drawn, the other way round, then cells that follow the photo shapes
    if ((q === 2 || q === -2) && n <= 18) { Engine.split(list, L, R, null, g, Math.floor(Math.abs(v) / 3)).forEach(put); return { bg: t.bg, items }; }
    const tall = list.reduce((s, p) => s + Math.log(p.ar), 0) < 0, a = q ? Math.floor(n / 2) : Math.ceil(n / 2), A = page(a, L, g, t, tall), B = page(n - a, R, g, t, tall);
    if (q && t.lay === 'side') for (const [c, b] of [[A, L], [B, R]]) c.forEach(x => { x.x = 2 * b.x + b.w - x.x - x.w; });
    if (q && t.lay === 'lead') for (const [c, b] of [[A, L], [B, R]]) c.forEach(x => { x.y = 2 * b.y + b.h - x.y - x.h; });
    const cells = [...A, ...B], left = [...list];   // wide photos into wide cells, so that less is cut
    cells.map((c, i) => ({ c, i })).sort((x, y) => y.c.w * y.c.h - x.c.w * x.c.h).forEach(({ c }) => { let b = 0, d = 1e9; left.forEach((p, j) => { const e = Math.abs(Math.log(c.w / c.h / p.ar)) + j * .01; if (e < d) { d = e; b = j; } }); c.id = left.splice(b, 1)[0].id; });
    cells.forEach(put); return { bg: t.bg, items };
  } };
})();

/* Cards in the Designs tab: every basic design with your photos in it (grey places when there are none). */
const Basic = (() => {
  const temp = (k, ids) => { const sp = { sid: 'bd_' + k, ids: [...ids], design: k, v: 0, accent: ids.length ? autoAccent(ids) : S.theme, bg: '#ffffff', items: [] }; build(sp, 0); return Render.svgSpread(sp, S.size.W, S.size.H); };
  const keys = () => Object.keys(DESIGNS).filter(k => k !== 'blank').sort((a, b) => !!DESIGNS[b].basic - !!DESIGNS[a].basic);
  function panel() {
    const sp = curSp(), V = Sheets.shown();
    return (V.pick ? `<div class="picked"><b>✓ ${V.ids.length} photos</b> — ${L('design click maadidre ee photos jothe hosa sheet barutte.', 'click a design to make a new sheet with these photos.')}</div>` : `<p class="hint">${L('Click = ee sheet-ge aa design. Bere layout beku andre sheet mele "Layout ▶".', 'Click to use a design on this sheet. For another arrangement use "Layout ▶" above the sheet.')}</p>`) +
      `<div class="bcards">${keys().map(k => `<button class="bcard${sp && !V.pick && sp.design === k ? ' on' : ''}" data-basic="${k}"><span class="ipv" data-bp="${k}" style="aspect-ratio:${S.size.W}/${S.size.H}"></span><span>${DESIGNS[k].name}</span></button>`).join('')}</div>
      <div class="btnrow"><button data-basic="blank">${L('Khaali sheet', 'Blank sheet')}</button></div>`;
  }
  function apply(k) {
    const V = Sheets.shown(); let sp = curSp(); snap(true);
    if (V.pick || !sp) { const at = sp ? S.spreads.indexOf(sp) + 1 : 0, ids = V.pick ? V.ids : []; sp = { sid: uid(), ids: [...ids], design: k, v: 0, accent: ids.length ? autoAccent(ids) : S.theme, bg: '#ffffff', items: [] }; S.spreads.splice(at, 0, sp); S.pick.clear(); if (ids.length) S.tab = 'elements'; }
    sp.design = k; sp.v = 0; delete sp.pages; if (!freeIds(sp).length) sp.items = sp.items.filter(i => i.user);
    build(sp); Assist.hide(); S.cur = sp.sid; S.sel = null; S.multi = []; renderAll();
    const el = main.querySelector(`.sheet[data-sid="${sp.sid}"]`); if (el) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    toast(`"${DESIGNS[k].name}" ready`, 4000, true);
  }
  function bind(body) { const V = Sheets.shown(); body.querySelectorAll('[data-basic]').forEach(b => b.onclick = () => apply(b.dataset.basic)); if (body.querySelector('.bcards')) Sheets.lazy(body, '[data-bp]', el => temp(el.dataset.bp, V.ids)); }
  return { panel, bind, apply };
})();
