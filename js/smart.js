/* Smart design: every photo keeps its own shape (nothing is cut), the photos fill the page, and nothing gets tiny.
   How: a page is a tree of side-by-side / stacked groups. With fixed gaps the height of such a tree is
   exactly a*width + b, so each frame can have the exact shape of its photo. Many trees are tried; the one that
   fills the page best with even sizes wins. A place that photos cannot fill becomes a title / flower place.
   No photo crosses the middle fold. Layout ▶ gives the next arrangement. */
const Smart = (() => {
  const rnd = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const TITLE_AR = [.5, .65, .8, 1, 1.3, 1.7, 2.3, 3.2];

  /* a random tree whose parts are about equal, for a place of shape t (width / height) */
  function tree(ls, t, R, g) {
    const n = ls.length;
    if (n === 1) return { l: ls[0], a: 1 / ls[0].ar, b: 0 };
    const k = n === 2 ? 1 : Math.max(1, Math.min(n - 1, Math.round(n * (.5 + (R() - .5) * .75))));
    const f = k / n, H = R() < 1 / (1 + Math.pow(1.15 / t, 2.2));
    const A = tree(ls.slice(0, k), H ? t * f : t / f, R, g), B = tree(ls.slice(k), H ? t * (1 - f) : t / (1 - f), R, g);
    if (!H) return { A, B, H, a: A.a + B.a, b: A.b + B.b + g };
    const T = 1 / A.a + 1 / B.a; return { A, B, H, a: 1 / T, b: (A.b / A.a + B.b / B.a - g) / T };
  }
  function put(n, x, y, w, g, out) {
    const h = n.a * w + n.b;
    if (n.l) return out.push({ l: n.l, x, y, w, h });
    if (n.H) { const wa = (h - n.A.b) / n.A.a; put(n.A, x, y, wa, g, out); put(n.B, x + wa + g, y, w - wa - g, g, out); }
    else { put(n.A, x, y, w, g, out); put(n.B, x, y + n.A.a * w + n.A.b + g, w, g, out); }
  }
  /* best arrangements of these photos in a page box; title: also one place for words */
  function page(list, box, g, R, title, hero) {
    const n = list.length + (title ? 1 : 0), res = [], tries = n <= 1 ? TITLE_AR.length : n <= 3 ? 500 : 2600, T = box.w / box.h, area = box.w * box.h;
    for (let q = 0; q < tries; q++) {
      const ls = list.map(p => ({ ar: p.ar, id: p.id })); if (title) ls.push({ ar: n === 1 ? T : TITLE_AR[Math.floor(R() * TITLE_AR.length)], title });
      for (let i = ls.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [ls[i], ls[j]] = [ls[j], ls[i]]; }
      const t = tree(ls, T, R, g); let w = box.w, h = t.a * w + t.b; if (h > box.h) { h = box.h; w = (h - t.b) / t.a; }
      if (!(w > 0) || !(h > 0)) continue;
      const cover = w * h / area; if (res.length > 5 && (1 - cover) * 3.4 > res[res.length - 1].s) continue;
      const c = []; put(t, box.x + (box.w - w) / 2, box.y + (box.h - h) / 2, w, g, c);
      if (c.some(o => !(o.w > .2 && o.h > .2))) continue;
      const ph = c.filter(o => o.l.id != null), ar = ph.map(o => o.w * o.h), mean = ar.reduce((s, v) => s + v, 0) / (ar.length || 1), mn = Math.min(...ar), mx = Math.max(...ar);
      let s = (1 - cover) * .8 + (1 - ar.reduce((s, v) => s + v, 0) / area) * 2.6;   // empty space, then space the photos do not get
      if (ph.length > 1) { s += Math.max(0, .5 - mn / mean) * 6 + Math.max(0, mx / mean - 2.4) * .3; if (hero != null) { const hc = ph.find(o => o.l.id === hero); if (hc) s += (1 - hc.w * hc.h / mx) * 1.2; } }
      else if (!title && ar[0] / area < .6) s += .45;   // one photo that leaves room: words beside it look better
      if (n === 2 && !title && ar[0] + ar[1] < area * .62) s += .45;
      if (title) { const o = c.find(o => o.l.title), k = o.w * o.h / area; if (list.length) s += Math.max(0, .12 - k) * 5 + (Math.min(o.w, o.h) < box.h * .27 ? .5 : 0); }
      const sig = c.map(o => o.l.id + ':' + Math.round(o.x * 2) + ',' + Math.round(o.y * 2)).sort().join();
      if (res.some(r => r.sig === sig)) continue;
      res.push({ s, c, sig }); res.sort((a, b) => a.s - b.s); if (res.length > 6) res.pop();
    }
    return res;
  }

  const memo = new Map();
  /* the whole sheet: photos stay in album order, first ones left, the others right */
  function plan(list, W, H, seed, wantTitle, hero, side, bare) {   // bare = photos only, no title place
    const key = [!!bare, list.map(p => p.id + ':' + p.ar.toFixed(3)).join(), W, H, seed, wantTitle, hero, side].join('|'); if (memo.has(key)) return memo.get(key);
    const m = H * .045, g = H * .014, half = W / 2, L = { x: m, y: m, w: half - m * 1.5, h: H - 2 * m }, Rb = { ...L, x: half + m * .5 }, n = list.length, R = rnd(seed * 7919 + n * 31 + 7), out = [];
    const cand = (l, b) => {   // photos only, or photos with one title place
      const a = l.length ? page(l, b, g, R, 0, hero) : [], t = bare ? [] : page(l, b, g, R, 1, hero);
      return [...a.slice(0, 5).map(r => ({ ...r, t: 0 })), ...t.slice(0, 5).map(r => ({ ...r, t: 1 }))];
    };
    if (side) cand(list, side === 'L' ? L : Rb).forEach(r => out.push({ s: r.s + (r.t ? .1 : 0), c: r.c }));
    else {
      if (hero != null) list = [...list.filter(p => p.id === hero), ...list.filter(p => p.id !== hero)];   // the highlighted photo may have a page (nearly) alone
      const mid = n / 2, ks = Array.from({ length: n + 1 }, (_, k) => k).filter(k => Math.abs(k - mid) <= (n <= 3 ? n : 2) || (hero != null && (k === 1 || k === 2)));
      for (const k of ks) {
        const A = cand(list.slice(0, k), L), B = cand(list.slice(k), Rb);
        for (const a of A) for (const b of B) { const t = a.t + b.t; out.push({ s: a.s + b.s + (t === 2 ? .45 : (t === 1) === !!wantTitle ? 0 : .2) + (hero != null ? 0 : Math.abs(k - mid) * .04) + (k && k < n ? 0 : .4), c: [...a.c, ...b.c] }); }
      }
    }
    /* only really different arrangements, so neighbour sheets and Layout ▶ do not repeat the same look */
    /* no page may be left (nearly) empty: a page with photos on less than half of it counts as worse */
    if (!side && n > 1) out.forEach(o => { let l = 0, q = 0; o.c.forEach(c => { if (c.l.id != null) { if (c.x < half) l += c.w * c.h; else q += c.w * c.h; } }); [l, q].forEach(a => { o.s += Math.max(0, .55 - a / (half * H)) * 3; }); });
    if (hero != null && n > 1) out.forEach(o => { let big = 0, mine = 0; o.c.forEach(c => { if (c.l.id == null) return; const a = c.w * c.h; if (a > big) big = a; if (c.l.id === hero) mine = a; }); if (mine) o.s += (1 - mine / big) * 4; });   // the highlighted photo is the biggest of the sheet
    out.sort((a, b) => a.s - b.s); const seen = new Set(), r = [];
    for (const o of out) { if (r.length && o.s > out[0].s + .7) break; const k = o.c.map(c => (c.l.title ? 'T' : '') + (c.x < half ? 'L' : 'R') + Math.round(c.w * c.h * 60 / (W * H))).sort().join(); if (seen.has(k)) continue; seen.add(k); r.push(o); if (r.length > 11) break; }
    for (let i = 0, k = r.length; k && r.length < 4; i++) r.push({ ...r[i % k] });   // few good ones: the same turned round
    r.forEach((o, i) => { const f = seed + i * 3; o.c = o.c.map(c => { const lf = c.x < half, b = lf ? L : Rb, fx = lf ? f & 1 : f & 2, fy = lf ? f & 2 : f & 4; return { ...c, x: fx ? 2 * b.x + b.w - c.x - c.w : c.x, y: fy ? 2 * b.y + b.h - c.y - c.h : c.y }; }); });
    if (memo.size > 200) memo.clear(); memo.set(key, r); return r;
  }

  /* neutral words: right for any function (house warming, wedding, birthday) */
  const WORDS = [['Sweet Memories', 'Moments we keep'], ['Blessed', 'A beautiful beginning'], ['Together', 'Family is everything'], ['Celebration', 'A day to remember'], ['With Love', 'Our special day'], ['Moments', 'Forever in our hearts'],
    ['Joy', 'Smiles all around'], ['Our Family', 'Love, laughter, blessings'], ['Cherished', 'Every little moment'], ['Gratitude', 'Thankful and blessed']];
  const deco = o => ({ id: uid(), kind: 'art', rot: 0, opacity: 1, tint: null, flip: false, fix: true, ...o });

  const element = (into, id, x, y, sz, right, low) => { const a = S.assets.get(id); if (!a) return; const k = sz / Math.max(a.w, a.h), w = a.w * k, h = a.h * k; into.push(deco({ asset: id, x: right ? x - w : x, y: low ? y - h : y, w, h, flip: !!right })); };
  function titleIn(o, { W, H, corner, line, c, words, under, top, leaf = .42 }) {
    const el = (...a) => element(under, ...a);
    /* title place: flower in two corners, words in the middle, a line below */
    const cx = o.x + o.w / 2, cy = o.y + o.h / 2, sm = Math.min(o.w, o.h), fl = corner[0] || 'pk_el53', fl2 = corner[1] || fl;
    el(fl, o.x, o.y, sm * leaf, false, false); el(fl2, o.x + o.w, o.y + o.h, sm * leaf, true, true);
    const [a, b] = words, room = o.w * .8;
    const one = makeText('script', cx, 0, H, a); Object.assign(one, { color: c, size: Math.min(H * .1, o.h * .3) }); fitText(one); if (one.w > room) { one.size *= room / one.w; fitText(one); }
    const two = makeText('modern', cx, 0, H, b); Object.assign(two, { color: c, size: Math.max(H * .011, one.size * .2), weight: 400, spacing: .2, upper: true }); fitText(two); if (two.w > room) { two.size *= room / two.w; fitText(two); }
    const la = S.assets.get(line), lw = la ? Math.min(room * .6, one.w * .8) : 0, lh = la ? Math.min(lw * la.h / la.w, one.h * .5) : 0, tot = one.h + two.h + (la ? lh + two.h * .4 : 0);
    one.x = cx - one.w / 2; one.y = cy - tot / 2; two.x = cx - two.w / 2; two.y = one.y + one.h * 1.1; top.push(one, two);
    if (la) top.push(deco({ asset: line, x: cx - lh * la.w / la.h / 2, y: two.y + two.h * 1.4, w: lh * la.w / la.h, h: lh }));
  }

  function build({ list, W, H, v = 0, idx = 0, hero = null, sp = null, skin = null, only = '' }) {   // skin = always this background; only = 'L' / 'R': fill just that page
    const own = Array.isArray(skin) ? skin : null; if (own) skin = own[5] || 0;   // a background given as it is
    const q = Math.abs(v), look = skin != null ? skin : sp ? (sp.look ?? (sp.look = idx)) : idx, L = window.PM2_LOOKS || [], [, bd, tone, corner = [], line] = own || (L.length ? L[skin != null ? skin : (look * 13 + Math.floor(q / 6)) % L.length] : []);
    const c = (window.PM2_INK || {})[tone] || tone || '#55524d', half = W / 2;
    /* a layout you added by hand keeps its page: the smart part takes the other page */
    const mine = sp ? sp.items.filter(i => i.user && i.kind === 'photo') : [], onL = mine.some(i => i.x + i.w / 2 < half), onR = mine.some(i => i.x + i.w / 2 >= half), side = only || (onL && !onR ? 'R' : onR && !onL ? 'L' : '');
    const seed = skin != null ? skin % 6 : look, opts = plan(list, W, H, seed + 1, seed % 2 === 0 && list.length <= 12, hero, side), near = opts.filter(o => o.s < opts[0].s + .3).length || 1, pick = opts[(q + look % near) % (opts.length || 1)];
    const under = [], ph = [], top = [], el = (...a) => element(under, ...a);
    if (typeof bd === 'number') under.push(deco({ asset: null, bd, bdesign: true, x: 0, y: 0, w: W, h: H }));
    else if (bd && S.assets.get(bd)) under.push(deco({ asset: bd, cover: true, bdesign: true, x: 0, y: 0, w: half, h: H }), deco({ asset: bd, cover: true, bdesign: true, flip: true, x: half, y: 0, w: half, h: H }));
    if (!pick) return { bg: '#ffffff', items: under, exact: true };
    let ti = 0;
    for (const o of pick.c) {
      if (o.l.id != null) { ph.push({ id: uid(), kind: 'photo', x: o.x, y: o.y, w: o.w, h: o.h, rot: 0, photo: o.l.id, px: .5, py: .5, zoom: 1, shape: 'rect', border: 0, borderColor: '#ffffff', shadow: H * .003, bw: false, fade: 0, blur: 0, opacity: 1, cell: { x: o.x, y: o.y, w: o.w, h: o.h } }); continue; }
      titleIn(o, { W, H, corner, line, c, words: WORDS[(look + ti++ * 5) % WORDS.length], under, top });
    }
    /* flowers peeping out from behind the photos at the outer corners */
    if (corner[0] && (only || !side)) { el(corner[0], 0, 0, H * .3, false, false); el(corner[1] || corner[0], W, H, H * .3, true, true); }
    return { bg: '#ffffff', items: [...under, ...ph, ...top], exact: true };
  }

  /* photos → sheets: about one photo per 60 square inches, 4 to 8 a sheet, shared out evenly, in album order */
  function group(ids) {
    const per = Math.max(4, Math.min(8, Math.round(S.size.W * S.size.H / 60))), N = Math.max(1, Math.round(ids.length / per)), out = [];
    for (let i = 0; i < N; i++) out.push(ids.slice(Math.round(i * ids.length / N), Math.round((i + 1) * ids.length / N)));
    return out.filter(x => x.length);
  }
  /* another photo in a smart frame: the frame takes the shape of the new photo, inside the same place */
  function refit(it) {
    const p = it && it.cell && it.photo != null && S.photos[it.photo]; if (!p || !p.ar || Math.abs(Math.log(it.w / it.h / p.ar)) < .01) return;
    const c = it.cell, cx = it.x + it.w / 2, cy = it.y + it.h / 2, same = Math.abs(cx - c.x - c.w / 2) < .05 && Math.abs(cy - c.y - c.h / 2) < .05 && it.w <= c.w + .05 && it.h <= c.h + .05, bw = same ? c.w : it.w, bh = same ? c.h : it.h;
    it.w = Math.min(bw, bh * p.ar); it.h = it.w / p.ar; it.x = cx - it.w / 2; it.y = cy - it.h / 2; it.px = it.py = .5; it.zoom = 1;
  }
  function setOn(on) { S.smart = on; localStorage.setItem('lokk-smart', on ? '1' : '0'); }
  function all() {
    if (!S.spreads.length) return toast(L('Modalu photos upload maadi', 'Add photos first'));
    snap(true); setOn(true); S.spreads.forEach((sp, i) => { if (!sp.ids.length) return; sp.design = 'pro'; sp.v = 0; sp.pages = null; sp.fix = null; sp.look = i; build0All(sp, i); });
    S.sel = null; renderAll(); toast(L('Ella sheets Pro design aaytu', 'All sheets use the Pro design'), 6000, true);
  }
  /* only the places, for the older designs: both pages filled, every place in the shape of its photo */
  function cells(list, W, H, v = 0) { const o = plan(list, W, H, 1, false, null, '', true); return o.length ? o[Math.abs(v) % o.length].c.map(c => ({ x: c.x, y: c.y, w: c.w, h: c.h, id: c.l.id })) : []; }
  const build0All = (sp, i) => window.build ? window.build(sp, i) : 0;
  return { build, plan, cells, titleIn, element, deco, WORDS, rnd, tree, put, group, refit, setOn, all };
})();
DESIGNS.smart = { name: '✨ Smart (photo cut illa)', exact: true, build: Smart.build };
