/* Working on a part of a sheet: a new layout for only the chosen photos, a photo dropped into an empty place, photos pulled
   from one sheet to another, and thin lines that show when photos stand in line. Nothing else on the sheet moves. */
const Part = (() => {
  const big = i => i.w >= S.size.W * .9 && i.h >= S.size.H * .9, isPic = i => i.kind === 'photo' && !i.back && !big(i);
  const hits = (a, b, e = .01) => a.x < b.x + b.w - e && a.x + a.w > b.x + e && a.y < b.y + b.h - e && a.y + a.h > b.y + e;
  const inside = (a, b) => a.x >= b.x - .001 && a.y >= b.y - .001 && a.x + a.w <= b.x + b.w + .001 && a.y + a.h <= b.y + b.h + .001;
  const area = r => r.w * r.h, clip = (a, b) => { const x = Math.max(a.x, b.x), y = Math.max(a.y, b.y); return { x, y, w: Math.min(a.x + a.w, b.x + b.w) - x, h: Math.min(a.y + a.h, b.y + b.h) - y }; };
  const around = l => { const x = Math.min(...l.map(i => i.x)), y = Math.min(...l.map(i => i.y)); return { x, y, w: Math.max(...l.map(i => i.x + i.w)) - x, h: Math.max(...l.map(i => i.y + i.h)) - y }; };
  /* the room a turned item takes */
  const room = i => { if (!i.rot) return { x: i.x, y: i.y, w: i.w, h: i.h }; const a = i.rot * Math.PI / 180, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)), w = i.w * c + i.h * s, h = i.w * s + i.h * c; return { x: i.x + (i.w - w) / 2, y: i.y + (i.h - h) / 2, w, h }; };
  const gap = () => S.size.H * .014;

  /* all largest empty rectangles of an area, biggest first */
  function empties(box, things, g) {
    let out = [box];
    for (const t of things) {
      const o = { x: t.x - g, y: t.y - g, w: t.w + 2 * g, h: t.h + 2 * g }, next = [];
      for (const r of out) {
        if (!hits(r, o)) { next.push(r); continue; }
        if (o.x > r.x) next.push({ ...r, w: o.x - r.x }); if (o.x + o.w < r.x + r.w) next.push({ ...r, x: o.x + o.w, w: r.x + r.w - o.x - o.w });
        if (o.y > r.y) next.push({ ...r, h: o.y - r.y }); if (o.y + o.h < r.y + r.h) next.push({ ...r, y: o.y + o.h, h: r.y + r.h - o.y - o.h });
      }
      const k = next.filter(r => r.w > .3 && r.h > .3).sort((a, b) => area(b) - area(a)); out = []; for (const r of k) if (!out.some(q => inside(r, q))) out.push(r);
      if (out.length > 60) out.length = 60;
    }
    return out.sort((a, b) => area(b) - area(a));
  }
  /* the page (or both pages) something lies on, without the edge */
  function page(b) {
    const { W, H } = S.size, m = H * .045, h = W / 2, l = { x: m, y: m, w: h - m * 1.5, h: H - 2 * m }, r = { ...l, x: h + m * .5 };
    return b.x + b.w <= h + .1 ? l : b.x >= h - .1 ? r : { x: m, y: m, w: W - 2 * m, h: H - 2 * m };
  }

  /* ---------- a layout for the chosen photos only ---------- */
  const chosen = () => multiItems().filter(isPic);
  let st = null;   // { key, sid, area, obs, list, at, fill }
  let fill = localStorage.getItem('lokk-partfill') === '1';
  function look() {
    const sp = curSp(), ms = chosen(); if (!sp || ms.length < 2) { st = null; return null; }
    const key = sp.sid + ':' + ms.map(i => i.id + '/' + i.photo).sort().join() + ':' + fill + ':' + S.size.W + 'x' + S.size.H;
    if (st && st.key === key && ms.every(i => { const q = st.now[i.id]; return q && Math.abs(q.x - i.x) + Math.abs(q.y - i.y) + Math.abs(q.w - i.w) + Math.abs(q.h - i.h) < .01; })) return st;
    const b = around(ms.map(room)), { W, H } = S.size, pg = page(b), e = H * .17, all = clip(around([pg, b]), { x: 0, y: 0, w: W, h: H }), grow = clip({ x: b.x - e, y: b.y - e, w: b.w + 2 * e, h: b.h + 2 * e }, all);
    const near = o => o.p || area(clip(o.r, b)) < area(o.r) * .25 || !hits(o.r, b), others = sp.items.filter(i => !ms.includes(i) && (isPic(i) || i.kind === 'text' || ((i.kind === 'art' || i.kind === 'block') && i.user && !i.bdrop && !i.back && !big(i)))).map(i => ({ i, p: isPic(i), r: room(i) }));
    const obs = others.filter(o => hits(o.r, all) && near(o)).map(o => o.r), half = b.x + b.w <= W / 2 + .1 ? 0 : b.x >= W / 2 - .1 ? W / 2 : null;
    st = { key, sid: sp.sid, view: half == null ? { x: 0, y: 0, w: W, h: H } : { x: half, y: 0, w: W / 2, h: H }, rest: others.filter(o => o.p && o.i.photo != null).map(o => ({ r: o.r, t: S.photos[o.i.photo].thumb })), at: -1, now: where(ms), list: options(ms, all, grow, obs) }; return st;
  }
  const where = ms => Object.fromEntries(ms.map(i => [i.id, { x: i.x, y: i.y, w: i.w, h: i.h }]));
  /* A block of photos: rows and columns inside each other. Its height is a * width + b, so no photo changes its shape. */
  const leaf = l => ({ l, a: 1 / l.ar, b: 0 });
  function join(kind, kids, g) {
    if (kids.length === 1) return kids[0]; const G = (kids.length - 1) * g; if (kind === 'c') return { kind, kids, a: kids.reduce((x, k) => x + k.a, 0), b: kids.reduce((x, k) => x + k.b, 0) + G };
    const s = kids.reduce((x, k) => x + 1 / k.a, 0); return { kind, kids, a: 1 / s, b: (kids.reduce((x, k) => x + k.b / k.a, 0) - G) / s };
  }
  function lay(t, x, y, w, g, out) {
    const h = t.a * w + t.b; if (t.l) { out.push({ id: t.l.id, x, y, w, h }); return out; }
    for (const k of t.kids) { const kw = t.kind === 'c' ? w : (h - k.b) / k.a; lay(k, x, y, kw, g, out); if (t.kind === 'c') y += k.a * kw + k.b + g; else x += kw + g; } return out;
  }
  const again = (t, f, g) => t.l ? leaf({ id: t.l.id, ar: t.l.ar * f }) : join(t.kind, t.kids.map(k => again(k, f, g)), g);
  /* all ways to cut a list into rows and columns (few photos), or many random ones */
  function splits(l, g, kind) {
    if (l.length === 1) return [leaf(l[0])]; const out = [], other = kind === 'c' ? 'r' : 'c';
    const rec = (rest, kids) => { if (!rest.length) { if (kids.length > 1) out.push(join(kind, kids, g)); return; } for (let k = 1; k <= rest.length - (kids.length ? 0 : 1); k++) for (const t of k === 1 ? [leaf(rest[0])] : splits(rest.slice(0, k), g, other)) rec(rest.slice(k), [...kids, t]); };
    rec(l, []); return out;
  }
  function orders(l) { if (l.length < 2) return [l]; return l.flatMap((x, i) => orders([...l.slice(0, i), ...l.slice(i + 1)]).map(r => [x, ...r])); }
  const mix = (l, R) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function chance(l, g, R, kind) {
    if (l.length === 1) return leaf(l[0]); const k = Math.min(l.length, 2 + Math.floor(R() * R() * 4)), cuts = mix([...Array(l.length - 1).keys()].map(i => i + 1), R).slice(0, k - 1).sort((a, b) => a - b), kids = []; let p = 0;
    for (const c of [...cuts, l.length]) { kids.push(chance(l.slice(p, c), g, R, kind === 'c' ? 'r' : 'c')); p = c; } return join(kind, kids, g);
  }
  function trees(l, g, R) { const out = []; if (l.length <= 4) for (const o of orders(l)) out.push(...splits(o, g, 'c'), ...splits(o, g, 'r')); else for (let i = 0; i < 700; i++) out.push(chance(mix(l, R), g, R, i % 2 ? 'c' : 'r')); return out; }
  /* one block in a free place: as big as it goes, or (fill) stretched to the whole place */
  function fit(t, r, g) {
    if (fill) { let lo = .45, hi = 2.2, u = t; for (let i = 0; i < 16; i++) { const m = Math.sqrt(lo * hi); u = again(t, m, g); if (u.a * r.w + u.b > r.h) lo = m; else hi = m; } const cut = Math.abs(Math.log(hi)); return cut > .5 ? null : { c: lay(u, r.x, r.y, r.w, g, []), cut, w: r.w, h: r.h }; }
    let w = r.w, h = t.a * w + t.b; if (h > r.h) { h = r.h; w = (h - t.b) / t.a; } return w > .5 && h > .5 ? { c: lay(t, r.x + (r.w - w) / 2, r.y + (r.h - h) / 2, w, g, []), cut: 0, w, h } : null;
  }
  /* looser styles: up and down, steps, a big one in the middle, more space between */
  function loose(l, r, g) {
    const out = [], n = l.length, row = (k, gg, size = () => 1) => { const s = l.reduce((x, p, i) => x + p.ar * size(i), 0), h = Math.min(r.h * k, (r.w - gg * (n - 1)) / s), w = h * s + gg * (n - 1); let x = r.x + (r.w - w) / 2; return l.map((p, i) => { const c = { id: p.id, x, w: p.ar * h * size(i), h: h * size(i) }; x += c.w + gg; return c; }); };
    const col = (k, gg, size = () => 1) => { const s = l.reduce((x, p, i) => x + size(i) / p.ar, 0), w = Math.min(r.w * k, (r.h - gg * (n - 1)) / s), h = w * s + gg * (n - 1); let y = r.y + (r.h - h) / 2; return l.map((p, i) => { const c = { id: p.id, y, w: w * size(i), h: w * size(i) / p.ar }; y += c.h + gg; return c; }); };
    const ys = (c, f) => out.push(c.map((q, i) => ({ ...q, y: f(q, i) }))), xs = (c, f) => out.push(c.map((q, i) => ({ ...q, x: f(q, i) }))), top = c => { const m = Math.max(...c.map(q => q.h)), t = r.y + (r.h - m) / 2; return { t, m }; };
    if (n <= 6) for (const gg of [g, g * 3]) { const c = row(.7, gg), d = Math.min(r.h - c[0].h, c[0].h * .45), y = r.y + (r.h - c[0].h - d) / 2; ys(c, (q, i) => y + (i % 2 ? d : 0)); ys(c, (q, i) => y + (i % 2 ? 0 : d)); if (n > 2) { ys(c, (q, i) => y + d * i / (n - 1)); ys(c, (q, i) => y + d * (1 - i / (n - 1))); } }
    if (n <= 4) { const c = col(.72, g), m = Math.max(...c.map(q => q.w)), d = Math.min(r.w - m, m * .4), x = r.x + (r.w - m - d) / 2; xs(c, (q, i) => x + (i % 2 ? d : 0)); xs(c, (q, i) => x + (i % 2 ? 0 : d)); if (n > 2) { xs(c, (q, i) => x + d * i / (n - 1)); xs(c, (q, i) => x + d * (1 - i / (n - 1))); } }
    if (n > 2 && n <= 7) { const mid = (n - 1) / 2; for (const f of [i => Math.abs(i - mid) < .6 ? 1 : .68, i => Math.abs(i - mid) < .6 ? .68 : 1, i => 1 - .4 * i / (n - 1), i => .6 + .4 * i / (n - 1)]) { const c = row(1, g, f), { t, m } = top(c); ys(c, q => t + (m - q.h) / 2); ys(c, q => t + m - q.h); ys(c, () => t); } }
    { const c = row(1, g * 4), { t } = top(c); ys(c, () => t); } if (n <= 5) { const c = col(1, g * 4); xs(c, q => r.x + (r.w - q.w) / 2); xs(c, () => r.x + (r.w - Math.max(...c.map(q => q.w))) / 2); }
    return out;
  }
  const MAX = 40;
  function options(ms, all, grow, obs) {
    const g = gap(), { H } = S.size, R = Smart.rnd(ms.length * 31 + 7), list = ms.map(i => ({ id: i.id, ar: i.photo != null ? S.photos[i.photo].ar : i.w / i.h })), n = list.length, pool = [], small = H * (n > 8 ? .07 : n > 5 ? .09 : .12);
    const ok = r => r.w > H * .1 && r.h > H * .1, page = empties(all, obs, g).filter(ok), near = empties(grow, obs, g).filter(ok), places = []; for (const r of [...page.slice(0, 4), ...near.slice(0, 3)]) if (!places.some(q => Math.abs(q.x - r.x) + Math.abs(q.y - r.y) + Math.abs(q.w - r.w) + Math.abs(q.h - r.h) < 1)) places.push(r);
    if (fill && n < 5) for (const r of page.slice(0, 2)) for (const k of [.72, .5]) places.push({ ...r, h: r.h * k, y: r.y + r.h * (1 - k) / 2 }, { ...r, h: r.h * k }, { ...r, y: r.y + r.h * (1 - k), h: r.h * k }, { ...r, w: r.w * k, x: r.x + r.w * (1 - k) / 2 }, { ...r, w: r.w * k }, { ...r, x: r.x + r.w * (1 - k), w: r.w * k });   // not only the whole place
    if (!places.length) return []; const most = Math.max(...places.map(area)), T = trees(list, g, R), free = (c, k = .001) => c.every(a => a.x >= all.x - k && a.y >= all.y - k && a.x + a.w <= all.x + all.w + k && a.y + a.h <= all.y + all.h + k && !obs.some(o => hits(a, o)));
    const add = (c, off = 0) => {
      if (c.some(q => Math.min(q.w, q.h) < small) || !free(c)) return; const a = c.map(area), sum = a.reduce((x, y) => x + y, 0), top = Math.max(...a), q = v => Math.round(v / (H * .035));
      pool.push({ s: (1 - Math.min(1, sum / most)) * 4 + Math.max(0, .45 - Math.min(...a) / (sum / n)) * 4 + off, c, k: c.map(r => [r.x, r.y, r.w, r.h].map(q).join()).sort().join('|'), f: c.map(r => { const b = around(c); return [(r.x - b.x) / b.w, (r.y - b.y) / b.h, r.w / b.w, r.h / b.h].map(v => Math.round(v * 9)).join(); }).sort().join('|'), big: c[a.indexOf(top)].id });
    };
    for (const r of places) { for (const t of T) { const p = fit(t, r, g); if (p) add(p.c, p.cut * 2); } if (!fill) for (const o of n < 4 ? orders(list) : [list, [...list].reverse(), mix(list, R), mix(list, R)]) loose(o, r, g).forEach(c => add(c, .5)); }
    if (n > 1 && obs.length) for (const a of page.slice(0, 4)) {   // an L-shaped place: two blocks that fit together
      const b = empties(all, [...obs, a], g).filter(ok)[0]; if (!b) continue; const k0 = n * area(a) / (area(a) + area(b));
      for (const k of new Set([Math.floor(k0), Math.ceil(k0)].map(k => clamp(k, 1, n - 1)))) for (const l of [list, [...list].reverse()]) { const best = (ls, r) => trees(ls, g, R).slice(0, 200).map(t => fit(t, r, g)).filter(Boolean).sort((x, y) => y.w * y.h - x.w * x.h || x.cut - y.cut).slice(0, 4); const A = best(l.slice(0, k), a), B = best(l.slice(k), b); for (const p of A) for (const q of B) add([...p.c, ...q.c], p.cut + q.cut); }
    }
    /* first every different arrangement, then the same at another size or place, then with another photo as the big one */
    pool.sort((a, b) => a.s - b.s); const out = [], keys = new Set(), forms = new Map(), take = o => { out.push(o); keys.add(o.k); forms.set(o.f, (forms.get(o.f) || 0) + 1); };
    for (const o of pool) if (out.length < MAX && !keys.has(o.k) && !forms.has(o.f)) take(o);
    for (const o of pool) if (out.length < MAX && !keys.has(o.k) && forms.get(o.f) < 3) take(o);
    const done = new Set(out.map(o => o.k + o.big)); for (const o of pool) if (out.length < Math.min(MAX, 28) && !done.has(o.k + o.big)) { done.add(o.k + o.big); out.push(o); }
    return out.map(o => o.c);
  }
  function use(k) {
    const sp = curSp(), ms = chosen(), s = look(); if (!s || !s.list.length) return toast(L('Ee photos-ge bere layout sigalilla', 'No other layout was found for these photos'));
    s.at = ((k % s.list.length) + s.list.length) % s.list.length; snap(true);
    for (const r of s.list[s.at]) { const it = ms.find(i => i.id === r.id); Object.assign(it, { x: r.x, y: r.y, w: r.w, h: r.h, rot: 0, zoom: 1, px: .5, py: .5 }); if (it.cell) it.cell = { x: r.x, y: r.y, w: r.w, h: r.h }; if (fill && it.photo != null) { delete it.cell; People.crop(it); } }
    s.now = where(ms); drawSheet(sp); renderProps();
  }
  const step = d => { const s = look(); if (!s) return; use(s.at < 0 ? (d > 0 ? 0 : s.list.length - 1) : s.at + d); };
  /* the first thing on the right when two or more photos are chosen */
  function panel() {
    const s = look(); if (!s) return ''; const sp = curSp(), n = chosen().length, a = s.view, rest = s.rest.map(o => `<image href="${o.t}" x="${o.r.x}" y="${o.r.y}" width="${o.r.w}" height="${o.r.h}" opacity=".3" preserveAspectRatio="xMidYMid slice"/>`).join(''), pic = Object.fromEntries(chosen().map(i => [i.id, i.photo]));
    return `<div class="pnav partbox"><h3>▦ ${L(`Ee ${n} photos-ge maatra layout`, `Layout for only these ${n} photos`)} <small class="muted">${s.list.length}</small></h3><p class="hint">${L('Ondu layout click maadi. Sheet-alli bere photos haage irutte.', 'Click a layout. The other photos on the sheet stay as they are.')}</p>
      <div class="seg"><button class="small${fill ? '' : ' on'}" data-pf="0">${L('Photo poorti', 'Whole photos')}</button><button class="small${fill ? ' on' : ''}" data-pf="1">${L('Jaaga full (swalpa cut)', 'Fill (cut a little)')}</button></div>
      <div class="partg">${s.list.map((c, k) => `<button data-part="${k}"${k === s.at ? ' class="on"' : ''}><svg viewBox="${a.x} ${a.y} ${a.w} ${a.h}" style="background:${Render.col(sp.bg, sp)}">${rest}${c.map(r => pic[r.id] != null ? `<image href="${S.photos[pic[r.id]].thumb}" x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" preserveAspectRatio="xMidYMid slice"/>` : `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="#bbb"/>`).join('')}</svg></button>`).join('') || `<p class="hint">${L('Illi jaaga saaladu', 'There is not enough room here')}</p>`}</div>
      <div class="btnrow"><button data-partd="-1">◀</button><button data-partd="1">Layout ▶</button></div></div>`;
  }
  function bind(el) {
    el.querySelectorAll('[data-part]').forEach(b => b.onclick = () => use(+b.dataset.part));
    el.querySelectorAll('[data-partd]').forEach(b => b.onclick = () => step(+b.dataset.partd));
    el.querySelectorAll('[data-pf]').forEach(b => b.onclick = () => { fill = b.dataset.pf === '1'; localStorage.setItem('lokk-partfill', fill ? '1' : '0'); st = null; renderProps(); });
  }

  /* ---------- an empty place ---------- */
  /* where a photo of this shape fits best around a point; null = no room there */
  function hole(sp, at, ar, not = []) {
    const { W, H } = S.size, pg = page({ x: at.x, y: at.y, w: 0, h: 0 }), p = { x: clamp(at.x, pg.x + .01, pg.x + pg.w - .01), y: clamp(at.y, pg.y + .01, pg.y + pg.h - .01) };
    const obs = sp.items.filter(i => !not.includes(i) && (isPic(i) || i.kind === 'text')).map(room); let best = null;
    for (const r of empties(pg, obs, gap())) {
      if (p.x < r.x || p.x > r.x + r.w || p.y < r.y || p.y > r.y + r.h) continue;
      const h = Math.min(r.h, r.w / ar), w = h * ar; if (!best || w * h > best.w * best.h) best = { w, h, r };
    }
    if (!best || best.h < H * .12 || best.w < H * .1) return null;
    const { r } = best, z = Math.min(1, H * .62 / best.h, W * .3 / best.w), w = best.w * z, h = best.h * z;
    return z === 1 ? { x: r.x + (r.w - w) / 2, y: r.y + (r.h - h) / 2, w, h } : { x: clamp(p.x - w / 2, r.x, r.x + r.w - w), y: clamp(p.y - h / 2, r.y, r.y + r.h - h), w, h };
  }

  /* ---------- from one sheet to another ---------- */
  let gh = null, roll = null, last = null;
  const sheetAt = e => { const r = main.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return null; const s = document.elementsFromPoint(e.clientX, e.clientY).map(x => x.closest('#main svg[data-sid]')).find(Boolean); return s ? spBySid(s.dataset.sid) : null; };
  const moving = d => (d.mode === 'move' ? [d.it] : d.mode === 'group' ? d.group.map(o => o.i) : []).filter(i => i.kind === 'photo' && i.photo != null);
  function ghost(e, its) {
    if (!gh) { gh = document.createElement('div'); gh.className = 'carry'; gh.innerHTML = its.slice(0, 3).map(i => `<img src="${S.photos[i.photo].thumb}" alt="">`).join('') + (its.length > 1 ? `<b>${its.length}</b>` : ''); document.body.append(gh); }
    gh.style.left = e.clientX + 'px'; gh.style.top = e.clientY + 'px';
  }
  function clear() { if (gh) gh.remove(); gh = null; clearInterval(roll); roll = null; main.querySelectorAll('.sheet.into').forEach(s => s.classList.remove('into')); }
  /* while a photo is dragged: true = it is over another sheet now (its own sheet shows it at the old place) */
  function over(d, e) {
    last = e; const its = moving(d); if (!its.length) return false;
    const r = main.getBoundingClientRect(), near = () => last.clientY < r.top + 40 ? -14 : last.clientY > r.bottom - 40 ? 14 : 0;   // at the edge the sheets roll on
    if (near() && !roll) roll = setInterval(() => { const v = drag && near(); if (!v) { clearInterval(roll); roll = null; } else main.scrollTop += v; }, 16);
    const to = sheetAt(e), away = to && to !== d.sp; main.querySelectorAll('.sheet').forEach(s => s.classList.toggle('into', !!away && s.dataset.sid === to.sid));
    d.to = away ? to : null; if (!away) { if (gh) { gh.remove(); gh = null; } return false; }
    if (d.mode === 'move') Object.assign(d.it, { x: d.orig.x, y: d.orig.y }); else d.group.forEach(o => { o.i.x = o.x; o.i.y = o.y; });
    ghost(e, its); return true;
  }
  /* let go over another sheet: on a photo = the two change places, on an empty place = it fills it */
  function drop(d, e) {
    const to = d.to, from = d.sp, its = moving(d); clear(); if (!to || !its.length) return false;
    const svg = main.querySelector(`svg[data-sid="${to.sid}"]`), g = hitItem(e), hit = g && g.closest('svg') === svg && to.items.find(i => i.id === g.dataset.id), at = svgPt(svg, e), n1 = S.spreads.indexOf(from) + 1, n2 = S.spreads.indexOf(to) + 1;
    if (its.length === 1 && hit && isPic(hit) && hit.photo != null) { hist.undo.pop(); swapPhotos({ sp: from, it: its[0] }, { sp: to, it: hit }); toast(L(`Sheet ${n1} mattu ${n2} photos exchange aaythu`, `Photos of sheets ${n1} and ${n2} changed places`), 6000, true); return true; }
    const take = its.map(i => i.photo); from.items = from.items.filter(i => !its.includes(i)); syncIds(from); let sel = null;
    if (hit && isPic(hit) && hit.photo == null) { Object.assign(hit, { photo: take[0], px: .5, py: .4, zoom: 1 }); if (hit.cell) Smart.refit(hit); else People.crop(hit); sel = take.length === 1 ? hit.id : null; take.shift(); }
    for (const id of take) {
      const q = hole(to, at, S.photos[id].ar) || spot(to, S.photos[id].ar);
      if (q) { const it = photoItem(q, id, { shadow: S.size.H * .003, px: .5, py: .5, user: true }); to.items.push(it); if (its.length === 1) sel = it.id; }
      else { to.ids.push(id); if (to.design === 'blank') to.design = pickDesign(to.ids.length, S.spreads.indexOf(to)); refit(to); build(to); }   // full sheet: a new layout with this photo too
    }
    syncIds(to); S.cur = to.sid; S.sel = sel; S.multi = []; S.crop = false; renderAll();
    toast(L(`${its.length} photo sheet ${n1} → sheet ${n2} hoythu`, `${its.length} photo${its.length > 1 ? 's' : ''} moved from sheet ${n1} to sheet ${n2}`), 6000, true); return true;
  }
  /* the best empty place anywhere on the sheet */
  function spot(sp, ar) {
    const { W, H } = S.size, obs = sp.items.filter(i => isPic(i) || i.kind === 'text').map(room); let b = null;
    for (const x of [W * .25, W * .75]) for (const r of empties(page({ x, y: 0, w: 0, h: 0 }), obs, gap())) { const q = hole(sp, { x: r.x + r.w / 2, y: r.y + r.h / 2 }, ar); if (q && (!b || area(q) > area(b))) b = q; }
    return b && b.h > H * .16 ? b : null;
  }

  /* ---------- standing in line ---------- */
  const u = () => { const s = main.querySelector(`svg[data-sid="${S.cur}"]`), w = s && s.getBoundingClientRect().width; return S.size.W / (w || 900); };   // inches of one screen pixel
  /* pulls a moving box to the edges and middles of the other photos; returns the shift and the lines to show */
  function line(sp, b, not) {
    const { W, H } = S.size, tol = 5 * u(), m = H * .045, others = sp.items.filter(i => !not.includes(i) && isPic(i) && !i.rot), lines = [];
    const X = [[0, 0, H], [m, 0, H], [W / 2, 0, H], [W - m, 0, H], [W, 0, H], [W / 4, 0, H], [W * 3 / 4, 0, H]], Y = [[0, 0, W], [m, 0, W], [H / 2, 0, W], [H - m, 0, W], [H, 0, W]];
    others.forEach(o => { for (const v of [o.x, o.x + o.w / 2, o.x + o.w]) X.push([v, o.y, o.y + o.h]); for (const v of [o.y, o.y + o.h / 2, o.y + o.h]) Y.push([v, o.x, o.x + o.w]); });
    const best = (V, a, s) => { let r = null; for (const v of V) for (const k of [0, .5, 1]) { const d = v[0] - (a + s * k); if (Math.abs(d) < tol && (!r || Math.abs(d) < Math.abs(r.d))) r = { d, v }; } return r; };
    const x = best(X, b.x, b.w), y = best(Y, b.y, b.h), dx = x ? x.d : 0, dy = y ? y.d : 0;
    if (x) lines.push([x.v[0], Math.min(x.v[1], b.y + dy), x.v[0], Math.max(x.v[2], b.y + dy + b.h)]); if (y) lines.push([Math.min(y.v[1], b.x + dx), y.v[0], Math.max(y.v[2], b.x + dx + b.w), y.v[0]]);
    return { dx, dy, lines };
  }
  function lines(sp, l) { const o = main.querySelector(`svg[data-sid="${sp.sid}"] .ovl`); if (o && l.length) o.insertAdjacentHTML('beforeend', l.map(a => `<line class="gline" x1="${a[0]}" y1="${a[1]}" x2="${a[2]}" y2="${a[3]}"/>`).join('')); }
  return { panel, bind, use, step, chosen, hole, over, drop, clear, line, lines, around, u };
})();
