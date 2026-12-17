/* Layout engine: fits photos into boxes so each keeps its own shape.
   A page is cut into a tree of side-by-side (H) and stacked (V) splits; the trees
   whose shape best fits the box win, so photos are barely cropped. */
const Engine = (() => {
  const MAX_IN_BOX = 7;

  function treesFor(ars) {
    const memo = new Map();
    function rec(l, r) {
      const key = l * 100 + r;
      if (memo.has(key)) return memo.get(key);
      let out;
      if (r - l === 1) out = [{ t: 'L', i: l, ar: ars[l] }];
      else {
        out = [];
        for (let s = l + 1; s < r; s++) {
          const A = rec(l, s), B = rec(s, r);
          for (const a of A) for (const b of B) {
            out.push({ t: 'H', a, b, ar: a.ar + b.ar });
            out.push({ t: 'V', a, b, ar: 1 / (1 / a.ar + 1 / b.ar) });
          }
        }
      }
      memo.set(key, out);
      return out;
    }
    return rec(0, ars.length);
  }

  function place(n, x, y, w, h, g, out) {
    if (n.t === 'L') { out.push({ i: n.i, x, y, w, h }); return; }
    if (n.t === 'H') {
      const aw = (w - g) * n.a.ar / n.ar;
      place(n.a, x, y, aw, h, g, out);
      place(n.b, x + aw + g, y, w - g - aw, h, g, out);
    } else {
      const ia = 1 / n.a.ar, ib = 1 / n.b.ar, ah = (h - g) * ia / (ia + ib);
      place(n.a, x, y, w, ah, g, out);
      place(n.b, x, y + ah + g, w, h - g - ah, g, out);
    }
  }

  // fit=true: a cell that would crop too much shows the whole photo instead
  function scoreCells(cells, ars, fit) {
    let sum = 0, mx = 0, amin = Infinity, amax = 0;
    for (const c of cells) {
      if (c.w <= 0.05 || c.h <= 0.05) return Infinity;
      let d = Math.abs(Math.log((c.w / c.h) / ars[c.i]));
      if (fit && d > 0.4) {
        const ar = ars[c.i], fw = Math.min(c.w, c.h * ar), fh = fw / ar;
        const empty = 1 - (fw * fh) / (c.w * c.h);
        if (0.55 * empty < d) {
          c.x += (c.w - fw) / 2; c.y += (c.h - fh) / 2; c.w = fw; c.h = fh;
          d = 0.55 * empty;
        }
      }
      sum += d; mx = Math.max(mx, d);
      const a = c.w * c.h; amin = Math.min(amin, a); amax = Math.max(amax, a);
    }
    return sum / cells.length + 0.6 * mx + 0.15 * Math.log(amax / amin);
  }

  function pageCands(ars, box, g, K, fit) {
    if (ars.length > MAX_IN_BOX) {
      // too many for one tree: two stacked halves
      const k = Math.ceil(ars.length / 2), h1 = (box.h - g) / 2;
      const A = pageCands(ars.slice(0, k), { ...box, h: h1 }, g, 1, fit)[0];
      const B = pageCands(ars.slice(k), { ...box, y: box.y + h1 + g, h: h1 }, g, 1, fit)[0];
      return [{ s: A.s + B.s, cells: [...A.cells, ...B.cells.map(c => ({ ...c, i: c.i + k }))] }];
    }
    const res = [];
    for (const t of treesFor(ars)) {
      const cells = [];
      place(t, box.x, box.y, box.w, box.h, g, cells);
      const s = scoreCells(cells, ars, fit);
      if (isFinite(s)) res.push({ s, cells });
    }
    res.sort((a, b) => a.s - b.s);
    return res.slice(0, K);
  }

  const withIds = (cells, list) => cells.map(c => ({ x: c.x, y: c.y, w: c.w, h: c.h, id: list[c.i].id }));

  /* Candidates for a two-page spread. L, R = page boxes, F = whole-spread box (or null). */
  function spreadCands(list, L, R, F, g, fit = true) {
    const n = list.length;
    if (!n) return [{ s: 0, cells: [] }];
    const ars = list.map(p => p.ar), out = [];
    const foldX = (L.x + L.w + R.x) / 2;
    if (F && n <= 3) for (const p of pageCands(ars, F, g, 12, fit)) {
      if (n > 1 && p.cells.some(c => c.x < foldX - 0.01 && c.x + c.w > foldX + 0.01)) continue;
      out.push({ s: p.s + (n === 1 ? 0 : 0.35), cells: p.cells });
    }
    if (n === 1) for (const p of pageCands(ars, R, g, 1, fit)) out.push({ s: p.s + 0.25, cells: p.cells });
    for (let k = 1; k < n; k++) {
      if (k > 9 || n - k > 9) continue;
      const A = pageCands(ars.slice(0, k), L, g, 3, fit);
      const B = pageCands(ars.slice(k), R, g, 3, fit);
      for (const a of A) for (const b of B)
        out.push({ s: a.s + b.s + 0.15 * Math.abs(2 * k - n), cells: [...a.cells, ...b.cells.map(c => ({ ...c, i: c.i + k }))] });
    }
    out.sort((a, b) => a.s - b.s);
    return out.slice(0, 16).map(o => ({ s: o.s, cells: withIds(o.cells, list) }));
  }

  function split(list, L, R, F, g, v = 0, fit = true) {
    const c = spreadCands(list, L, R, F, g, fit);
    return c[((v % c.length) + c.length) % c.length].cells;
  }

  function box(list, b, g, v = 0, fit = true) {
    if (!list.length) return [];
    const c = pageCands(list.map(p => p.ar), b, g, 8, fit);
    if (!c.length) return [];
    return withIds(c[((v % c.length) + c.length) % c.length].cells, list);
  }

  function variants(list, L, R, F, g) { return spreadCands(list, L, R, F, g).length; }

  /* Split the album order into spreads. per = 'auto' or a number. */
  function group(list, per, W, H) {
    const m = H * 0.03, g = H * 0.0125;
    const L = { x: m, y: m, w: W / 2 - 2 * m, h: H - 2 * m }, R = { ...L, x: W / 2 + m }, F = { x: m, y: m, w: W - 2 * m, h: H - 2 * m };
    const out = [];
    if (per !== 'auto') {
      for (let i = 0; i < list.length; i += +per) out.push(list.slice(i, i + +per));
      return out;
    }
    let i = 0;
    while (i < list.length) {
      const rem = list.length - i;
      if (rem <= 4) { out.push(list.slice(i)); break; }
      let best = null;
      for (let s = 2; s <= 6 && s <= rem; s++) {
        if (rem - s === 1) continue;
        const part = list.slice(i, i + s), cs = spreadCands(part, L, R, F, g);
        const sc = cs[0].s + 0.2 * Math.abs(s - 4);
        if (!best || sc < best.sc) best = { sc, part };
      }
      out.push(best.part);
      i += best.part.length;
    }
    return out;
  }

  /* Split the album order into exactly N sheets, photos shared out as evenly as possible.
     Where a sheet can take one more or one less, the cut goes where the two sheets lay out best. */
  function groupCount(list, N, W, H) {
    const n = list.length; N = Math.max(1, Math.min(N, n));
    const base = Math.floor(n / N), extra = n % N;
    const sizes = Array.from({ length: N }, (_, i) => base + (i < extra ? 1 : 0));
    // spread the bigger sheets through the album instead of all at the start
    if (extra && extra < N) { sizes.fill(base); for (let k = 0; k < extra; k++) sizes[Math.floor((k + .5) * N / extra)] += 1; }
    const m = H * 0.03, g = H * 0.0125;
    const L = { x: m, y: m, w: W / 2 - 2 * m, h: H - 2 * m }, R = { ...L, x: W / 2 + m }, F = { x: m, y: m, w: W - 2 * m, h: H - 2 * m };
    const cost = part => part.length > 12 ? 0 : spreadCands(part, L, R, F, g)[0].s;
    // small clean-up: move one photo across a cut when both sheets look better (sizes stay within ±1 of even)
    const starts = []; let at = 0; for (const z of sizes) { starts.push(at); at += z; }
    const seg = i => list.slice(starts[i], i + 1 < N ? starts[i + 1] : n);
    for (let i = 1; i < N; i++) {
      const a0 = seg(i - 1), b0 = seg(i);
      let best = cost(a0) + cost(b0), shift = 0;
      for (const d of [-1, 1]) {
        const na = a0.length + d, nb = b0.length - d;
        const lo = Math.max(1, extra ? base : base - 1), hi = base + 1;
        if (na < lo || nb < lo || na > hi || nb > hi) continue;
        const c = cost(list.slice(starts[i - 1], starts[i] + d)) + cost(list.slice(starts[i] + d, i + 1 < N ? starts[i + 1] : n));
        if (c < best - .05) { best = c; shift = d; }
      }
      starts[i] += shift;
    }
    return starts.map((s0, i) => list.slice(s0, i + 1 < N ? starts[i + 1] : n)).filter(x => x.length);
  }

  return { split, box, group, groupCount, variants };
})();
