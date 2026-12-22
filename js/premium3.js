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
    // sheets on the photo backdrops, and more drawn ones: the background is written out here
    ['Misty Garden', ['Misty Garden', 'pb_00', 'green', [], 'pk_el29', 0], 'w', '((w|(w/w))/(w|(w|x)))'],
    ['Palm Mist', ['Palm Mist', 'pb_02', 'green', [], 'pk_el23', 1], '((w/x)|((w|w)/w))', '(t|(w/x))'],
    ['Blue Berry', ['Blue Berry', 'pb_03', 'blue', [], 'pk_el46', 2, 1], '(t|(w/(w|x)))', '((w/w)|(w/(t|x)))'],
    ['Poppy Field', ['Poppy Field', 'pb_04', 'peach', [], 'pk_el17', 3, 1], '((w|(w/w))/(w|(x|w)))', '(t|(x/(t|t)))'],
    ['Moon Branch', ['Moon Branch', 'pb_05', 'grey', [], 'pk_el20', 4, 1], '((w/w)|(w/x))', '((w|(w/w))/(x|(w|w)))'],
    ['Sun Meadow', ['Sun Meadow', 'pb_06', 'green', [], 'pk_el41', 5, 1], '(t|(w/(t|(t|t))))', 'w'],
    ['Indigo Bloom', ['Indigo Bloom', 'pb_07', 'blue', [], 'pk_el24', 0, 1], '((w|w)/(w|x))', '((w|x)/(t|(w|w)))'],
    ['Olive Curve', ['Olive Curve', 'pb_09', 'green', ['pk_el53'], 'pk_el29', 1, 1], '(t|(w/(w|x)))', '(t|(x/(t|(w/w))))'],
    ['Red Hibiscus', ['Red Hibiscus', 'pb_10', 'pink', [], 'pk_el21', 2], '(t|((w|t)/(t|x)))', '(t|((w/t)|(t/t)))'],
    ['Soft Linen', ['Soft Linen', 'pb_11', 'beige', ['pk_el27', 'pk_el57'], 'pk_el14', 3], '(t|((t/t)|(w/t)))', '(t|((w|t)/(x|t)))'],
    ['Pebble Love', ['Pebble Love', 'pb_14', 'beige', [], 'pk_el23', 4, 1], 'w', '((w/t)|(t|(t/t)))'],
    ['Golden Sand', ['Golden Sand', 'pb_15', 'beige', ['pk_el60', 'pk_el19'], 'pk_el24', 5], '(t|(w/x))', '(t|((t|w)/(t|x)))'],
    ['Clay Paper', ['Clay Paper', 'pb_18', 'peach', [], 'pk_el17', 0, 1], '(t|((t|w)/(x|t)))', '(t|((w|t)/(x|t)))'],
    ['Flower Shadow', ['Flower Shadow', 'pb_19', 'grey', ['pk_el35'], 'pk_el20', 1], '(t|((w|w)/(t|(w/x))))', '((w/x)|((w|w)/w))'],
    ['Ginkgo Lace', ['Ginkgo Lace', 'pb_22', 'green', [], 'pk_el41', 2], '((w|x)/(w|(w|w)))', '(t|((w|w)/((w|w)/x)))'],
    ['Green Sunrise', ['Green Sunrise', 'pb_24', 'green', [], 'pk_el23', 3, 1], '(t|((w|w)/((w|t)/x)))', 'w'],
    ['Sage Wave', ['Sage Wave', 'pb_26', 'green', ['pk_el04'], 'pk_el29', 4, 1], '((w/x)|(w/(t|t)))', '(t|((w|t)/(t|x)))'],
    ['Little Leaf', ['Little Leaf', 'pb_27', 'green', [], 'pk_el41', 5], '((w|x)/(w|(w|t)))', '((w/x)|((t|t)/w))'],
    ['Daisy Autumn', ['Daisy Autumn', 'pb_29', 'peach', [], 'pk_el14', 0], '((w|x)/(w|(w|t)))', '(t|((w|w)/((t|w)/x)))'],
    ['Brown Fern', ['Brown Fern', 'pb_31', 'beige', [], 'pk_el24', 1, 1], '(t|((w|t)/(t|(w/x))))', '((w|x)/(w|(t|w)))'],
    ['Terracotta Arch', ['Terracotta Arch', 'pb_33', 'peach', ['pk_el50'], 'pk_el46', 2, 1], 'w', '(t|((w|t)/(t|(x/w))))'],
    ['Balloon Tree', ['Balloon Tree', 'pb_34', 'green', [], 'pk_el21', 3, 1], '((w/x)|(w/(t|t)))', '((w|x)/(t|(w|w)))'],
    ['Warm Clouds', ['Warm Clouds', 'pb_35', 'beige', ['pk_el45'], 'pk_el29', 4], '((w/w)|(w/(t|x)))', '((w|x)/(w|(t|t)))'],
    ['Magnolia', ['Magnolia', 'pb_36', 'green', [], 'pk_el23', 5, 1], '(t|((w|t)/(x|(w/w))))', '((w/w)|(w/(x|t)))'],
    ['Kraft Paper', ['Kraft Paper', 'pb_39', 'beige', ['pk_el05', 'pk_el54'], 'pk_el24', 0], '((w|x)/(w|(t|t)))', '(t|((w|t)/((w|w)/x)))'],
    ['Forest Mist', ['Forest Mist', 'pb_40', 'green', ['pk_el39'], 'pk_el20', 1], '(t|((w|x)/(t|(w/w))))', 'w'],
    ['Autumn Leaf', ['Autumn Leaf', 'pb_41', 'peach', [], 'pk_el17', 2, 1], '((w|w)/(w|(x|t)))', '((w/w)|(w/(x|t)))'],
    ['Palm Sand', ['Palm Sand', 'pb_43', 'beige', ['pk_el31'], 'pk_el14', 3], '((w/w)|(w/x))', '((w|w)/(t|(w|x)))'],
    ['Gold Twig', ['Gold Twig', 'pb_44', 'beige', [], 'pk_el24', 4], '(t|(w/x))', '(t|((t|w)/(t|(w/x))))'],
    ['Rose Water', ['Rose Water', 2, 'pink', ['pk_el52'], 'pk_el21', 5], '(t|((t|w)/(t|(x/w))))', '(t|(w/(w|x)))'],
    ['Mint Fern', ['Mint Fern', 17, 'green', [], 'pk_el41', 0], 'w', '(t|((t|w)/(x|(w/w))))'],
    ['Blush Leaves', ['Blush Leaves', 20, 'pink', ['pk_el63a', 'pk_el63b'], 'pk_el17', 1], '((w/w)|(w/x))', '(t|(x/(t|t)))'],
    ['Meadow Grass', ['Meadow Grass', 22, 'green', [], 'pk_el29', 2, 1], '((w/w)|(w/x))', '(t|((t|w)/(x|t)))'],
    ['Sky Fern', ['Sky Fern', 24, 'blue', [], 'pk_el46', 3], '(t|((t|w)/((w|w)/x)))', '((w|w)/(w|x))'],
    ['Berry Fern', ['Berry Fern', 25, 'pink', [], 'pk_el21', 4, 1], '(t|(x/(t|(w/w))))', '(t|((t/t)|((t|t)/x)))'],
    ['Mint Rings', ['Mint Rings', 39, 'green', ['pk_el47'], 'pk_el23', 5], '(t|((t|x)/(t|(t|t))))', 'w'],
    ['Lilac Ribbon', ['Lilac Ribbon', 48, 'lilac', ['pk_el45'], 'pk_el46', 0], '(t|((w|t)/(t|x)))', '(t|((t|w)/(t|x)))'],
    ['Peach Fern', ['Peach Fern', 28, 'peach', [], 'pk_el14', 1], '((w|x)/(w|(t|w)))', '(t|((w|t)/(x|t)))'],
    ['Blue Torn Paper', ['Blue Torn Paper', 57, 'blue', ['pk_el01'], 'pk_el20', 2], '(t|((t|w)/(t|x)))', '(t|((x|w)/(t|(w/w))))'],
    ['Sage Frame', ['Sage Frame', 78, 'green', ['pk_el55a', 'pk_el55b'], 'pk_el41', 3], '(t|((x|t)/(t|(t|t))))', '(t|((t|w)/(x|t)))'],
  ];
  const lookOf = l => Array.isArray(l) ? l : PM2_LOOKS[l], memo = new Map();
  const turn = (t, R) => { const o = []; (function go(n) { if (n.k) return; o.push(n); go(n.A); go(n.B); })(t); if (!o.length) return 0; const n = o[Math.floor(R() * o.length)]; n.H = !n.H; return .15; };
  /* the best way to put these photos in the two page trees: pages filled, nothing tiny, the highlighted photo biggest */
  function arrange(li, list, W, H, hero, v) {
    const key = JSON.stringify([li, list.map(p => [p.id, +p.ar.toFixed(3)]), W, H, hero, v]); if (memo.has(key)) return memo.get(key);
    const [, look, a, b] = LIST[li], gold = /Gold Frame/.test(lookOf(look)[0]), m = H * (gold ? .085 : .055), mid = H * .035, g = H * .012, half = W / 2, R = Smart.rnd(li * 977 + 13 + (v >> 2) * 101), base = [Tree3.parse(a), Tree3.parse(b)];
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
    const [, bd, tone, corner = [], line] = lookOf(look), c = PM2_INK[tone] || tone, half = W / 2, under = [], ph = [], top = [], D = Smart.deco;
    if (typeof bd === 'number') under.push(D({ asset: null, bd, bdesign: true, x: 0, y: 0, w: W, h: H }));
    else under.push(D({ asset: bd, cover: true, bdesign: true, x: 0, y: 0, w: half, h: H }), D({ asset: bd, cover: true, bdesign: true, flip: true, x: half, y: 0, w: half, h: H }));
    if (corner[0]) { Smart.element(under, corner[0], 0, 0, H * .3, false, false); Smart.element(under, corner[1] || corner[0], W, H, H * .3, true, true); }
    let ti = 0;
    for (const r of o.cs) {
      const x = q & 1 ? W - r.x - r.w : r.x, y = q & 2 ? H - r.y - r.h : r.y, e = { x, y, w: r.w, h: r.h };   // Layout ▶: turned round
      if (r.title) { if (lookOf(look)[6]) under.push({ id: uid(), kind: 'block', ...e, rot: 0, color: '#fffdf8', shape: 'rect', opacity: .82, fix: true });   // a bold background: light paper behind the words
        Smart.titleIn(e, { W, H, corner, line, c, words: Smart.WORDS[(li + ti++ * 5) % Smart.WORDS.length], under, top }); continue; }
      ph.push({ id: uid(), kind: 'photo', ...e, rot: 0, photo: r.id, px: .5, py: .5, zoom: 1, shape: 'rect', border: 0, borderColor: '#ffffff', shadow: H * .003, bw: false, fade: 0, blur: 0, opacity: 1, cell: { ...e } });
    }
    return { bg: '#ffffff', items: [...under, ...ph, ...top], exact: true };
  } }; });
})();
