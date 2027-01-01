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
    const b = around(ms.map(room)), pg = page(b), all = around([pg, b]), e = S.size.H * .17, grow = clip({ x: b.x - e, y: b.y - e, w: b.w + 2 * e, h: b.h + 2 * e }, all);
    const others = sp.items.filter(i => !ms.includes(i) && (isPic(i) || i.kind === 'text' || ((i.kind === 'art' || i.kind === 'block') && i.user && !i.bdrop && !i.back && !big(i)))).map(i => ({ p: isPic(i), r: room(i) }));
    const obs = others.filter(o => hits(o.r, grow) && (o.p || area(clip(o.r, b)) < area(o.r) * .25 || !hits(o.r, b))).map(o => o.r);
    st = { key, sid: sp.sid, area: grow, at: -1, now: where(ms), list: options(ms, grow, obs) }; return st;
  }
  const where = ms => Object.fromEntries(ms.map(i => [i.id, { x: i.x, y: i.y, w: i.w, h: i.h }]));
  function options(ms, box, obs) {
    const g = gap(), R = Smart.rnd(ms.length * 31 + 7), list = ms.map(i => ({ id: i.id, ar: i.photo != null ? S.photos[i.photo].ar : i.w / i.h })), n = list.length, out = [], minSide = S.size.H * .08;
    const ok = r => r.w > minSide && r.h > minSide, free = empties(box, obs, g).filter(ok), total = free.length ? Math.max(area(free[0]), area(box) - obs.reduce((s, o) => { const c = clip(o, box); return s + (c.w > 0 && c.h > 0 ? area(c) : 0); }, 0)) : 1;
    const put = (p, r) => { const c = []; Smart.put(p.t, r.x + (r.w - p.w) / 2, r.y + (r.h - p.h) / 2, p.w, g, c); return c.map(q => ({ id: q.l.id, x: q.x, y: q.y, w: q.w, h: q.h })); };
    const add = c => { const a = c.map(area), sum = a.reduce((x, y) => x + y, 0); out.push({ s: (1 - sum / total) * 6 + Math.max(0, .5 - Math.min(...a) / (sum / n)) * 8, c, k: c.map(r => [r.x, r.y, r.w, r.h].map(v => Math.round(v * 2)).join()).sort().join('|') }); };
    for (const r of free.slice(0, 4)) Collage.page(list, r, g, R, fill, null).slice(0, 8).forEach(p => add(put(p, r)));
    if (n > 1 && obs.length) for (const a of free.slice(0, 4)) {   // an L-shaped place: two blocks that fit together
      const b = empties(box, [...obs, a], g).filter(ok)[0]; if (!b || area(b) < total * .07) continue;
      const k0 = n * area(a) / (area(a) + area(b)); for (const k of new Set([Math.floor(k0), Math.ceil(k0)].map(k => clamp(k, 1, n - 1)))) {
        for (const l of [list, [...list].reverse()]) { const A = Collage.page(l.slice(0, k), a, g, R, fill, null).slice(0, 3), B = Collage.page(l.slice(k), b, g, R, fill, null).slice(0, 2); for (const p of A) for (const q of B) add([...put(p, a), ...put(q, b)]); }
      }
    }
    const seen = new Set(), r = []; for (const o of out.sort((a, b) => a.s - b.s)) { if (seen.has(o.k) || r.length >= 14) continue; seen.add(o.k); r.push(o.c); } return r;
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
    const s = look(); if (!s) return ''; const sp = curSp(), n = chosen().length, a = s.area, pic = Object.fromEntries(chosen().map(i => [i.id, i.photo]));
    return `<div class="pnav partbox"><h3>▦ ${L(`Ee ${n} photos-ge maatra layout`, `Layout for only these ${n} photos`)}</h3><p class="hint">${L('Ondu layout click maadi. Sheet-alli bere photos haage irutte.', 'Click a layout. The other photos on the sheet stay as they are.')}</p>
      <div class="seg"><button class="small${fill ? '' : ' on'}" data-pf="0">${L('Photo poorti', 'Whole photos')}</button><button class="small${fill ? ' on' : ''}" data-pf="1">${L('Jaaga full (swalpa cut)', 'Fill (cut a little)')}</button></div>
      <div class="partg">${s.list.map((c, k) => `<button data-part="${k}"${k === s.at ? ' class="on"' : ''}><svg viewBox="${a.x} ${a.y} ${a.w} ${a.h}" style="background:${Render.col(sp.bg, sp)}">${c.map(r => pic[r.id] != null ? `<image href="${S.photos[pic[r.id]].thumb}" x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" preserveAspectRatio="xMidYMid slice"/>` : `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="#bbb"/>`).join('')}</svg></button>`).join('') || `<p class="hint">${L('Illi jaaga saaladu', 'There is not enough room here')}</p>`}</div>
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
