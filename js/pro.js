/* Pro album: the way a sheet is made by hand in Photoshop. Photos go from paper edge to paper edge with one thin white
   gap, nothing crosses the middle fold, one photo is clearly the biggest, and space that is left is a flat colour block
   taken from the photos (never bare paper).
   How: a page is a tree of side-by-side / stacked places, whose height is exactly a*width + b. The shape of the colour
   block is then solved so that the page is filled exactly while every photo keeps its own shape. Without a block a
   page is used only when the photos fit it almost by themselves (at most TRIM of one side is trimmed, a hair at the edge). */
const Pro = (() => {
  const { rnd, tree, put } = Smart, TRIM = .03;
  const faces = id => S.photos[id] ? S.photos[id].faces || S.photos[id].fb || null : null;
  /* how good a photo is as the big one: clear, large faces of a few people; things and backs of heads come last */
  function worth(id) {
    const f = faces(id); if (!f) return null; if (!f.length) return .1;
    const big = Math.max(...f.map(x => x.b[3])), near = f.filter(x => x.b[3] > big * .5).length, edge = f.some(x => x.b[0] < .01 || x.b[0] + x.b[2] > .99) ? .25 : 0;
    return .3 + Math.min(1, big * 3) + (near <= 4 ? .3 : 0) - edge;
  }
  function solve(n, g) {   // height of a tree = a * width + b
    if (n.l) { n.a = 1 / n.l.ar; n.b = 0; return n; }
    const A = solve(n.A, g), B = solve(n.B, g);
    if (!n.H) { n.a = A.a + B.a; n.b = A.b + B.b + g; } else { const T = 1 / A.a + 1 / B.a; n.a = 1 / T; n.b = (A.b / A.a + B.b / B.a - g) / T; }
    return n;
  }
  /* good ways to fill one page; block = with a colour block */
  function page(list, box, g, R, block) {
    const n = list.length, area = box.w * box.h, T = box.w / box.h, res = [];
    if (!n) return block ? [{ s: 1, k: 1, c: [{ l: { block: 1 }, ...box }] }] : [];
    const tries = block ? (n < 2 ? 12 : n < 4 ? 160 : 420) : (n < 2 ? 1 : n < 4 ? 160 : 700);
    for (let q = 0; q < tries; q++) {
      const ls = list.map(p => ({ ar: p.ar, id: p.id, f: p.f })), bl = { ar: 1, block: 1 }; if (block) ls.push(bl);
      for (let i = ls.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [ls[i], ls[j]] = [ls[j], ls[i]]; }
      const t = tree(ls, T, R, g), at = r => { bl.ar = 1 / r; solve(t, g); return t.a * box.w + t.b; };
      let cut = 0, h = t.a * box.w + t.b;
      if (block) {
        let lo = .12, hi = 9; if (at(lo) > box.h || at(hi) < box.h) continue;
        for (let i = 0; i < 22; i++) { const m = Math.sqrt(lo * hi); if (at(m) > box.h) hi = m; else lo = m; }
        h = at(lo);
      } else { cut = Math.abs(1 - Math.min(h, box.h) / Math.max(h, box.h)); if (!(h > 0) || cut > TRIM) continue; }
      const c = []; put(t, box.x, box.y, box.w, g, c); if (c.some(o => !(o.w > .4 && o.h > .4))) continue;
      if (!block) { const z = box.h / h; c.forEach(o => { o.y = box.y + (o.y - box.y) * z; o.h *= z; }); }
      const ph = c.filter(o => !o.l.block), fr = ph.map(o => o.w * o.h / area), mean = fr.reduce((a, b) => a + b, 0) / n;
      let s = cut * 5 + Math.max(0, .5 - Math.min(...fr) / mean) * 7, k = 0;
      ph.forEach((o, i) => { if (o.l.f) s += Math.max(0, Math.min(.45, .05 + .035 * o.l.f) - fr[i]) * 1.4; });   // many people need room
      if (block) { const b = c.find(o => o.l.block), r = b.w / b.h; k = b.w * b.h / area; s += k * 1.3 + Math.max(0, k - .24) * 5 + (Math.min(b.w, b.h) < box.h * .17 ? .5 : 0) + (r > 4 || r < .28 ? .4 : 0); }
      const sig = c.map(o => (o.l.id ?? 'b') + ':' + Math.round(o.x) + ',' + Math.round(o.y)).sort().join(); if (res.some(x => x.sig === sig)) continue;
      if (res.length > 9 && s >= res[res.length - 1].s) continue;
      res.push({ s, k, c, sig }); res.sort((a, b) => a.s - b.s); if (res.length > 10) res.pop();
    }
    return res;
  }

  const memo = new Map();
  function plan(list, W, H, seed, o) {
    const key = JSON.stringify([list.map(p => [p.id, +p.ar.toFixed(3), p.f, p.g, +(p.t || 0).toFixed(2)]), W, H, seed, o]); if (memo.has(key)) return memo.get(key);
    const g = H * .006, half = W / 2, L = { x: 0, y: 0, w: half - g / 2, h: H }, Rb = { x: half + g / 2, y: 0, w: half - g / 2, h: H }, n = list.length, R = rnd(seed * 7919 + n * 31 + 7), out = [];
    const both = (l, b) => [...page(l, b, g, R, false), ...page(l, b, g, R, true)];
    if (o.side) both(list, o.side === 'L' ? L : Rb).forEach(p => out.push({ s: p.s, c: p.c }));
    else {
      const mid = n / 2, ks = []; for (let k = 0; k <= n; k++) if ((n < 2 || (k && k < n)) && (Math.abs(k - mid) <= 2 || ((k === 1 || k === n - 1) && n <= 7))) ks.push(k);
      const sets = ks.map(k => [list.slice(0, k), list.slice(k), k && k < n ? list[k].t || 0 : 0, Math.abs(k - mid) * .05]);   // t = a new moment starts here
      const big = list.find(p => p.id === o.hero); if (big && n > 3 && n < 11) { const rest = list.filter(p => p !== big), c = .2 + Math.max(0, 1.15 - (big.g ?? 1.2)) * 2; sets.push([[big], rest, 0, c], [rest, [big], 0, c]); }   // the best photo alone on a page
      for (const [l1, l2, jump, off] of sets) {
        const A = both(l1, L), B = both(l2, Rb);
        for (const a of A) for (const b of B) {
          let s = a.s + b.s + off - jump * .15 + (a.k && b.k ? .6 : 0) + (o.title && !a.k && !b.k ? .5 : 0); const c = [...a.c, ...b.c];
          let mx = 0, me = 0; c.forEach(q => { if (q.l.block) return; const z = q.w * q.h; if (z > mx) mx = z; if (q.l.id === o.hero) me = z; });
          if (o.hero != null) { if (n > 1) s += (1 - me / mx) * 1.1; if (n > 2 && n < 12) s += Math.max(0, .25 - me / (W * H)) * 9; } else if (n > 2 && n < 12) s += Math.max(0, .25 - mx / (W * H)) * 9;
          out.push({ s, c });
        }
      }
    }
    out.sort((a, b) => a.s - b.s); const seen = new Set(), r = [];
    for (const p of out) { if (r.length && p.s > out[0].s + .9) break; const k = p.c.map(c => (c.l.block ? 'B' : '') + [c.x, c.y, c.w, c.h].map(v => Math.round(v * 2)).join()).sort().join(' '); if (seen.has(k)) continue; seen.add(k); r.push(p); if (r.length > 23) break; }
    if (memo.size > 200) memo.clear(); memo.set(key, r); return r;
  }
  /* how much an arrangement looks like the photos of another sheet (0 - 1) */
  function same(c, sp) {
    const a = c.filter(o => !o.l.block), b = sp.items.filter(i => i.kind === 'photo' && i.cell); if (!b.length) return 0;
    return a.filter(o => b.some(i => Math.abs(i.x - o.x) + Math.abs(i.y - o.y) + Math.abs(i.w - o.w) + Math.abs(i.h - o.h) < 2)).length / Math.max(a.length, b.length);
  }

  const WORDS = [['Our Story', 'Moments we keep'], ['Blessed', 'A beautiful beginning'], ['Together', 'Family is everything'], ['Celebration', 'A day to remember'], ['With Love', 'Our special day'], ['Cherished', 'Every little moment'], ['Joy', 'Smiles all around'], ['Gratitude', 'Thankful and blessed']];
  const LEAF = ['pk_el53', 'pk_el47', 'pk_el04', 'pk_el39', 'pk_el45', 'pk_el52'];
  function build({ list, W, H, v = 0, idx = 0, hero = null, sp = null }) {
    const L = list.map((p, i) => { const f = faces(p.id), a = S.photos[p.id], b = i ? S.photos[list[i - 1].id] : null; return { id: p.id, ar: p.ar, f: f ? f.length : 0, g: worth(p.id), t: a && b ? jump(b, a) : 0 }; });
    const known = L.length && L.every(p => faces(p.id)), vals = known ? L.map(p => worth(p.id)) : [], h = hero != null ? hero : known ? L[vals.indexOf(Math.max(...vals))].id : null;
    const mine = sp ? sp.items.filter(i => i.user && i.kind === 'photo') : [], onL = mine.some(i => i.x + i.w / 2 < W / 2), onR = mine.some(i => i.x + i.w / 2 >= W / 2), side = onL && !onR ? 'R' : onR && !onL ? 'L' : '';
    const words = idx % 5 === 0, q = Math.abs(v), opts = plan(L, W, H, idx % 7 + 1, { hero: h, title: words, side });
    const full = c => c.some(q => !(q.l && q.l.block) && q.w * q.h > W * H * .4);
    /* first choice: the best one that does not look like the two sheets before; Layout ▶ then goes through the others */
    const at = sp ? S.spreads.indexOf(sp) : -1, prev = [1, 2].map(k => S.spreads[(at < 0 ? idx : at) - k]).filter(x => x && x !== sp && x.design === 'pro');
    const order = opts.map((o, i) => ({ o, s: o.s + prev.reduce((s, x, i) => s + same(o.c, x) * (i ? .5 : .8), 0) + (full(o.c) && prev.some((x, i) => !i && full(x.items.filter(y => y.cell))) ? .6 : 0) + i * .001 })).sort((a, b) => a.s - b.s), pick = order.length && order[q % order.length].o;
    if (!pick) return { bg: '#ffffff', items: [], exact: true };
    const ph = [], under = [], top = []; let bw = null;
    /* now and then one quiet photo (things, no faces) in black & white, next to a colour hero */
    if (known && idx % 3 === 1 && L.length > 3) { const l = L.filter(p => p.id !== h && !p.f && (S.photos[p.id].hist || []).reduce((s, x) => s + x.w, 0) > .08); if (l.length) bw = l[idx % l.length].id; }
    let bi = 0;
    for (const o of pick.c) {
      const r = { x: o.x, y: o.y, w: o.w, h: o.h };
      if (!o.l.block) { ph.push({ id: uid(), kind: 'photo', ...r, rot: 0, photo: o.l.id, px: .5, py: .35, zoom: 1, shape: 'rect', border: 0, borderColor: '#ffffff', shadow: 0, bw: o.l.id === bw, fade: 0, blur: 0, opacity: 1, cell: { ...r } }); continue; }
      const tone = ['@pale', '@soft', '@pale', '@dark'][(idx + bi) % 4], ink = tone === '@pale' ? '@dark' : '#ffffff', sm = Math.min(o.w, o.h), cx = o.x + o.w / 2, cy = o.y + o.h / 2;
      under.push({ id: uid(), kind: 'block', ...r, rot: 0, color: tone, shape: 'rect', opacity: 1 });
      const art = (id, x, y, w, h, op, flip) => { if (S.assets.get(id)) top.push({ id: uid(), kind: 'art', asset: id, x, y, w, h, rot: 0, opacity: op, tint: ink, flip: !!flip, fix: true }); };
      if ((words || pick.c.length === 2) && !bi && sm > H * .2 && o.w > H * .3) {
        const [a, b] = WORDS[Math.floor(idx / 5) % WORDS.length], room = o.w * .76, one = makeText('script', cx, 0, H, a), two = makeText('modern', cx, 0, H, b);
        Object.assign(one, { color: ink, size: Math.min(H * .11, o.h * .34) }); fitText(one); if (one.w > room) { one.size *= room / one.w; fitText(one); }
        Object.assign(two, { color: ink, size: Math.max(H * .019, one.size * .21), weight: 400, spacing: .2, upper: true }); fitText(two); if (two.w > room) { two.size *= room / two.w; fitText(two); }
        const tot = one.h + two.h * 1.4; one.x = cx - one.w / 2; one.y = cy - tot / 2; two.x = cx - two.w / 2; two.y = one.y + one.h + two.h * .4; top.push(one, two);
      } else { const id = LEAF[idx % LEAF.length], a = S.assets.get(id); if (a && sm > H * .16) { const k = sm * .72 / Math.max(a.w, a.h), w = a.w * k, hh = a.h * k; art(id, o.x + o.w - w - sm * .1, o.y + o.h - hh - sm * .1, w, hh, .3, true); } }
      bi++;
    }
    return { bg: '#ffffff', items: [...under, ...ph, ...top], exact: true };
  }

  /* ---------- photos → sheets: in the order they were taken, a new sheet where a new moment starts ---------- */
  const time = p => p.shot || 0;
  /* 0 = same moment, 1 = clearly another one (time between the photos and change of colours) */
  function jump(a, b) {
    const ta = time(a), tb = time(b), t = ta && tb ? Math.max(0, Math.min(1, Math.log10(Math.max(1, Math.abs(tb - ta) / 1000) / 20) / 2)) : 0;
    let d = 0; if (a.hist && b.hist) { const sa = a.hist.reduce((s, x) => s + x.w, 0) || 1, sb = b.hist.reduce((s, x) => s + x.w, 0) || 1; a.hist.forEach((x, i) => { d += Math.abs(x.w / sa - b.hist[i].w / sb); }); d /= 2; }
    return ta && tb ? t * .7 + d * .3 : d * .6;
  }
  function split(ids, N) {
    const n = ids.length; N = Math.max(1, Math.min(N, n)); const avg = n / N, lo = Math.max(1, Math.floor(avg * .6)), hi = Math.max(lo, Math.ceil(avg * 1.45)), J = ids.map((id, i) => i ? jump(S.photos[ids[i - 1]], S.photos[id]) : 0);
    const F = Array.from({ length: N + 1 }, () => new Float64Array(n + 1).fill(Infinity)), B = Array.from({ length: N + 1 }, () => new Int32Array(n + 1)); F[0][0] = 0;
    for (let k = 1; k <= N; k++) for (let e = k; e <= n; e++) for (let m = lo; m <= hi && m <= e; m++) {
      const s = e - m, c = F[k - 1][s] + ((m - avg) / avg) ** 2 * 2.2 - (s ? J[s] : 0) + (m === 1 && avg > 2 ? .5 : 0); if (c < F[k][e]) { F[k][e] = c; B[k][e] = s; }
    }
    if (!isFinite(F[N][n])) return Array.from({ length: N }, (_, i) => ids.slice(Math.round(i * n / N), Math.round((i + 1) * n / N)));
    const out = []; for (let k = N, e = n; k; k--) { out.unshift(ids.slice(B[k][e], e)); e = B[k][e]; } return out;
  }
  const per = () => Math.max(4, Math.min(8, Math.round(S.size.W * S.size.H / 62)));
  const group = ids => split(ids, Math.max(1, Math.round(ids.length / per())));
  /* the number of sheets that suits n photos */
  const advice = n => [Math.max(1, Math.round(n / (per() + 2))), Math.max(1, Math.round(n / Math.max(3, per() - 2)))];

  /* time a photo was taken, from the JPG itself */
  async function shot(file) {
    try {
      const d = new DataView(await file.slice(0, 131072).arrayBuffer()); if (d.getUint16(0) !== 0xFFD8) return 0;
      let p = 2; while (p < d.byteLength - 12 && !(d.getUint16(p) === 0xFFE1 && d.getUint32(p + 4) === 0x45786966)) { if (d.getUint8(p) !== 0xFF) return 0; p += 2 + d.getUint16(p + 2); }
      const b = p + 10, le = d.getUint16(b) === 0x4949, u2 = o => d.getUint16(o, le), u4 = o => d.getUint32(o, le); let best = 0;
      const ifd = o => { const n = u2(o); let sub = 0; for (let i = 0; i < n; i++) { const e = o + 2 + i * 12, tag = u2(e); if (tag === 0x8769) sub = u4(e + 8); if (tag === 0x9003 || (tag === 0x0132 && !best)) { let s = ''; for (let k = 0; k < 19; k++) s += String.fromCharCode(d.getUint8(b + u4(e + 8) + k)); const m = s.match(/^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)$/); if (m) best = Date.UTC(m[1], m[2] - 1, m[3], m[4], m[5], m[6]); } } return sub; };
      const sub = ifd(b + u4(b + 4)); if (sub) ifd(b + sub); return best;
    } catch (e) { return 0; }
  }
  /* story order: time taken; without it the file name */
  function story(a) {
    const all = a.every(id => time(S.photos[id])), nm = (x, y) => S.photos[x].name.localeCompare(S.photos[y].name, undefined, { numeric: true });
    return a.sort((x, y) => (all ? time(S.photos[x]) - time(S.photos[y]) : 0) || nm(x, y) || x - y);
  }
  /* another photo was put in a place of this sheet: a photo of the same shape simply fills it, otherwise the page is arranged again */
  function refit(sp) {
    if (sp.design !== 'pro') return false;
    const bad = sp.items.some(i => i.kind === 'photo' && i.cell && i.photo != null && Math.abs(Math.log(i.w / i.h / S.photos[i.photo].ar)) > .12); if (bad) build1(sp); return bad;
  }
  const build1 = sp => window.build(sp, S.spreads.indexOf(sp));
  return { build, plan, page, split, group, advice, shot, story, refit, worth, per };
})();
DESIGNS.pro = { name: '★ Pro album (full page)', exact: true, build: Pro.build };

/* The design list shows each arrangement of boxes once. Designs that only had another background or colour are taken out
   of the lists; their code stays, so albums already made with them open, rebuild and export as before.
   (Every background is still in Elements → Backdrops.) */
(() => {
  const PREMIUM = new Set('pm2_sagemistarch pm2_warmglowarch pm_ivorysilk pm_marblecentre pm_wineroses pm_blushgallery pm_babycapsules pm_templegold pm_marigoldhaldi pm_lilacdream pm_gardensage'.split(' '));
  for (const k in DESIGNS) if (DESIGNS[k].premium && !PREMIUM.has(k) && !/^pm[34]_/.test(k)) DESIGNS[k].hidden = true;
  'quad babysoft festival corporate scrapbook vintage pastel monogrid portrait poster classic duo elegant annivers landscape vibrant royal night block mosaic clean gridclean collage2 idsheet travel mehendi rounded tight hero fade polaroid'.split(' ').forEach(k => { DESIGNS[k].hidden = true; });
})();
