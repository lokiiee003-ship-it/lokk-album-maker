/* Premium sheets, set three: every sheet has its own arrangement of boxes and its own background.
   A page is written as a tree: w = wide photo, t = upright photo, x = place for the words; (A|B) side by side, (A/B) stacked.
   Photos keep their own shape (no cut); with more or fewer photos the same tree gets or loses places. */
const Tree3 = (() => {
  const AR = { w: 1.5, t: 2 / 3 };
  function parse(s) {
    let i = 0; const node = () => { if (s[i] !== '(') return { k: s[i++] }; i++; const A = node(), H = s[i++] === '|', B = node(); i++; return { A, B, H }; }; return node();
  }
  const leaves = (n, o = []) => { if (n.k) o.push(n); else { leaves(n.A, o); leaves(n.B, o); } return o; }, clone = n => n.k ? { k: n.k } : { A: clone(n.A), B: clone(n.B), H: n.H };
  function solve(n, g) {   // height = a * width + b
    if (n.k) { n.a = 1 / n.ar; n.b = 0; return n; } const A = solve(n.A, g), B = solve(n.B, g);
    if (!n.H) { n.a = A.a + B.a; n.b = A.b + B.b + g; } else { const T = 1 / A.a + 1 / B.a; n.a = 1 / T; n.b = (A.b / A.a + B.b / B.a - g) / T; } return n;
  }
  function put(n, x, y, w, g, o) {
    const h = n.a * w + n.b; if (n.k) { o.push({ x, y, w, h, l: n }); return o; }
    if (!n.H) { put(n.A, x, y, w, g, o); put(n.B, x, y + n.A.a * w + n.A.b + g, w, g, o); } else { const wa = (h - n.A.b) / n.A.a; put(n.A, x, y, wa, g, o); put(n.B, x + wa + g, y, w - wa - g, g, o); } return o;
  }
  /* places of one page; null when it can not be done */
  function fit(t, box, g) {
    const x = leaves(t).find(l => l.k === 'x'); let w = box.w;
    if (x) {
      const at = r => { x.ar = 1 / r; solve(t, g); return t.a * box.w + t.b; }; let lo = .1, hi = 8; if (at(lo) > box.h || at(hi) < box.h) return null;
      for (let i = 0; i < 20; i++) { const m = Math.sqrt(lo * hi); if (at(m) > box.h) hi = m; else lo = m; } at(lo);
    } else { solve(t, g); if (t.a * w + t.b > box.h) w = (box.h - t.b) / t.a; }
    if (!(w > 0)) return null; const h = t.a * w + t.b, c = put(t, box.x + (box.w - w) / 2, box.y + (box.h - h) / 2, w, g, []); return c.some(o => !(o.w > .4 && o.h > .4)) ? null : c;
  }
  /* one place more / less */
  function more(t, R) { const l = leaves(t).filter(n => n.k !== 'x'), n = l[Math.floor(R() * l.length)], k = n.k; delete n.k; n.A = { k }; n.B = { k }; n.H = k === 't' ? R() < .8 : R() < .4; return t; }
  function less(t, R) {
    const o = []; (function go(n) { if (n.k) return; for (const [a, b] of [['A', 'B'], ['B', 'A']]) if (n[a].k && n[a].k !== 'x' && leaves(n[b]).some(l => l.k !== 'x')) o.push([n, b]); go(n.A); go(n.B); })(t); if (!o.length) return null;
    const [n, b] = o[Math.floor(R() * o.length)], s = n[b]; delete n.k; if (s.k) { delete n.A; delete n.B; delete n.H; n.k = s.k; } else { n.H = s.H; const { A, B } = s; n.A = A; n.B = B; } return t;
  }
  return { AR, parse, leaves, clone, solve, fit, more, less };
})();

if (typeof DESIGNS !== 'undefined') (() => {
  // [name, look (number in PM2_LOOKS: background, ink, flowers), left page, right page]
  const LIST = [
    ['Sunlit Window', 4, '((w/w)|t)', '(((w|x)/w)|t)'],
    ['Blue Sky', 26, '(((t|w)/x)|(t/t))', 'w'],
    ['Rose Garden', 16, '(((w|w)/w)|t)', '(((t/t)|t)|(x/w))'],
    ['Olive Leaves', 36, '((t|w)/((w|w)|w))', '((t|(w|t))/(w|x))'],
    ['Royal Marble', 11, '((t|t)|(t/t))', '(((w|w)/w)|(x/w))'],
    ['Rainbow Boho', 41, '(t|(((w/w)|t)/x))', '((w|w)/(w|w))'],
    ['Mint Breeze', 28, '((w/x)|((w/w)/w))', '((w|w)/(t|(w|t)))'],
    ['Lemon Morning', 17, '(t|((t/t)|t))', '(((x/w)|(t/t))|t)'],
    ['Blush Gold', 51, '((t/t)|((x/w)|t))', '(((t|x)|t)/(w|w))'],
    ['Palm Resort', 19, '((w|(t|x))/(w|w))', '((w/w)|t)'],
    ['Peach Shadows', 62, 'w', '((x/(w|t))|(t/t))'],
    ['Lavender Field', 27, '(((t|t)|w)/(w|x))', '((t|w)/((w|w)|w))'],
    ['Golden Petals', 15, '(((w|x)/w)|t)', '((w/w)|(x/(t|t)))'],
    ['Green Waves', 57, '(((w|w)/w)|(x/w))', '((w|w)/(t|(w|t)))'],
    ['Pink Shadows', 32, '(t|(((w/w)|t)/x))', '(((w|w)/w)|t)'],
    ['Coffee Cream', 22, '(t|((t/t)|t))', '((w/x)|((w/w)/w))'],
    ['Emerald Silk', 7, '(((t/t)|t)|(x/w))', '((t|t)|(t/t))'],
    ['Desert Sun', 49, '(((x/w)|(t/t))|t)', '((w|w)/(w|w))'],
    ['White Marble Lines', 39, '(((t|w)/x)|(t/t))', '((t/t)|((x/w)|t))'],
    ['Rose Paper', 64, '((w/w)|t)', '((x/(w|t))|(t/t))'],
    ['Hanging Vines', 61, '(((t|t)|w)/(w|x))', 'w'],
    ['Peach Garden', 10, '((t|w)/((w|w)|w))', '((w|(t|x))/(w|w))'],
    ['Leaf Shade', 37, '(((w|x)/w)|t)', '((t|(w|t))/(w|x))'],
    ['Spring Corners', 13, '((w/w)|(x/(t|t)))', '(((t|x)|t)/(w|w))'],
  ];
  const memo = new Map();
  const turn = (t, R) => { const o = []; (function go(n) { if (n.k) return; o.push(n); go(n.A); go(n.B); })(t); if (!o.length) return 0; const n = o[Math.floor(R() * o.length)]; n.H = !n.H; return .15; };
  /* the best way to put these photos in the two page trees: pages filled, nothing tiny, the highlighted photo biggest */
  function arrange(li, list, W, H, hero, v) {
    const key = JSON.stringify([li, list.map(p => [p.id, +p.ar.toFixed(3)]), W, H, hero, v]); if (memo.has(key)) return memo.get(key);
    const [, look, a, b] = LIST[li], gold = /Gold Frame/.test(PM2_LOOKS[look][0]), m = H * (gold ? .085 : .055), mid = H * .035, g = H * .012, half = W / 2, R = Smart.rnd(li * 977 + 13 + (v >> 2) * 101), base = [Tree3.parse(a), Tree3.parse(b)];
    const box = [{ x: m, y: m, w: half - m - mid, h: H - 2 * m }, { x: half + mid, y: m, w: half - m - mid, h: H - 2 * m }], n = list.length, k0 = base.map(t => Tree3.leaves(t).filter(l => l.k !== 'x').length), k = k0[0] + k0[1], empty = list.every(p => p.id == null);
    let best = null; if (n < 2) return null;
    for (let q = 0; q < (empty ? 1 : 520); q++) {
      const T = base.map(Tree3.clone), c = [...k0]; let ok = true;
      for (let d = k; d < n; d++) { const s = c[0] / k0[0] < c[1] / k0[1] || (c[0] / k0[0] === c[1] / k0[1] && R() < .5) ? 0 : 1; Tree3.more(T[s], R); c[s]++; }
      for (let d = k; d > n && ok; d--) { const s = c[0] >= c[1] ? 0 : 1; ok = c[s] > 1 && !!Tree3.less(T[s], R); c[s]--; } if (!ok) continue;
      const bent = q > 200 && q % 2 ? turn(T[Math.floor(R() * 2)], R) : 0;   // photos of other shapes than the places: one part of the tree is turned
      const ls = T.map(t => Tree3.leaves(t).filter(l => l.k !== 'x')), pages = [list.slice(0, c[0]), list.slice(c[0])]; let far = 0;
      if (empty) ls.flat().forEach((l, i) => { l.ar = Tree3.AR[l.k]; l.id = null; });
      else {   // wide photos to wide places, upright ones to upright places; photos stay on their page when they can
        if (q % 4 === 3) { const i = Math.floor(R() * c[0]), j = Math.floor(R() * c[1]); [pages[0][i], pages[1][j]] = [pages[1][j], pages[0][i]]; far = .06; }
        ls.forEach((L2, s) => { const left = pages[s].map(p => ({ p, r: R() })).sort((x, y) => x.r - y.r).map(x => x.p); L2.forEach(l => { let i = left.findIndex(p => (p.ar >= 1) === (l.k === 'w')); if (i < 0) i = 0; const p = left.splice(i, 1)[0]; l.ar = p.ar; l.id = p.id; }); });
      }
      const C = T.map((t, s) => Tree3.fit(t, box[s], g)); if (!C[0] || !C[1]) continue;
      const cs = [...C[0], ...C[1]], ph = cs.filter(o => o.l.k !== 'x'), ar = ph.map(o => o.w * o.h), mean = ar.reduce((x, y) => x + y, 0) / n, mx = Math.max(...ar), me = hero == null ? mx : ar[ph.findIndex(o => o.l.id === hero)] || mx;
      const cov = C.map((p, s) => p.reduce((x, o) => x + o.w * o.h, 0) / (box[s].w * box[s].h)), xa = cs.filter(o => o.l.k === 'x').reduce((x, o) => Math.max(x, o.w * o.h / (half * H)), 0);
      const s = (1 - Math.min(...cov)) * 3 + (2 - cov[0] - cov[1]) + Math.max(0, .45 - Math.min(...ar) / mean) * 4 + Math.max(0, xa - .3) * 5 + (1 - me / mx) * 9 + far + bent; if (!best || s < best.s) best = { s, cs, cov };
    }
    if (best) best.cs = best.cs.map(o => ({ x: o.x, y: o.y, w: o.w, h: o.h, id: o.l.id, title: o.l.k === 'x' }));
    if (memo.size > 300) memo.clear(); memo.set(key, best); return best;
  }
  LIST.forEach(([name, look], li) => { DESIGNS['pm3_' + name.toLowerCase().replace(/\W+/g, '')] = { name, basic: (LIST[li][2] + LIST[li][3]).replace(/[^wt]/g, '').length, premium: true, exact: true, build({ list, W, H, v = 0, hero = null, sp = null }) {
    const q = Math.abs(v), mine = sp && sp.items.some(i => i.user && i.kind === 'photo');
    const l = list.map(p => ({ id: p.id, ar: p.ar })), o = mine ? null : arrange(li, l, W, H, hero, q);
    if (!o || Math.min(...o.cov) < .5) return Smart.build({ list, W, H, v: q + li % 5, hero, sp, skin: look });   // one photo, or your own layout on a page
    const [, bd, tone, corner = [], line] = PM2_LOOKS[look], c = PM2_INK[tone] || tone, half = W / 2, under = [], ph = [], top = [], D = Smart.deco;
    if (typeof bd === 'number') under.push(D({ asset: null, bd, bdesign: true, x: 0, y: 0, w: W, h: H }));
    else under.push(D({ asset: bd, cover: true, bdesign: true, x: 0, y: 0, w: half, h: H }), D({ asset: bd, cover: true, bdesign: true, flip: true, x: half, y: 0, w: half, h: H }));
    if (corner[0]) { Smart.element(under, corner[0], 0, 0, H * .3, false, false); Smart.element(under, corner[1] || corner[0], W, H, H * .3, true, true); }
    let ti = 0;
    for (const r of o.cs) {
      const x = q & 1 ? W - r.x - r.w : r.x, y = q & 2 ? H - r.y - r.h : r.y, e = { x, y, w: r.w, h: r.h };   // Layout ▶: turned round
      if (r.title) { Smart.titleIn(e, { W, H, corner, line, c, words: Smart.WORDS[(li + ti++ * 5) % Smart.WORDS.length], under, top }); continue; }
      ph.push({ id: uid(), kind: 'photo', ...e, rot: 0, photo: r.id, px: .5, py: .5, zoom: 1, shape: 'rect', border: 0, borderColor: '#ffffff', shadow: H * .003, bw: false, fade: 0, blur: 0, opacity: 1, cell: { ...e } });
    }
    return { bg: '#ffffff', items: [...under, ...ph, ...top], exact: true };
  } }; });
})();
