/* Collage first, then the sheet: uploaded photos are put together as a neat collage on plain white (step 1); the chosen
   collage is then shown on the sheets' backgrounds and applied (step 2). No photo is cut. Many photos become several
   collages, one for each sheet. The sheet keeps working like any other: Layout ▶ gives the next collage. */
const Collage = (() => {
  const TRIM = .03, memo = new Map();
  /* height of a tree of photos at width w is a * w + b; every photo is f times as wide as it really is (1 = nothing cut) */
  function size(n, g, f) {
    if (n.l) { n.a = 1 / (n.l.ar * f); n.b = 0; return n; }
    const A = size(n.A, g, f), B = size(n.B, g, f);
    if (n.H) { const T = 1 / A.a + 1 / B.a; n.a = 1 / T; n.b = (A.b / A.a + B.b / B.a - g) / T; } else { n.a = A.a + B.a; n.b = A.b + B.b + g; }
    return n;
  }
  const form = n => n.l ? (n.l.ar >= 1 ? 'w' : 't') : `(${[form(n.A), form(n.B)].sort().join(n.H ? '|' : '/')})`;
  /* good ways to put these photos on one page; fill = the page is filled to its edges and the photos are cut a little */
  function page(list, box, g, R, fill, hero) {
    const out = new Map(), n = list.length;
    for (let q = 0; q < (n < 2 ? 1 : n < 4 ? 160 : 900); q++) {
      const ls = list.map(p => ({ id: p.id, ar: p.ar })); for (let i = n - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [ls[i], ls[j]] = [ls[j], ls[i]]; }
      const t = Smart.tree(ls, box.w / box.h, R, g), key = form(t); let lo = .4, hi = 2.5;
      for (let i = 0; i < 18; i++) { const m = Math.sqrt(lo * hi); size(t, g, m); if (t.a * box.w + t.b > box.h) lo = m; else hi = m; }
      let f = hi; const cut = Math.abs(Math.log(f)); if (fill ? cut > .5 : cut > TRIM) { if (fill) continue; f = 1; }
      size(t, g, f); let w = box.w, h = t.a * w + t.b; if (h > box.h) { h = box.h; w = (h - t.b) / t.a; } if (!(w > .5 && h > .5)) continue;
      const c = []; Smart.put(t, 0, 0, w, g, c); if (c.some(r => !(r.w > .3 && r.h > .3))) continue;
      const ar = c.map(r => r.w * r.h), mean = ar.reduce((x, y) => x + y, 0) / n, me = hero == null ? 0 : ar[c.findIndex(r => r.l.id === hero)] || 0;
      const s = (fill ? cut * 3 : (1 - w * h / (box.w * box.h)) * 3) + Math.max(0, .55 - Math.min(...ar) / mean) * 4 + (me ? (1 - me / Math.max(...ar)) * 3 : 0);
      const old = out.get(key); if (!old || s < old.s - 1e-6) out.set(key, { s, t, w, h, key });
    }
    return [...out.values()].sort((x, y) => x.s - y.s).slice(0, 14);
  }
  /* the good collages of these photos, best first, all really different; side = 'L' / 'R' for one page only */
  function options(list, W, H, side = '', hero = null, fill = false) {
    const id = JSON.stringify([list.map(p => [p.id, +p.ar.toFixed(3)]), W, H, side, hero, !!fill]); if (memo.has(id)) return memo.get(id);
    const m = H * .045, g = H * .014, half = W / 2, bw = half - m * 1.5, bh = H - 2 * m, BL = { x: m, y: m, w: bw, h: bh }, BR = { x: half + m * .5, y: m, w: bw, h: bh }, n = list.length, R = Smart.rnd(n * 31 + 7), all = [];
    const put = (p, b, h) => { const w = (h - p.t.b) / p.t.a, c = []; Smart.put(p.t, b.x + (b.w - w) / 2, b.y + (b.h - h) / 2, w, g, c); return c.map(r => ({ id: r.l.id, x: r.x, y: r.y, w: r.w, h: r.h })); };
    if (side) page(list, side === 'L' ? BL : BR, g, R, fill, hero).forEach(p => all.push({ s: p.s, key: p.key, c: put(p, side === 'L' ? BL : BR, p.h) }));
    else {
      const sets = [], mid = n / 2; for (let k = 0; k <= n; k++) if (n < 2 || (k && k < n && Math.abs(k - mid) <= 1.5)) { const o = Math.abs(k - mid) * .05; sets.push([list.slice(0, k), list.slice(k), o]); if (n > 1) sets.push([list.slice(k), list.slice(0, k), o + .12]); }   // the pages the other way round too
      const big = list.find(p => p.id === hero), rest = list.filter(p => p !== big); if (big && n > 2) sets.push([[big], rest, 0], [rest, [big], 0]);
      for (const [l1, l2, off] of sets) {
        if (!l1.length || !l2.length) { const b = l1.length ? BL : BR; page(l1.length ? l1 : l2, b, g, R, fill, hero).forEach(p => all.push({ s: p.s, key: (l1.length ? 'L' : 'R') + p.key, c: put(p, b, p.h) })); continue; }
        for (const p of page(l1, BL, g, R, fill, hero)) for (const q of page(l2, BR, g, R, fill, hero)) {
          const lo = Math.min(p.h, q.h), hi = Math.max(p.h, q.h), even = lo / hi > .84, hp = even ? lo : p.h, hq = even ? lo : q.h;   // both pages in one line when they are nearly as high
          const c = [...put(p, BL, hp), ...put(q, BR, hq)], a = c.map(r => r.w * r.h), sum = a.reduce((x, y) => x + y, 0), me = hero == null ? 0 : a[c.findIndex(r => r.id === hero)];
          const pc = [[p, hp], [q, hq]].map(([o, h]) => (h - o.t.b) / o.t.a * h / (bw * bh));
          all.push({ s: pc.reduce((x, v) => x + Math.max(0, .6 - v) * 5, 0) + (fill ? p.s + q.s : (1 - sum / (2 * bw * bh)) * 6) + (even ? 0 : .25 + (1 - lo / hi) * 1.5) + Math.max(0, .55 - Math.min(...a) / (sum / n)) * 8 + (me ? (1 - me / Math.max(...a)) * 6 : 0) + off, key: [p.key, q.key].join(' '), c });
        }
      }
    }
    if (fill && !all.length) { const o = options(list, W, H, side, hero); memo.set(id, o); return o; }   // these photos can not fill the pages
    const r = [], seen = {}; for (const o of all.sort((a, b) => a.s - b.s)) { if (seen[o.key] || r.length > 15 || (r.length > 5 && o.s > all[0].s + 1.7)) continue; seen[o.key] = 1; r.push(o.c); }
    if (memo.size > 200) memo.clear(); memo.set(id, r); return r;
  }
  const photo = (r, H) => ({ id: uid(), kind: 'photo', x: r.x, y: r.y, w: r.w, h: r.h, rot: 0, photo: r.id, px: .5, py: .5, zoom: 1, shape: 'rect', border: 0, borderColor: '#ffffff', shadow: H * .003, bw: false, fade: 0, blur: 0, opacity: 1 });

  /* the background of a sheet: page picture and corner flowers of a premium sheet */
  function under(look, W, H) {
    const l = (window.PM2_LOOKS || [])[look]; if (!l) return [];
    const [, bd, , corner = []] = l, out = [], D = Smart.deco;
    if (typeof bd === 'number') out.push(D({ asset: null, bd, bdesign: true, x: 0, y: 0, w: W, h: H }));
    else if (S.assets.get(bd)) out.push(D({ asset: bd, cover: true, bdesign: true, x: 0, y: 0, w: W / 2, h: H }), D({ asset: bd, cover: true, bdesign: true, flip: true, x: W / 2, y: 0, w: W / 2, h: H }));
    if (corner[0]) { Smart.element(out, corner[0], 0, 0, H * .3, false, false); Smart.element(out, corner[1] || corner[0], W, H, H * .3, true, true); }
    return out;
  }
  DESIGNS.collage = { name: '▦ Collage', hidden: true, exact: true, build({ list, W, H, v = 0, hero = null, sp = null }) {
    const c = (sp && sp.col) || {}, mine = sp ? sp.items.filter(i => i.user && i.kind === 'photo') : [], onL = mine.some(i => i.x + i.w / 2 < W / 2), onR = mine.some(i => i.x + i.w / 2 >= W / 2);
    const o = options(list, W, H, c.side || (onL && !onR ? 'R' : onR && !onL ? 'L' : ''), hero, c.fill), r = o.length ? o[((v % o.length) + o.length) % o.length] : [];
    return { bg: '#ffffff', items: [...under(c.look, W, H), ...r.map(p => { const it = photo(p, H); if (c.fill) People.crop(it); else it.cell = { x: p.x, y: p.y, w: p.w, h: p.h }; return it; })], exact: true };
  } };

  /* ---------- the window ---------- */
  let G = [], gi = 0, step = 1, target = 'new', fill = false, out = [];   // out = photos taken off every sheet in this window
  const looks = () => { const P = window.PM2_LOOKS || []; return [{ name: L('BiLi (plain)', 'Plain white') }, ...P.map((l, i) => ({ name: l[0], look: i })).filter(l => typeof P[l.look][1] === 'number' || S.assets.get(P[l.look][1])), ...NewSheets.backs.map((b, i) => ({ name: b.name, back: i }))]; };
  function sheet(g, lk) {   // the finished sheet of a collage
    const sp = { sid: uid(), ids: [...g.ids], design: 'collage', v: g.v, accent: g.acc || (g.acc = autoAccent(g.ids)), bg: '#ffffff', items: [], col: { side: g.side, look: lk && lk.look, fill } };
    if (g.hero != null) sp.hero = g.hero;
    if (lk && lk.back != null) sp.items.push(...NewSheets.make(lk.back, 'F'));
    build(sp, 0); return sp;
  }
  /* pages of the sheet you are on that have no photo and no photo place yet */
  function room() {
    const sp = curSp(); if (!sp || G.length > 1) return [];
    const p = sp.items.filter(i => i.kind === 'photo' && !i.back), h = S.size.W / 2, l = !p.some(i => i.x < h - .05), r = !p.some(i => i.x + i.w > h + .05);
    return [...(l && r ? ['F'] : []), ...(l ? ['L'] : []), ...(r ? ['R'] : [])];
  }
  function onto(sp, g, side) {   // as one piece on a page of a sheet that is there
    const o = options(list(g), S.size.W, S.size.H, side === 'F' ? '' : side, g.hero, fill), c = o[g.v % o.length], grp = 'g' + uid();
    sp.items.push(...c.map(r => { const it = photo(r, S.size.H); if (fill) People.crop(it); return { ...it, grp, user: true }; })); syncIds(sp); return sp;
  }
  const list = g => g.ids.map(id => ({ id, ar: S.photos[id].ar })), opts = g => options(list(g), S.size.W, S.size.H, g.side, g.hero, fill);
  function groups(ids, n) {
    const L0 = looks(), at = S.spreads.length, a = n ? Pro.split(ids, n) : ids.length <= 8 ? [ids] : Pro.group(ids);
    G = a.filter(x => x.length).map((x, i) => ({ ids: x, v: 0, side: '', hero: x.find(id => S.photos[id].star) ?? null, look: L0.length > 1 ? 1 + ((at + i) * 13) % (L0.length - 1) : 0 }));
    gi = 0; target = 'new';
  }
  function open(ids) {
    ids = ids.filter(id => S.photos[id] && !S.photos[id].removed); if (!ids.length) return toast(L('Modalu photos upload maadi', 'Add photos first'));
    out = []; groups(sortedIds(ids)); step = 1; draw(); const m = $('#modal'); m.hidden = false; m.onclick = click; m.ondblclick = null; m.onkeydown = null; m.ondragover = over; m.ondrop = drop; m.onwheel = wheel;
  }
  function draw() {
    const m = $('#modal'), g = G[gi], many = G.length > 1, all = G.reduce((s, x) => s + x.ids.length, 0), rm = step === 2 ? room() : [], sn = curSp() ? S.spreads.indexOf(curSp()) + 1 : 0; if (target !== 'new' && !rm.includes(target)) target = 'new';
    const chips = many ? `<div class="colg">${G.map((x, i) => `<button class="colc${i === gi ? ' on' : ''}" data-g="${i}"><span class="ipv" data-gp="${i}" style="aspect-ratio:${S.size.W}/${S.size.H}"></span>${i + 1}</button>`).join('')}</div>` : '';
    const ratio = `style="aspect-ratio:${S.size.W}/${S.size.H}"`, O = opts(g), K = looks(), pageName = { F: L('eradu pages', 'both pages'), L: 'Left page', R: 'Right page' };
    m.innerHTML = `<div class="box wide col"><div class="head"><b>▦ ${step === 1 ? L('1 · Collage aarisi', '1 · Choose a collage') : L('2 · Sheet aarisi', '2 · Choose a sheet')}</b><span class="muted">${g.ids.length} photos${many ? ` · Collage ${gi + 1} / ${G.length}` : ''}</span><span class="sp"></span>
      ${step === 1 && all > 1 ? `<span class="coln">Collages <button class="small" data-n="-1"${G.length < 2 ? ' disabled' : ''}>−</button><b>${G.length}</b><button class="small" data-n="1"${G.length >= all ? ' disabled' : ''}>+</button></span>` : ''}<button data-c="close">✕</button></div>${chips}
      ${strips()}${step === 1 ? `<div class="seg itarget">${[['', 'Full sheet'], ['L', 'Left page'], ['R', 'Right page']].map(([k, n]) => `<button class="small${g.side === k ? ' on' : ''}" data-s="${k}">${n}</button>`).join('')}</div>
        <div class="seg itarget"><button class="small${fill ? '' : ' on'}" data-f="0">${L('Photo poorti (cut illa)', 'Whole photos (nothing cut)')}</button><button class="small${fill ? ' on' : ''}" data-f="1">${L('Page full (swalpa cut)', 'Full pages (cut a little)')}</button></div>
        <div class="igrid">${O.map((o, k) => `<div class="iopt${k === g.v % O.length ? ' on' : ''}" data-k="${k}"><div class="ipv" data-o="${k}" ${ratio}></div></div>`).join('')}</div>`
      : `${rm.length ? `<div class="seg itarget"><button class="small${target === 'new' ? ' on' : ''}" data-t="new">${L('Hosa sheet', 'New sheet')}</button>${rm.map(k => `<button class="small${target === k ? ' on' : ''}" data-t="${k}">Sheet ${sn} · ${pageName[k]}</button>`).join('')}</div>` : ''}
        <div class="igrid">${target === 'new' ? K.map((l, k) => `<div class="iopt${k === g.look ? ' on' : ''}" data-l="${k}"><div class="ipv" data-lp="${k}" ${ratio}></div><span>${l.name}</span></div>`).join('') : `<div class="iopt on"><div class="ipv" data-tp="1" ${ratio}></div><span>Sheet ${sn}</span></div>`}</div>`}
      <div class="btnrow ifoot"><span class="muted">${step === 1 ? L('Mele photo click maadidre adu dodda aagutte', 'Click a photo above to make it the big one') : L('Background aamele kooda badlaayisabahudu', 'The background can be changed later too')}</span><span class="sp"></span>${step === 1 ? `<button class="primary big" data-c="next">${L('Sheet-ge apply maadi ▶', 'Apply to a sheet ▶')}</button>` : `<button data-c="back">◀ Collage</button><button class="primary big" data-c="ok">✓ ${many ? L(`Ella ${G.length} sheets ready maadi`, `Make all ${G.length} sheets`) : L('Apply maadi', 'Apply')}</button>`}</div></div>`;
    const svg = sp => Render.svgSpread(sp, S.size.W, S.size.H), grid = m.querySelector('.igrid');
    Sheets.lazy(grid, '[data-o]', el => svg(sheet({ ...g, v: +el.dataset.o })));
    Sheets.lazy(grid, '[data-lp]', el => svg(sheet(g, K[+el.dataset.lp])));
    Sheets.lazy(grid, '[data-tp]', () => svg(onto({ ...structuredClone(curSp()), sid: uid() }, g, target)));
    if (many) { Sheets.lazy(m.querySelector('.colg'), '[data-gp]', el => { const x = G[+el.dataset.gp]; return svg(sheet(x, step === 2 ? K[x.look] : null)); }); m.querySelector('.colc.on').scrollIntoView({ block: 'nearest', inline: 'center' }); }
    const cur = grid.querySelector('.iopt.on'); if (cur && step === 2) grid.scrollTop = Math.max(0, cur.offsetTop - grid.offsetTop - 60);
  }
  /* the photos of this sheet, and under them the photos of the other sheets: pull one up to use it here */
  function strips() {
    const g = G[gi], im = (id, x = '') => `<span class="cph${x}" data-cp="${id}"><img src="${S.photos[id].thumb}" data-photo="${id}" alt="" loading="lazy">`, rest = [...G.keys()].filter(i => i > gi).concat([...G.keys()].filter(i => i < gi));
    return `<div class="istrip cols" data-strip="here">${g.ids.map(id => im(id, g.hero === id ? ' on' : '') + `<button data-rm="${id}" title="${L('Ee sheet-inda tegi', 'Take off this sheet')}">✕</button></span>`).join('')}</div>` +
      (rest.length || out.length ? `<div class="cmore"><span class="muted">${L('Bere sheets photos: eLedu mele biDi, athava click maadi', 'Photos of the other sheets: pull one up here, or click it')}</span><div class="istrip" data-strip="more">${out.length ? `<b>${L('Tegediddu', 'Taken off')}</b>${out.map(id => im(id) + '</span>').join('')}` : ''}${rest.map(i => `<b>${i + 1}</b>${G[i].ids.map(id => im(id) + '</span>').join('')}`).join('')}</div></div>` : '');
  }
  const home = id => G.findIndex(g => g.ids.includes(id));
  /* to = a sheet of this window, or -1 = off every sheet; on = the photo it was dropped on: the two change places */
  function carry(id, to, on = null) {
    const from = home(id); if (from === to || (from < 0 && to < 0)) return; const g = G[gi], keep = document.querySelector('#modal [data-strip=more]')?.scrollLeft || 0;
    if (from >= 0) { const k = G[from].ids.indexOf(id); if (on != null && to >= 0) G[from].ids[k] = on; else G[from].ids.splice(k, 1); G[from].v = 0; if (G[from].hero === id) G[from].hero = null; } else out = out.filter(x => x !== id);
    if (to < 0) out.push(id); else { const q = G[to]; if (on != null) { q.ids[q.ids.indexOf(on)] = id; if (q.hero === on) q.hero = null; if (from < 0) out.push(on); } else q.ids.push(id); q.v = 0; }
    if (G.length > 1) G = G.filter(x => x.ids.length); else if (!g.ids.length) { g.ids.push(id); out = out.filter(x => x !== id); toast(L('Kadeya photo tegeyokke aagalla', 'The last photo can not be taken off')); }
    gi = Math.max(0, G.includes(g) ? G.indexOf(g) : Math.min(gi, G.length - 1)); draw(); const s = document.querySelector('#modal [data-strip=more]'); if (s) s.scrollLeft = keep;
  }
  const mine = () => !!$('#modal').querySelector('.box.col') && !$('#modal').hidden;
  function over(e) { if (!mine()) return; e.preventDefault(); const t = e.target.closest('[data-g],[data-cp],[data-strip=more]'); $('#modal').querySelectorAll('.drp').forEach(x => x !== t && x.classList.remove('drp')); if (t) t.classList.add('drp'); }
  function drop(e) {
    if (!mine()) return; e.preventDefault(); e.stopPropagation(); document.body.classList.remove('dragover'); $('#modal').querySelectorAll('.drp').forEach(x => x.classList.remove('drp'));
    const d = e.dataTransfer.getData('text/plain'); if (!d.startsWith('photo:')) return; const id = +d.slice(6), chip = e.target.closest('[data-g]'), p = e.target.closest('[data-strip=here] [data-cp]'), more = e.target.closest('[data-strip=more]');
    if (home(id) < 0 && !out.includes(id)) return;
    if (chip) carry(id, +chip.dataset.g); else if (more) { if (home(id) === gi) carry(id, -1); } else if (e.target.closest('.box.col')) carry(id, gi, p && +p.dataset.cp !== id ? +p.dataset.cp : null);
  }
  function wheel(e) { const s = e.target.closest('.istrip,.colg'); if (s && mine() && !e.shiftKey && s.scrollWidth > s.clientWidth) { e.preventDefault(); s.scrollLeft += e.deltaY; } }
  /* only the mark moves: the list keeps its place */
  function mark(t) {
    const m = $('#modal'), g = G[gi]; m.querySelectorAll('.igrid .iopt').forEach(x => x.classList.toggle('on', x === t));
    const p = m.querySelector(`[data-gp="${gi}"]`); if (p) p.innerHTML = Render.svgSpread(sheet(g, step === 2 ? looks()[g.look] : null), S.size.W, S.size.H);
  }
  function click(e) {
    const m = $('#modal'), t = e.target.closest('[data-c],[data-g],[data-n],[data-rm],[data-cp],[data-s],[data-k],[data-l],[data-t],[data-f]'), g = G[gi]; if (!t || !m.contains(t)) return; const d = t.dataset;
    if (d.c === 'close') { m.hidden = true; m.innerHTML = ''; toast(L('Photos library-alli ive. Beku andaaga "▦ Collage" ottiri', 'The photos are in the library. Press "▦ Collage" when you want'), 5000); }
    else if (d.c === 'next') { step = 2; draw(); } else if (d.c === 'back') { step = 1; draw(); } else if (d.c === 'ok') apply();
    else if (d.g) { gi = +d.g; draw(); }
    else if (d.n) { groups(G.flatMap(x => x.ids), G.length + +d.n); draw(); }
    else if (d.rm) carry(+d.rm, -1);
    else if (d.cp) { const id = +d.cp; if (!g.ids.includes(id)) return carry(id, gi); g.hero = g.hero === id ? null : id; g.v = 0; draw(); }
    else if (d.s != null) { g.side = d.s; g.v = 0; draw(); }
    else if (d.k) { g.v = +d.k; mark(t); } else if (d.l) { g.look = +d.l; mark(t); }
    else if (d.f) {
      fill = d.f === '1'; G.forEach(x => { x.v = 0; }); draw();
      if (fill) { const was = G; People.look(G.flatMap(x => x.ids)).then(() => { if (!m.hidden && fill && G === was && m.querySelector('.box.col')) draw(); }).catch(e => console.error(e)); }   // faces stay inside the cut
    }
    else if (d.t) { target = d.t; draw(); }
  }
  function apply() {
    const m = $('#modal'), K = looks(), n = G.length; let sp; snap(true);
    if (target !== 'new' && curSp()) { sp = onto(curSp(), G[0], target); }
    else { const made = G.map(g => sheet(g, K[g.look])); S.spreads.push(...made); sp = made[0]; }
    S.pick.clear(); S.cur = sp.sid; S.sel = null; S.multi = []; S.tab = 'elements'; m.hidden = true; m.innerHTML = ''; renderAll();
    const el = main.querySelector(`.sheet[data-sid="${sp.sid}"]`); if (el) el.scrollIntoView({ block: 'start', behavior: 'smooth' });
    toast(n > 1 ? L(`${n} sheets ready`, `${n} sheets are ready`) : L('Collage sheet-ge apply aaythu', 'The collage is on the sheet'), 6000, true);
  }
  /* the button in the Photos tab: ticked photos, else the ones not used yet */
  const waiting = () => { if (S.pick.size) return [...S.pick]; const u = usedCounts(); return (S.fview ? folderPhotos(S.fview) : albumPhotos()).filter(p => !u.has(p.id)).map(p => p.id); };
  return { open, options, waiting, page };
})();
