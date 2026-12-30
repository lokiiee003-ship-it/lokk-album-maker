/* "+ photo" places: a click asks for a photo, and the boxes around it take the shape of the photo (upright or wide),
   inside the same area, so that nothing is left open and as little as possible is cut. */
const Fill = (() => {
  const right = i => i.x + i.w, low = i => i.y + i.h, arOf = i => i.photo != null && S.photos[i.photo] ? Math.min(2.6, Math.max(.4, S.photos[i.photo].ar)) : null;
  const hit = (a, b, e = .02) => a.x < right(b) - e && right(a) > b.x + e && a.y < low(b) - e && low(a) > b.y + e;
  const plain = i => i.kind === 'photo' && !i.rot && !i.mask && (i.shape || 'rect') === 'rect' && !i.lock && !i.blur && !i.fade && (i.opacity ?? 1) >= .9;

  /* a photo may stand a little smaller inside its place: the place counts */
  const place = i => { const c = i.cell; return c && i.x >= c.x - .05 && i.y >= c.y - .05 && right(i) <= c.x + c.w + .05 && low(i) <= c.y + c.h + .05 ? c : i; }, rect = r => ({ x: r.x, y: r.y, w: r.w, h: r.h });

  /* the boxes that stand together with this one on its page */
  function cluster(sp, it) {
    const { W, H } = S.size, g = H * .06, half = W / 2, side = i => right(i) <= half + g ? 'L' : i.x >= half - g ? 'R' : 'F', out = [it];
    if (!plain(it)) return out;
    const all = sp.items.filter(i => i !== it && plain(i) && (i.grp || '') === (it.grp || '') && side(i) === side(it) && !!i.border === !!it.border);
    for (const a of out) for (const b of all) {
      if (out.includes(b) || hit(a, b)) continue;
      const gx = Math.max(b.x - right(a), a.x - right(b)), gy = Math.max(b.y - low(a), a.y - low(b));
      if (Math.max(gx, gy) <= g && Math.min(gx, gy) < -.1) out.push(b);
    }
    return out.some((a, i) => out.some((b, j) => j > i && hit(a, b))) ? [it] : out;
  }
  /* rows and columns: { H: side by side, A, B } or { i: box } */
  function split(L, H) {
    const a = H ? i => i.x : i => i.y, b = H ? right : low, s = [...L].sort((p, q) => a(p) - a(q)), parts = [[s[0]]]; let end = b(s[0]);
    for (const i of s.slice(1)) { if (a(i) >= end - .02) parts.push([i]); else parts[parts.length - 1].push(i); end = Math.max(end, b(i)); }
    return parts;
  }
  function tree(L) {
    if (L.length === 1) return { i: L[0], x: L[0].x, y: L[0].y, w: L[0].w, h: L[0].h };
    for (const H of [true, false]) {
      const parts = split(L, H); if (parts.length < 2) continue;
      const kids = parts.map(tree); if (kids.some(k => !k)) return null;
      const join = l => { if (l.length === 1) return l[0]; const m = l.length >> 1, A = join(l.slice(0, m)), B = join(l.slice(m)), x = Math.min(A.x, B.x), y = Math.min(A.y, B.y); return { H, A, B, x, y, w: Math.max(right(A), right(B)) - x, h: Math.max(low(A), low(B)) - y }; };
      return join(kids);
    }
    return null;
  }
  const leaves = (n, o = []) => { if (n.i) o.push(n); else { leaves(n.A, o); leaves(n.B, o); } return o; }, forks = (n, o = []) => { if (!n.i) { o.push(n); forks(n.A, o); forks(n.B, o); } return o; };
  const full = (n, g) => leaves(n).reduce((s, l) => s + (l.w + g) * (l.h + g), 0) / ((n.w + g) * (n.h + g));   // 1 = no holes
  const want = l => arOf(l.i) || Math.min(1.6, Math.max(.65, l.w / l.h));
  function natural(n, m = 1) { if (n.i) return n.a = arOf(n.i) || want(n) * m; const a = natural(n.A, m), b = natural(n.B, m); return n.a = n.H ? a + b : 1 / (1 / a + 1 / b); }
  /* empty places give way, so that the photos keep their shape */
  function aim(n, r) {
    const a = natural(n); if (Math.abs(a / r - 1) < .01 || leaves(n).every(l => arOf(l.i))) return;
    let lo = .3, hi = 3.3; for (let q = 0; q < 12; q++) { const m = Math.sqrt(lo * hi); if (natural(n, m) < r) lo = m; else hi = m; } natural(n, Math.sqrt(lo * hi));
  }
  function lay(n, x, y, w, h, g, o) {
    if (n.i) { o.push({ l: n, x, y, w, h }); return o; }
    if (n.H) { const wa = (w - g) * n.A.a / (n.A.a + n.B.a); lay(n.A, x, y, wa, h, g, o); lay(n.B, x + wa + g, y, w - g - wa, h, g, o); }
    else { const ha = (h - g) / n.A.a / (1 / n.A.a + 1 / n.B.a); lay(n.A, x, y, w, ha, g, o); lay(n.B, x, y + ha + g, w, h - g - ha, g, o); }
    return o;
  }
  function cost(cs) {
    const mean = cs.reduce((s, c) => s + c.w * c.h, 0) / cs.length; let s = 0;
    for (const c of cs) {
      const p = arOf(c.l.i), d = Math.abs(Math.log(c.w / c.h / want(c.l))), k = c.w * c.h / mean;
      s += p ? d + Math.max(0, d - .2) * 7 + Math.max(0, d - .4) * 12 : Math.max(0, d - .3) * .5; if (k < .6) s += (.6 - k) * 9; if (p && k < .9) s += (.9 - k) * 3.5; if (k > 1.7) s += k - 1.7; if (!(c.w > .3 && c.h > .3)) s += 50;
    }
    return s;
  }
  /* the biggest block of boxes with this one in it and no hole: holes hold words or flowers, they stay free */
  function block(L, it) {
    const seen = new Map(), g0 = S.size.H * .012; let left = 400;
    const go = l => {
      const key = l.map(i => i.id).sort().join(); if (seen.has(key)) return seen.get(key); if (l.length < 2 || left-- < 0) return null;
      const n = tree(l); if (n && full(n, g0) >= .9) { seen.set(key, n); return n; }
      let best = null; for (const H of [true, false]) { const P = split(l, H), k = P.findIndex(p => p.includes(it)); if (P.length < 2) continue; for (let a = 0; a <= k; a++) for (let b = k; b < P.length; b++) if (b - a < P.length - 1) { const m = go(P.slice(a, b + 1).flat()); if (m && (!best || leaves(m).length > leaves(best).length)) best = m; } }
      seen.set(key, best); return best;
    };
    return go(L);
  }
  /* new places for the boxes around `it`; false when the box has to stay as it is */
  function around(sp, it) {
    const all = sp.items.filter(i => plain(i)), was = all.map(rect); all.forEach(i => Object.assign(i, rect(place(i))));
    const ok = reshape(sp, it); all.forEach((i, k) => { if (!ok || !ok.includes(i)) Object.assign(i, was[k]); }); return !!ok;
  }
  function reshape(sp, it) {
    const L = cluster(sp, it); if (L.length < 2) return false;
    const n = block(L, it); if (!n) return false;
    const gaps = []; forks(n).forEach(f => { const g = f.H ? f.B.x - right(f.A) : f.B.y - low(f.A); if (g > -.01) gaps.push(g); }); gaps.sort((a, b) => a - b); const g = Math.max(0, gaps[gaps.length >> 1] || 0);
    /* photos and words that are not part of this must not get covered */
    const own = leaves(n).map(l => l.i), rest = sp.items.filter(i => (i.kind === 'photo' || i.kind === 'text') && !own.includes(i)), clash = cs => cs.some(c => rest.some(i => hit(c, i, .05)));
    if (clash(own)) return false;   // photos laid over each other on purpose stay so
    const box = rect(n), F = forks(n), H0 = F.map(f => f.H), tries = F.length <= 9 ? 1 << F.length : 500, R = Smart.rnd(7 + F.length), old = cost(leaves(n).map(l => ({ l, x: l.x, y: l.y, w: l.w, h: l.h }))); let best = null;
    for (let q = 0; q < tries; q++) {
      const turned = F.map((_, k) => F.length <= 9 ? q >> k & 1 : q && R() < 2 / F.length ? 1 : 0); F.forEach((f, k) => { f.H = turned[k] ? !H0[k] : H0[k]; });
      aim(n, box.w / box.h); const cs = lay(n, n.x, n.y, n.w, n.h, g, []), s = cost(cs) + turned.reduce((a, b) => a + b, 0) * .12; if ((!best || s < best.s - 1e-6) && !clash(cs)) best = { s, cs, a: n.a, turned };
    }
    F.forEach((f, k) => { f.H = H0[k]; });
    /* the same boxes in the same order, joined in new ways: only when that is clearly better */
    const flat = leaves(n), any = l => { if (l.length === 1) return { i: l[0].i, w: l[0].w, h: l[0].h }; const m = 1 + Math.floor(R() * (l.length - 1)); return { H: R() < .5, A: any(l.slice(0, m)), B: any(l.slice(m)) }; };
    let top = n; if (flat.length < 13) for (let q = 0; q < 400; q++) { const t = any(flat); aim(t, box.w / box.h); const cs = lay(t, box.x, box.y, box.w, box.h, g, []), s = cost(cs) + .4; if ((!best || s < best.s - 1e-6) && !clash(cs)) { best = { s, cs, a: t.a }; top = t; } }
    if (!best || best.s > old - .04) return false;
    if (leaves(n).every(l => l.i.photo != null)) {   // all filled: the last few percent come off the area, not off the photos
      const k = best.a / (n.w / n.h); if (best.a && k > .9 && k < 1.11 && Math.abs(k - 1) > .004) { const w = Math.min(n.w, n.h * best.a), h = Math.min(n.h, n.w / best.a); if (top === n) F.forEach((f, j) => { f.H = best.turned[j] ? !H0[j] : H0[j]; }); natural(top); best.cs = lay(top, box.x + (box.w - w) / 2, box.y + (box.h - h) / 2, w, h, g, []); }
    }
    for (const c of best.cs) { const i = c.l.i, k = Math.abs(Math.log(i.w / i.h * c.h / c.w)); Object.assign(i, rect(c)); if (i.cell) i.cell = rect(c); if (i.photo != null && (k > .02 || i === it)) { i.zoom = 1; People.crop(i); } }
    return best.cs.map(c => c.l.i);
  }
  /* a box that stands alone turns upright or wide when there is room for it */
  function turn(sp, it) {
    const a = arOf(it), { W, H } = S.size, m = H * .03; if (!a || !plain(it) || it.grp || cluster(sp, it).length > 1 || Math.abs(Math.log(it.w / it.h / a)) < .3 || it.x < m || it.y < m || right(it) > W - m || low(it) > H - m) return false;
    const old = { x: it.x, y: it.y, w: it.w, h: it.h }, cx = it.x + it.w / 2, cy = it.y + it.h / 2, ar = S.photos[it.photo].ar, half = right(it) <= W / 2 ? [m, W / 2 - m] : it.x >= W / 2 ? [W / 2 + m, W - m] : [m, W - m];
    const others = sp.items.filter(i => i !== it && (i.kind === 'photo' || i.kind === 'text') && !hit(old, i)), mats = sp.items.filter(i => i.kind === 'block' && i.w * i.h < W * H * .9 && old.x >= i.x - .01 && old.y >= i.y - .01 && right(old) <= right(i) + .01 && low(old) <= low(i) + .01);
    for (let k = 1; k > .7; k -= .05) {
      const w = Math.sqrt(old.w * old.h * ar) * k, h = w / ar; if (w > half[1] - half[0] || h > H - 2 * m) continue;
      const b = { x: Math.min(half[1] - w, Math.max(half[0], cx - w / 2)), y: Math.min(H - m - h, Math.max(m, cy - h / 2)), w, h };
      if (others.some(i => hit(b, i)) || mats.some(i => b.x < i.x || b.y < i.y || right(b) > right(i) || low(b) > low(i))) continue;
      Object.assign(it, b, { zoom: 1 }); delete it.cell; People.crop(it); return true;
    }
    return false;
  }
  /* after a photo came into a place. true = boxes moved, the whole sheet is drawn again */
  const fit = (sp, it) => sp.design !== 'pro' && it.photo != null && sp.items.includes(it) && (around(sp, it) || turn(sp, it) || again(sp, it));
  /* a premium sheet whose places are all filled is laid out new when a photo has another shape than its place */
  function again(sp, it) {
    const ph = sp.items.filter(i => i.kind === 'photo'), d = DESIGNS[sp.design]; if (!d || !d.exact || !it.cell || ph.length < 2 || ph.some(i => i.photo == null || i.user || i.lock || !i.cell || place(i) !== i.cell) || new Set(ph.map(i => i.photo)).size < ph.length) return false;
    if (Math.abs(Math.log(it.cell.w / it.cell.h / arOf(it))) < .25) return false;
    syncIds(sp); build(sp); if (S.sel === it.id) S.sel = null; return true;
  }

  /* ---------- several photos at once: the clicked place first, the others where their shape fits ---------- */
  function put(sp, it, ids) {
    if (!ids.length) return; snap(true); S.cur = sp.sid;
    const free = sp.items.filter(i => i !== it && i.kind === 'photo' && i.photo == null).sort((a, b) => (b.grp === it.grp) - (a.grp === it.grp)), left = [...ids], far = (i, id) => Math.abs(Math.log(i.w / i.h / S.photos[id].ar)), done = [];
    const set = (i, id) => { Object.assign(i, { photo: id, px: .5, py: .4, zoom: 1 }); if (i.cell) Smart.refit(i); else People.crop(i); done.push(i); };
    set(it, left.splice(left.reduce((b, id, k) => far(it, id) < far(it, left[b]) - 1e-9 ? k : b, 0), 1)[0]);
    while (left.length && free.length) { const id = left.shift(), k = free.reduce((b, i, j) => far(i, id) + j * .02 < far(free[b], id) + b * .02 ? j : b, 0); set(free.splice(k, 1)[0], id); }
    for (const i of done) fit(sp, i);
    syncIds(sp); ids.forEach(id => S.pick.delete(id)); const next = sp.items.find(i => i.kind === 'photo' && i.photo == null); S.sel = next ? next.id : null; S.multi = []; if (next) S.tab = 'photos';
    Project.dirty(); renderAll();
    toast(L(`${done.length} photos bantu`, `${done.length} photos added`) + (left.length ? L(` · ${left.length} photos-ge jaaga illa, library-alli ive`, ` · no place for ${left.length}, they are in the library`) : ''), 5000, true);
  }
  const unused = () => { const u = usedCounts(); return livePhotos().filter(p => !u.has(p.id)); };
  let at = null, told = false;
  /* one click on "+ photo" only selects the box (to move it or change its size) */
  function touch() { if (S.tab === 'photos') renderTab(); if (!told) { told = true; toast(L('Double-click maadidre photo haakabahudu', 'Double-click to put in a photo'), 3500); } }
  /* double-click: the ticked photos come in, else choose files */
  function click(sp, it) {
    const pick = [...S.pick].filter(id => S.photos[id] && !S.photos[id].removed); if (pick.length) return put(sp, it, pick);
    S.cur = sp.sid; S.sel = it.id; ask();
  }
  function ask() { const sp = curSp(), it = selItem(); if (!sp || !it || it.kind !== 'photo') return; at = { sid: sp.sid, id: it.id }; $('#fileFill').click(); }
  async function files(list) {
    const w = at, ids = await addFiles(list, { noSheets: true }), sp = w && spBySid(w.sid), it = sp && sp.items.find(i => i.id === w.id); if (ids.length && it) put(sp, it, ids);
  }
  /* on top of the Photos tab while an empty place is chosen */
  function bar() {
    const it = selItem(); if (!it || it.kind !== 'photo' || it.photo != null) return '';
    const u = unused(), l = u.length ? u : livePhotos();
    return `<div class="fillbar"><b>${L('Ee box-ge photo aarisi', 'Choose a photo for this box')}</b><button class="primary" id="fillUp">+ ${L('Computer-inda photo haaki', 'Photo from the computer')}</button>
      ${l.length ? `<div class="istrip fill">${l.slice(0, 60).map(p => `<img data-photo="${p.id}" src="${p.thumb}" alt="" title="${p.name}">`).join('')}</div>` : ''}<span class="muted">${L('Photo click maadi. Vertical / horizontal nodi box thanaagi set aagutte.', 'Click a photo. The boxes set themselves for upright or wide photos.')}</span></div>`;
  }
  return { fit, put, click, touch, ask, files, bar };
})();
