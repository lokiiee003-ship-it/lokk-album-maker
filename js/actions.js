/* Everything the assistant can do in the album, as small named actions: { do: 'add_text', text: 'Our Day', sheet: 2 }.
   Both the AI and the built-in word rules produce these. Each action answers { ok, msg }. One message = one Undo step. */
const Act = (() => {
  const no = (k, e) => { throw Object.assign(new Error(L(k, e)), { soft: true }); };
  const int = v => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : null; };
  const list = v => (Array.isArray(v) ? v : v == null ? [] : [v]).map(int).filter(n => n != null);
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

  /* ---------- what an action talks about ---------- */
  const lib = () => livePhotos();                                   // library number = position in this list, from 1
  const numOf = id => lib().findIndex(p => p.id === id) + 1;
  const byNum = n => { const p = lib()[n - 1]; return p ? p.id : null; };
  const sheetNo = sp => S.spreads.indexOf(sp) + 1;
  /* photos of a sheet in reading order: from the left, top to bottom */
  const placed = sp => sp.items.filter(i => i.kind === 'photo').sort((a, b) => { const q = S.size.W * .09, d = (a.x + a.w / 2) - (b.x + b.w / 2); return Math.abs(d) < q ? a.y - b.y : d; });
  function sheets(a) {
    const v = a.sheet, all = S.spreads; if (!all.length) no('Innu sheets illa. Modalu photos upload maadi.', 'There are no sheets yet. Upload photos first.');
    if (v === 'all') return all.slice(); if (v === 'last') return [all[all.length - 1]];
    if (v == null || v === '' || v === 'current') return [curSp()];
    const ns = list(v), out = ns.map(n => all[n - 1]).filter(Boolean);
    if (!out.length) no(`Sheet ${ns.join(', ')} illa (ottu ${all.length}).`, `There is no sheet ${ns.join(', ')} (${all.length} in all).`);
    return out;
  }
  const one = a => sheets(a)[0];
  /* photo items an action is for: place = number on the sheet, photo = library number, 'all', else what is selected */
  function targets(a, sp, all) {
    const P = placed(sp);
    if (a.place === 'all' || a.photo === 'all' || a.photos === 'all') return P;
    if (a.place != null) { const r = list(a.place).map(n => P[n - 1]).filter(Boolean); if (!r.length) no(`Sheet ${sheetNo(sp)}-alli photo ${a.place} illa (${P.length} ide).`, `Sheet ${sheetNo(sp)} has no photo ${a.place} (it has ${P.length}).`); return r; }
    const nums = list(a.photo ?? a.photos); if (nums.length) { const ids = nums.map(byNum), r = P.filter(i => ids.includes(i.photo)); if (!r.length) no(`Photo ${nums.join(', ')} sheet ${sheetNo(sp)}-alli illa.`, `Photo ${nums.join(', ')} is not on sheet ${sheetNo(sp)}.`); return r; }
    if (sp === curSp()) { const m = multiItems().filter(i => i.kind === 'photo'); if (m.length) return m; const it = selItem(); if (it && it.kind === 'photo') return [it]; }
    if (all) return P;
    return no('Yaava photo? Sheet mele photo click maadi, athava "2 ne photo" anta heli.', 'Which photo? Click it on the sheet, or say "photo 2".');
  }
  function photoIds(a, want = a.photos) {
    if (want === 'all') return sortedIds(albumPhotos().map(p => p.id));
    if (want === 'unused') { const u = usedCounts(); return sortedIds(albumPhotos().filter(p => !u.has(p.id)).map(p => p.id)); }
    if (want === 'people') return lib().filter(p => People.score(p) > 0).map(p => p.id);
    if (want === 'selected' || want == null) return [...S.pick].filter(id => S.photos[id] && !S.photos[id].removed);
    return list(want).map(byNum).filter(id => id != null);
  }
  const COL = { silver: '#c0c4c9', wine: '#722f37', ivory: '#fffff0', mint: '#b8e0d2', sky: '#8ec5e8', violet: '#7f5fc4', magenta: '#c2488f', coral: '#f08a72', mustard: '#d6a53a' };
  function colour(v) {
    if (!v) return null; v = String(v).trim().toLowerCase();
    if (/^#[0-9a-f]{6}$/.test(v)) return v; if (/^#[0-9a-f]{3}$/.test(v)) return '#' + v.slice(1).replace(/./g, c => c + c);
    const w = v.replace(/^(light|dark) /, ''), c = COLW[w] || COL[w]; if (!c) return /accent|sheet/.test(v) ? '@accent' : null;
    if (/^light /.test(v)) return Color.palette(c).light; if (/^dark /.test(v)) return Color.palette(c).dark; return c;
  }
  const needColour = v => colour(v) || no(`"${esc(v || '')}" colour gottaaglilla.`, `I don't know the colour "${esc(v || '')}".`);
  function spot(pos, w, h) {   // where something new goes
    const { W, H } = S.size, p = String(pos || '').toLowerCase(), m = H * .06;
    let cx = /left/.test(p) ? W * .25 : /right/.test(p) ? W * .75 : W / 2, cy = /top/.test(p) ? m + h / 2 : /bottom/.test(p) ? H - m - h / 2 : H / 2;
    if (/corner/.test(p)) cx = /left/.test(p) ? m + w / 2 : W - m - w / 2;
    if (!p) { cx = W * .75; cy = H * .2; }
    return { x: Math.min(W - w - .05, Math.max(.05, cx - w / 2)), y: cy - h / 2 };
  }
  const show = sp => { S.cur = sp.sid; S.sel = null; S.multi = []; S.crop = false; };
  const where = L2 => L2.length === S.spreads.length && L2.length > 1 ? L('ella sheets', 'all sheets') : 'sheet ' + L2.map(sheetNo).join(', ');
  const textItem = (a, sp) => { const it = selItem(); if (it && it.kind === 'text' && sp === curSp()) return it; const T = sp.items.filter(i => i.kind === 'text'); const q = a.find && String(a.find).toLowerCase(); return (q && T.find(i => i.text.toLowerCase().includes(q))) || T[(int(a.which) || T.length) - 1]; };
  function styleText(it, a) {
    const { H } = S.size, p = TEXT_PRESETS[a.style], cx = it.x + it.w / 2;
    if (p) Object.assign(it, { font: p.font, size: p.size * H, color: p.color, weight: p.weight || 400, italic: !!p.italic, spacing: p.spacing || 0, lh: p.lh || 1.15, upper: !!p.upper, shadow: !!p.shadow, stroke: p.stroke || 0, strokeColor: p.strokeColor || '#000000', fillOpacity: p.fillOpacity ?? 1 });
    if (a.font) { const f = FONTS.find(f => f.toLowerCase() === String(a.font).toLowerCase()) || FONTS.find(f => f.toLowerCase().includes(String(a.font).toLowerCase())); if (f) it.font = f; }
    if (a.color) it.color = needColour(a.color);
    if (a.size === 'bigger') it.size *= 1.25; else if (a.size === 'smaller') it.size /= 1.25; else if (+a.size > 3) it.size = Math.min(600, +a.size) / 72;
    if (a.bold != null) it.weight = a.bold ? 700 : 400; if (a.italic != null) it.italic = !!a.italic;
    fitText(it); it.x = cx - it.w / 2;
    if (a.position) Object.assign(it, spot(a.position, it.w, it.h));
  }
  const wide = it => { const m = S.size.W * .92; if (it.w > m) { const c = it.x + it.w / 2; it.size *= m / it.w; fitText(it); it.x = c - it.w / 2; } };

  /* ---------- the actions ---------- */
  const A = {
    async album(a) {
      const pick = a.photos === 'selected' || (a.photos == null && S.pick.size) ? photoIds(a, 'selected') : null;
      let ids = pick && pick.length ? sortedIds(pick) : Array.isArray(a.photos) || a.photos === 'unused' || a.photos === 'people' ? photoIds(a) : photoIds(a, 'all');
      if (!ids.length) no('Photos illa. Modalu upload maadi.', 'There are no photos. Upload some first.');
      const have = ids.length, cnt = int(a.count); if (cnt && cnt < have) ids = ids.slice(0, cnt);
      const per = int(a.per_sheet), N = per ? Math.ceil(ids.length / per) : int(a.sheets) || Math.max(1, Math.round(ids.length / 6));
      if (a.shuffle) for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
      Assist.hide(); S.pick.clear(); const made = makeAlbumN(N, { ids, add: a.keep != null ? !!a.keep : !!(pick && pick.length) || a.photos === 'unused' });
      return L(`${ids.length} photos → ${made} sheets ready`, `${ids.length} photos → ${made} sheets ready`) + (cnt > have ? L(` (${cnt} keLidri, ${have} ide)`, ` (you asked for ${cnt}, there are ${have})`) : '');
    },
    async choices(a) {   // several designs to pick from
      let ids, sid = null, hero; const n = int(a.count), given = photoIds(a), sp = curSp();
      if (a.sheet != null) { const s = one(a); ids = freeIds(s); sid = s.sid; show(s); }
      else if (given.length && (!n || n <= given.length)) ids = n ? given.slice(0, n) : given;
      else if (n) ids = Assist.source(n).ids;
      else if (sp) { ids = freeIds(sp); sid = sp.sid; }
      if (!ids || !ids.length) no('Yeshtu photos anta heli, athava photos select maadi.', 'Say how many photos, or select some.');
      if (a.highlight != null) hero = a.highlight === true ? ids[0] : sid ? (placed(spBySid(sid))[int(a.highlight) - 1] || {}).photo ?? ids[0] : ids.includes(byNum(int(a.highlight))) ? byNum(int(a.highlight)) : ids[int(a.highlight) - 1] ?? ids[0];
      if (!Assist.show(ids, { hero, side: side(a.side), n: int(a.designs) || 5, sid })) no(`${ids.length} photos-ge design sigalilla.`, `No design found for ${ids.length} photos.`);
      return L(`${ids.length} photos-ge designs keLage ide, bekaadudanna click maadi`, `Designs for ${ids.length} photos are below, click the one you want`) + (n > ids.length ? L(` (${n} keLidri, ${ids.length} photo ide)`, ` (you asked for ${n}, there are ${ids.length})`) : '');
    },
    async design(a) {
      const L2 = sheets(a), q = String(a.name || a.which || 'next').toLowerCase();
      for (const sp of L2) {
        const ids = freeIds(sp); snap(true);
        const t = !/^(next|prev|previous|random|other|different)$/.test(q) && S.templates.find(t => t.name.toLowerCase() === q) || S.templates.find(t => t.name.toLowerCase() === 'sheet ' + q || t.name.toLowerCase() === 'creation ' + q);
        const k = Object.keys(DESIGNS).find(k => k === q || DESIGNS[k].name.toLowerCase() === q) || Object.keys(DESIGNS).find(k => !/^(next|prev|previous|random|other|different)$/.test(q) && DESIGNS[k].name.toLowerCase().includes(q));
        if (q === 'premium' || q === '4x6') { const K = Basic.prem().filter(k => q === '4x6' ? k.startsWith('pm2_') : DESIGNS[k].exact); Frames.unbox(sp); sp.design = K[(K.indexOf(sp.design) + 1 + (K.includes(sp.design) ? 0 : S.spreads.indexOf(sp) * 7)) % K.length]; sp.v = 0; build(sp); }
        else if (t) { Sheets.set(sp, t, tplSlots(t) !== ids.length); build(sp); }
        else if (k) { sp.design = k; sp.v = 0; build(sp); }
        else if (a.name && !/^(next|prev|previous|random|other|different)$/.test(q)) { hist.undo.pop(); no(`"${esc(a.name)}" design illa.`, `There is no design called "${esc(a.name)}".`); }
        else if (/prev/.test(q)) nextLayout(sp, -1);
        else { const c = Sheets.cands(ids, { hero: heroFor(sp, ids) }).filter(c => !c.drop && 'tpl:' + c.t.id !== sp.design); if (!c.length) { nextLayout(sp, 1); continue; } const pick = c[Math.floor(Math.random() * Math.min(6, c.length))]; Sheets.set(sp, pick.t, pick.adapt); build(sp); }
      }
      show(L2[0]); return L(`${where(L2)}: hosa design`, `${where(L2)}: new design`);
    },
    async highlight(a) {
      const sp = one(a), P = placed(sp), it = a.place != null || a.photo != null || (selItem() && selItem().kind === 'photo' && sp === curSp()) ? targets(a, sp)[0] : null;
      if (!it) { S.hlWait = { side: side(a.side), n: 5 }; return L('Yaava photo dodda aagbeku? Sheet mele aa photo click maadi', 'Which photo should be big? Click it on the sheet'); }
      if (it.photo == null) no('Aa jaaga khaali ide.', 'That place is empty.');
      show(sp); return Assist.highlight(it.photo, side(a.side), int(a.designs) || 5);
    },
    async select(a) {
      const w = a.photos ?? 'all'; if (w === 'none') { S.pick.clear(); return L('Selection clear aaythu', 'Selection cleared'); }
      let ids = photoIds(a, w === 'selected' ? 'all' : w); const n = int(a.count); if (n) ids = ids.slice(0, n);
      if (!ids.length) no('Anta photos sigalilla.', 'No such photos.'); if (!a.add) S.pick.clear(); ids.forEach(i => S.pick.add(i)); S.tab = a.open === 'designs' ? 'designs' : 'photos';
      return L(`${ids.length} photos select aagive`, `${ids.length} photos selected`);
    },
    async add_photo(a) {
      if (!lib().length) no('Modalu photos upload maadi.', 'Upload photos first.');
      const named = a.photos ?? (a.photo != null ? [a.photo] : undefined); let ids = photoIds(a, named); if (named != null && !ids.length) no(`Photo ${list(named).join(', ')} library-alli illa.`, `Photo ${list(named).join(', ')} is not in the library.`);
      if (!S.spreads.length) return A.choices(ids.length ? { photos: ids.map(numOf) } : { count: int(a.count) || 1 });
      const sp = one(a), want = clamp(int(a.count) || 1, 1, 60), same = sp === curSp(), sel = same ? selItem() : null;
      if (!ids.length) {   // none named: the next ones that are not used yet, else others that are not on this sheet
        const on = new Set(sp.items.map(i => i.photo)), u = photoIds(a, 'unused').filter(i => !on.has(i)), rest = sortedIds(lib().map(p => p.id)).filter(i => !on.has(i) && !u.includes(i)); ids = [...u, ...rest].slice(0, want);
        if (!ids.length) no('Ella photos ee sheet-alle ide. Hosa photo upload maadi.', 'Every photo is already on this sheet. Upload another one.');
      } else if (named == null && int(a.count)) ids = ids.slice(0, want);
      const G = sp.items.filter(i => i.grp && sp.items.some(p => p.grp === i.grp && p.kind === 'photo')), lay = sel && G.includes(sel) ? sel : a.into === 'layout' && G.length ? G.find(i => i.kind === 'photo' && i.photo == null) || G[G.length - 1] : null; let last = null;
      if (!same) show(sp); snap(true);
      for (const id of ids) {
        if (sel && !sel.grp && sel.kind === 'photo' && sel.photo == null) { replacePhoto(sp, sel, id); last = sel; }
        else if (lay) last = Frames.more(sp, last || lay, id);
        else { const e = sp.items.find(i => i.kind === 'photo' && i.photo == null); if (e) { replacePhoto(sp, e, id); last = e; } else { addPhotoToSheet(id); last = null; } }
      }
      syncIds(sp); S.pick.clear(); if (last) { S.sel = last.id; S.multi = []; S.crop = false; }
      const nums = ids.map(numOf).slice(0, 8).join(', '); return lay ? L(`Photo ${nums} layout-ge add aaythu`, `Photo ${nums} added to the layout`) : L(`Photo ${nums} sheet ${sheetNo(sp)}-ge add aaythu`, `Photo ${nums} added to sheet ${sheetNo(sp)}`);
    },
    async frame_size(a) {   // width / height of a layout or photo box on their own, or the shape of its photo
      const sp = one(a); let it = a.place == null && sp === curSp() ? selItem() : null; if (!it) { const g = a.place == null ? sp.items.filter(i => i.grp && i.kind === 'photo') : []; it = g.length ? g[g.length - 1] : targets(a, sp)[0]; }
      if (it.kind === 'text') no('Text alla, photo athava layout select maadi.', 'Select a photo or layout, not text.'); snap(true); S.cur = sp.sid; S.sel = it.id; S.multi = []; S.crop = false;
      if (a.fit) {
        if (it.photo == null && !it.grp) no('Adralli photo illa.', 'There is no photo in it.');
        if (it.grp) Frames.action('fit'); else { const ar = S.photos[it.photo].ar, k = Math.sqrt(ar / (it.w / it.h)), s = Math.min(1, S.size.H * .98 / (it.h / k), S.size.W * .98 / (it.w * k)), cx = it.x + it.w / 2, cy = it.y + it.h / 2; it.w *= k * s; it.h *= s / k; it.x = cx - it.w / 2; it.y = cy - it.h / 2; it.zoom = 1; }
        return L('Photo cut illade fit maadide', 'Fitted to the photo, nothing is cut');
      }
      const b = it.grp ? Frames.frame(Frames.of(sp, it)) : { ...it }, f = (v, cur) => v == null ? 1 : v === 'bigger' ? 1.2 : v === 'smaller' ? 1 / 1.2 : +v > 0 ? +v / cur : 1, kx = f(a.width, b.w), ky = f(a.height, b.h);
      if (it.grp) Frames.resize(sp, it, kx, ky); else { const cx = it.x + it.w / 2, cy = it.y + it.h / 2; it.w *= kx; it.h *= ky; it.x = cx - it.w / 2; it.y = cy - it.h / 2; }
      return L('Size badalisde', 'Size changed') + ` (${(b.w * kx).toFixed(1)} × ${(b.h * ky).toFixed(1)} in)`;
    },
    async remove_photo(a) {
      const sp = one(a), T = targets(a, sp); snap(true); const gone = T.map(i => i.photo).filter(x => x != null);
      sp.items = sp.items.filter(i => !T.includes(i)); syncIds(sp); if (!a.leave_gap && sp.design.startsWith('tpl:') && sp.ids.length) { const t = S.templates.find(t => 'tpl:' + t.id === sp.design); if (t) { Sheets.set(sp, t, true); build(sp); } } else if (!a.leave_gap && sp.design !== 'blank' && sp.ids.length) build(sp);
      show(sp); return L(`${T.length} photo sheet ${sheetNo(sp)}-inda tegede`, `${T.length} photos taken off sheet ${sheetNo(sp)}`) + (gone.length ? '' : '');
    },
    async replace_photo(a) {
      const sp = one(a), it = targets({ place: a.place }, sp)[0], id = byNum(int(a.photo ?? a.with)) ?? [...S.pick][0]; if (id == null) no('Yaava photo haakbeku? Library-alli iro number heli.', 'Which photo should go there? Say its library number.');
      S.cur = sp.sid; replacePhoto(sp, it, id); S.sel = null; return L('Photo replace aaythu', 'Photo replaced');
    },
    async swap_photos(a) {
      const sp = one(a), T = a.places ? targets({ place: a.places }, sp) : targets({}, sp); if (T.length < 2) no('Eradu photos heli (udaharane "1 mattu 3 swap madu").', 'Name two photos (for example "swap 1 and 3").');
      swapPhotos({ sp, it: T[0] }, { sp, it: T[1] }); S.sel = null; return L('Photos exchange aaythu', 'Photos swapped');
    },
    async swap_sides(a) {
      const sp = one(a); snap(true); if (sp.design === 'pages') swapSides(sp); else sp.items.forEach(i => { if (!i.user && i.w < S.size.W * .9) i.x = S.size.W - i.x - i.w; }); show(sp); return L('Left / right exchange aaythu', 'Left and right swapped');
    },
    async page(a) {
      const sp = one(a), sd = side(a.side) || 'R', st = PSTYLES[a.style] ? a.style : 'box'; show(sp);
      if (a.photos != null && a.photos !== 'selected') S.pick = new Set(photoIds(a)); const m = doPlace(sp, sd, int(a.count), st); return m;
    },
    async add_text(a) {
      const text = String(a.text || '').trim().slice(0, 400); if (!text) no('Yaava text bareebeku?', 'What should the text say?');
      const L2 = sheets(a), { H } = S.size, kn = /[\u0C80-\u0CFF]/.test(text), key = TEXT_PRESETS[a.style] ? a.style : kn ? 'kn' : text.length > 60 ? 'para' : 'script'; let last;
      snap(true);
      for (const sp of L2) { const it = makeText(key, 0, 0, H, text); it.text = text; it.user = true; fitText(it); styleText(it, { ...a, style: kn && !/^kn/.test(key) ? 'kn' : undefined, position: null }); wide(it); Object.assign(it, spot(a.position, it.w, it.h)); sp.items.push(it); last = it; await document.fonts.load(`${it.italic ? 'italic ' : ''}${it.weight} 40px "${it.font}"`, it.text).catch(() => {}); fitText(it); wide(it); Object.assign(it, spot(a.position, it.w, it.h)); }
      show(L2[0]); if (L2.length === 1) S.sel = last.id; return L(`"${esc(text.slice(0, 40))}" ${where(L2)}-alli haakide`, `"${esc(text.slice(0, 40))}" added to ${where(L2)}`);
    },
    async edit_text(a) {
      const L2 = sheets(a); let n = 0; snap(true);
      for (const sp of L2) { const T = a.find === 'all' || L2.length > 1 ? sp.items.filter(i => i.kind === 'text') : [textItem(a, sp)].filter(Boolean); for (const it of T) { if (a.text) it.text = String(a.text).slice(0, 400); styleText(it, a); wide(it); n++; await document.fonts.load(`${it.weight} 40px "${it.font}"`, it.text).catch(() => {}); styleText(it, {}); } }
      if (!n) no('Ee sheet-alli text illa.', 'There is no text on this sheet.'); if (L2.length === 1) S.cur = L2[0].sid; return L('Text badalisde', 'Text changed');
    },
    async remove_text(a) { const L2 = sheets(a); let n = 0; snap(true); for (const sp of L2) { const one = !a.all && L2.length === 1 && (a.find || (selItem() && selItem().kind === 'text')) ? textItem(a, sp) : null, k = sp.items.length; sp.items = sp.items.filter(i => one ? i !== one : i.kind !== 'text'); n += k - sp.items.length; } S.sel = null; if (!n) no('Tegeyokke text illa.', 'There is no text to remove.'); return L(`${n} text tegede`, `${n} texts removed`); },
    async add_element(a) {
      const pool = [...S.assets.values()].filter(x => (x.group === 'pack' || x.group === 'own') && x.kind === (a.kind === 'line' ? 'line' : 'leaf'));
      if (a.kind && !a.name && pool.length) a.name = pool[Math.floor(Math.random() * pool.length)].name;   // a leaf / flower / divider: a different one each time
      const q = String(a.name || '').toLowerCase().trim(), all = [...S.assets.values()].filter(x => x.builtin || ['element', 'pack', 'own'].includes(x.group)), el = all.find(x => x.name.toLowerCase() === q) || all.find(x => x.name.toLowerCase().includes(q) || (q && q.includes(x.name.toLowerCase())));
      if (!el || !q) { S.tab = 'elements'; no(`"${esc(q)}" element illa. Elements tab-alli iro: ${all.slice(0, 12).map(x => x.name).join(', ')}…`, `There is no "${esc(q)}" element. Available: ${all.slice(0, 12).map(x => x.name).join(', ')}…`); }
      const L2 = sheets(a), { W } = S.size, k = a.size === 'big' || a.size === 'bigger' ? 1.8 : a.size === 'small' || a.size === 'smaller' ? .6 : 1, soft = el.group === 'pack' || el.group === 'own', w = (el.builtin || soft ? W * .12 : W * .2) * k, h = w * el.h / el.w; snap(true); let it;
      for (const sp of L2) { it = { id: uid(), kind: 'art', asset: el.id, w, h, ...spot(a.position || 'top right corner', w, h), rot: 0, opacity: 1, tint: a.color ? needColour(a.color) : el.builtin ? el.tint : null, flip: false, user: true }; if (soft) { const at = sp.items.findIndex(i => i.kind === 'photo'); sp.items.splice(at < 0 ? sp.items.length : at, 0, it); } else sp.items.push(it); }   // leaves sit under the photos
      show(L2[0]); if (L2.length === 1) S.sel = it.id; return L(`${el.name} ${where(L2)}-alli haakide`, `${el.name} added to ${where(L2)}`);
    },
    async backdrop(a) {
      const L2 = sheets(a); if (!L2.length) no('Modalu photos upload maadi.', 'Upload photos first.');
      S.bdArea = a.side === 'left' ? 'L' : a.side === 'right' ? 'R' : 'F';
      if (a.remove) { snap(true); L2.forEach(sp => { sp.items = sp.items.filter(i => !i.bdrop); }); show(L2[0]); return L('Backdrop tegedide', 'Backdrop removed'); }
      if (a.strength && !a.style) { snap(true); const o = { light: .7, 'very light': .45, full: 1 }[a.strength] || .7; L2.forEach(sp => sp.items.forEach(i => { if (i.bdrop) i.opacity = o; })); show(L2[0]); return L('Backdrop light maadide', 'Backdrop strength changed'); }
      const k = { watercolour: 'wash', watercolor: 'wash', leaves: 'leaf', leaf: 'leaf', boho: 'boho', torn: 'torn', shadow: 'shadow', marble: 'luxe', gold: 'gold', pattern: 'pattern', dark: 'dark', paper: 'paper' }[String(a.style || '').toLowerCase()];
      const ph = /photo|picture|mine|nimma/.test(String(a.style || '')) && [...S.assets.values()].filter(x => x.group === 'bdpack');
      const list = BACKDROPS.list.map((b, i) => [b, i]).filter(([b]) => !k || b.kind === k), pick = () => ph && ph.length ? { asset: ph[Math.floor(Math.random() * ph.length)].id } : { bd: list[Math.floor(Math.random() * list.length)][1] };
      const one = a.same === false ? null : pick(); S.cur = L2[0].sid; Backdrop.put(one || pick(), L2.length > 1 ? L2 : null);
      if (a.strength) L2.forEach(sp => sp.items.forEach(i => { if (i.bdrop) i.opacity = { light: .7, 'very light': .45, full: 1 }[a.strength] || 1; }));
      show(L2[0]); return L(`Backdrop haakide (${where(L2)})`, `Backdrop added (${where(L2)})`);
    },
    async box_set(a) {
      const k = a.name ? Frames.findSet(a.name) : Frames.pickSet(a), n = k >= 0 ? Frames.nPhotos(k) : int(a.count) || 4; if (a.name && k < 0) no(`"${esc(a.name)}" box set illa.`, `There is no box set called "${esc(a.name)}".`); if (k < 0) no(`${n} box set illa (2, 3, 4, 5, 6, 9 ide).`, `There is no set of ${n} boxes (2, 3, 4, 5, 6, 9 exist).`); if (a.sheet != null) show(one(a));
      const it = selItem(); if (!S.pick.size && !(it && it.bset != null)) { S.sel = null; photoIds(a, 'unused').slice(0, n).forEach(i => S.pick.add(i)); }
      Frames.addSet(k); return L(`${n} box haakide`, `Added ${n} boxes`);
    },
    async add_layout(a) {
      const F = Frames.packs.flatMap(p => p.frames), q = String(a.name || '').toLowerCase(), n = int(a.count) || S.pick.size, f = (q && F.find(f => f.name.toLowerCase().includes(q))) || F.filter(f => Frames.slots(f) === n)[Math.floor(Math.random() * 3)] || F.find(f => Frames.slots(f) === n);
      if (!f) no('Anta layout illa.', 'No such layout.'); if (a.sheet != null) show(one(a)); Frames.add(f.id); return L(`Layout "${f.name}" haakide`, `Layout "${f.name}" added`);
    },
    async background(a) { const L2 = sheets(a), c = needColour(a.color); snap(true); L2.forEach(sp => { sp.bg = c; }); return L(`${where(L2)} background ${esc(a.color)}`, `${where(L2)}: background ${esc(a.color)}`); },
    async accent(a) { const L2 = sheets(a), c = needColour(a.color); snap(true); L2.forEach(sp => { sp.accent = c; }); return L(`${where(L2)} colour ${esc(a.color)}`, `${where(L2)}: colour ${esc(a.color)}`); },
    async remove_background_photo(a) { const sp = one(a), b = sp.items.filter(i => i.kind === 'photo' && i.w >= S.size.W * .9 && i.h >= S.size.H * .9); if (!b.length) no('Background photo illa.', 'There is no background photo.'); snap(true); sp.items = sp.items.filter(i => !b.includes(i)); syncIds(sp); return L('Background photo tegede', 'Background photo removed'); },
    async photo_style(a) {
      const L2 = sheets(a), { H } = S.size; let n = 0; snap(true);
      for (const sp of L2) for (const it of targets(a, sp, true)) {
        n++; const g = v => v === true ? 1 : +v || 0;
        if (a.bw != null) it.bw = !!a.bw; if (a.border != null) it.border = a.border === true ? H * .012 : a.border === false ? 0 : clamp(g(a.border), 0, H * .06);
        if (a.border_color) { it.borderColor = needColour(a.border_color); if (!it.border) it.border = H * .012; }
        if (a.shadow != null) it.shadow = a.shadow === true ? H * .01 : clamp(g(a.shadow), 0, H * .04);
        if (a.shape) { if (!Render.SHAPES[a.shape]) no(`Shape "${esc(a.shape)}" illa.`, `There is no shape "${esc(a.shape)}".`); it.shape = a.shape; delete it.mask; if (a.shape === 'circle') { const q = Math.min(it.w, it.h); it.x += (it.w - q) / 2; it.y += (it.h - q) / 2; it.w = it.h = q; } }
        if (a.opacity != null) it.opacity = clamp(g(a.opacity) > 1 ? g(a.opacity) / 100 : g(a.opacity), .05, 1);
        if (a.fade != null) it.fade = a.fade === true ? .35 : clamp(g(a.fade), 0, .9); if (a.blur != null) it.blur = a.blur === true ? H * .01 : clamp(g(a.blur), 0, H * .05);
        if (a.zoom != null) it.zoom = a.zoom === 'in' ? clamp(it.zoom * 1.2, 1, 4) : a.zoom === 'out' ? clamp(it.zoom / 1.2, 1, 4) : clamp(g(a.zoom) || 1, 1, 4);
        if (a.rotate != null) it.rot = clamp(g(a.rotate), -180, 180);
        if (a.resize) { const f = a.resize === 'bigger' ? 1.2 : a.resize === 'smaller' ? 1 / 1.2 : 1; it.x -= it.w * (f - 1) / 2; it.y -= it.h * (f - 1) / 2; it.w *= f; it.h *= f; }
      }
      return L(`${n} photos badalisde`, `${n} photos changed`);
    },
    async item(a) {   // the selected thing: move, size, order, delete, copy
      const ms = multiItems().length ? multiItems() : [selItem()].filter(Boolean), sp = curSp(), { W, H } = S.size; if (!ms.length) no('Modalu sheet mele yaavudadru select maadi.', 'Select something on the sheet first.'); snap(true);
      const k = a.op, st = (+a.by || 1);
      for (const it of ms) {
        if (k === 'left') it.x -= st; if (k === 'right') it.x += st; if (k === 'up') it.y -= st; if (k === 'down') it.y += st;
        if (k === 'center') { it.x = (W - it.w) / 2; it.y = (H - it.h) / 2; }
        if (k === 'bigger' || k === 'smaller') { const f = k === 'bigger' ? 1.2 : 1 / 1.2, cx = it.x + it.w / 2, cy = it.y + it.h / 2; it.w *= f; it.h *= f; if (it.size) it.size *= f; it.x = cx - it.w / 2; it.y = cy - it.h / 2; }
        if (k === 'rotate') it.rot = clamp((it.rot || 0) + (+a.by || 15), -180, 180); if (k === 'color' && a.color) { const c = needColour(a.color); if (it.kind === 'art') it.tint = c; else if (it.kind === 'photo') it.borderColor = c; else it.color = c; }
      }
      if (k === 'front' || k === 'back') { const r = sp.items.filter(i => !ms.includes(i)); sp.items = k === 'front' ? [...r, ...ms] : [...ms, ...r]; }
      if (k === 'delete') { sp.items = sp.items.filter(i => !ms.includes(i)); S.sel = null; S.multi = []; syncIds(sp); }
      if (k === 'duplicate') { const cp = ms.map(i => ({ ...JSON.parse(JSON.stringify(i)), id: uid(), x: i.x + H * .04, y: i.y + H * .04 })); sp.items.push(...cp); S.sel = cp[0].id; S.multi = []; }
      return L('Select maadiddu badalisde', 'Changed the selected item');
    },
    async edit(a) {   // exact change of items by their number on the current sheet
      const sp = one(a), { W, H } = S.size, its = list(a.items ?? a.item).map(n => sp.items[n - 1]).filter(i => i && !i.bdesign && !i.bdrop); if (!its.length) no('Aa item sheet-alli illa.', 'That item is not on the sheet.'); snap(true); const num = v => v != null && v !== '' && Number.isFinite(+v) ? +v : null;
      for (const it of its) {
        const w = num(a.w), h = num(a.h), k = it.w; if (it.grp) { delete it.cell; } if (w != null) it.w = clamp(w, .1, W * 1.5); if (h != null) it.h = clamp(h, .1, H * 1.5); if (it.kind === 'text' && w != null) it.size *= it.w / k;
        if (num(a.x) != null) it.x = clamp(+a.x, -W * .5, W); if (num(a.y) != null) it.y = clamp(+a.y, -H * .5, H); if (num(a.rotate) != null) it.rot = clamp(+a.rotate, -180, 180);
        if (num(a.opacity) != null) it.opacity = clamp(+a.opacity, 0, 100) / 100; if (num(a.zoom) != null && it.kind === 'photo') it.zoom = clamp(+a.zoom, 1, 4);
        if (a.color) { const c = needColour(a.color); if (it.kind === 'art') it.tint = c; else if (it.kind === 'photo') it.borderColor = c; else it.color = c; }
        if (a.order) { sp.items.splice(sp.items.indexOf(it), 1); a.order === 'back' ? sp.items.splice(sp.items.filter(i => i.bdesign || i.bdrop).length, 0, it) : sp.items.push(it); }
      }
      if (a.delete) { sp.items = sp.items.filter(i => !its.includes(i)); S.sel = null; S.multi = []; syncIds(sp); return L(`${its.length} items tegede`, `${its.length} items removed`); }
      return L(`${its.length} items badalisde`, `${its.length} items changed`);
    },
    async select_items(a) { const sp = one(a), l = list(a.items).map(n => sp.items[n - 1]).filter(Boolean); if (!l.length) no('Aa items sheet-alli illa.', 'Those items are not on the sheet.'); show(sp); if (l.length > 1) S.multi = l.map(i => i.id); else S.sel = l[0].id; return L(`${l.length} items select aagive`, `${l.length} items selected`); },
    async layout_part(a) {
      const sp = one(a), P = placed(sp), l = a.places != null ? list(a.places).map(n => P[n - 1]).filter(Boolean) : sp === curSp() ? Part.chosen() : []; if (l.length < 2) no('Eradu athava jaasti photos select maadi.', 'Select two or more photos.');
      show(sp); S.multi = l.map(i => i.id); Part.step(a.which === 'prev' ? -1 : 1); return L(`${l.length} photos layout maatra badalisde`, `Changed the layout of only ${l.length} photos`);
    },
    async move_photo(a) {
      const from = one(a), to = S.spreads[(int(a.to) || 0) - 1], it = targets(a, from)[0]; if (!to || to === from) no('Yaava sheet-ge?', 'To which sheet?'); if (it.photo == null) no('Aa jaaga khaali ide.', 'That place is empty.'); snap(true);
      from.items = from.items.filter(i => i !== it); syncIds(from); to.ids.push(it.photo); if (to.design === 'blank') to.design = pickDesign(to.ids.length, S.spreads.indexOf(to)); refit(to); build(to); show(to); return L(`Photo sheet ${sheetNo(from)} → ${sheetNo(to)}`, `Photo moved from sheet ${sheetNo(from)} to ${sheetNo(to)}`);
    },
    async new_sheet(a) { const cur = a.sheet != null ? one(a) : curSp(), n = clamp(int(a.count) || 1, 1, 20); snap(true); let sp, at = cur ? S.spreads.indexOf(cur) + 1 : 0; for (let i = 0; i < n; i++) { sp = { sid: uid(), ids: [], design: 'blank', v: 0, accent: cur ? cur.accent : S.theme, bg: '#ffffff', items: [] }; S.spreads.splice(at++, 0, sp); } show(sp); return L(`Hosa sheet ${sheetNo(sp)} maadide`, `Made new sheet ${sheetNo(sp)}`); },
    async duplicate_sheet(a) { const sp = one(a); snap(true); const c = JSON.parse(JSON.stringify(sp)); c.sid = uid(); c.items.forEach(x => { x.id = uid(); }); delete c.folder; S.spreads.splice(S.spreads.indexOf(sp) + 1, 0, c); show(c); return L(`Sheet ${sheetNo(sp)} copy aaythu`, `Sheet ${sheetNo(sp)} copied`); },
    async delete_sheet(a) { const L2 = sheets(a), ns = L2.map(sheetNo), i = S.spreads.indexOf(L2[0]); snap(true); S.spreads = S.spreads.filter(s => !L2.includes(s)); S.cur = (S.spreads[i] || S.spreads[S.spreads.length - 1] || {}).sid || null; S.sel = null; return L(`Sheet ${ns.length > 8 ? ns.length + ' sheets' : ns.join(', ')} delete aaythu`, `Deleted ${ns.length > 8 ? ns.length + ' sheets' : 'sheet ' + ns.join(', ')}`); },
    async move_sheet(a) { const sp = one(a), to = clamp(int(a.to) || 1, 1, S.spreads.length); snap(true); S.spreads.splice(S.spreads.indexOf(sp), 1); S.spreads.splice(to - 1, 0, sp); show(sp); return L(`Sheet ${to} jaaga-ge hoythu`, `Moved to place ${to}`); },
    async go(a) { const sp = one(a); show(sp); return 'Sheet ' + sheetNo(sp); },
    async size(a) {
      const m = String(a.value || '').match(/(\d+(?:\.\d+)?)\s*[x×*]\s*(\d+(?:\.\d+)?)/i); if (!m) no('Size heli, udaharane 12x36.', 'Say a size, for example 12x36.');
      const h = Math.min(+m[1], +m[2]), w = Math.max(+m[1], +m[2]), k = Object.keys(SIZES).find(k => k !== 'custom' && SIZES[k][0] === w && SIZES[k][1] === h);
      if (w > 60 || h < 4 || h > 40) no('Aa size aagalla (4 - 60 inch).', 'That size is not possible (4 to 60 inches).');
      if (!k) { $('#cw').value = w; $('#ch').value = h; } $('#size').value = k || 'custom'; $('#size').onchange(); return L(`Album size ${h} × ${w}`, `Album size ${h} × ${w}`);
    },
    async quality(a) { const v = ['300', '400', '600', 'auto'].includes(String(a.dpi)) ? String(a.dpi) : 'auto'; S.exportDpi = v; $('#dpi').value = v; return L('Print quality set aaythu', 'Print quality set'); },
    async export(a) {
      const L2 = sheets({ sheet: a.sheet ?? 'all' }), kind = /psd/i.test(a.format) ? 'psd' : /pdf/i.test(a.format) ? 'pdf' : 'jpg';
      later.push(() => exportAll(kind, L2.map(sp => S.spreads.indexOf(sp)))); return L(`${L2.length} sheet ${kind.toUpperCase()} download aagta ide`, `Downloading ${L2.length} sheets as ${kind.toUpperCase()}`);
    },
    async save() { later.push(() => Project.save()); return L('Save aaythu', 'Saved'); },
    async rename(a) { const n = String(a.name || '').trim().slice(0, 60); if (!n) no('Album hesaru heli.', 'Say the album name.'); $('#projName').value = n; Project.rename(n); return L(`Album hesaru "${esc(n)}"`, `Album name is now "${esc(n)}"`); },
    async people(a) {
      if (a.op === 'off' || a.op === 'on') { People.enable(a.op === 'on'); return a.op === 'on' ? L('People highlight on', 'People highlight is on') : L('People highlight off', 'People highlight is off'); }
      if (a.op === 'add' || (a.op == null && S.pick.size)) { const ids = photoIds(a); if (!ids.length) no('Avara photo select maadi, aamele heli.', 'Select a photo of them first.'); return People.fromPhotos(ids); }
      if (!People.any()) { S.tab = 'photos'; no('Modalu Photos tab-alli "Highlight people" alli avara photo haaki.', 'First add their photo under "Highlight people" in the Photos tab.'); }
      const n = People.applySheets(); return L(`${n} sheets-alli avaranna highlight maadide`, `Highlighted them on ${n} sheets`);
    },
    async star(a) { const ids = photoIds(a, a.photos ?? (a.photo != null ? [a.photo] : undefined)); if (!ids.length) no('Yaava photo?', 'Which photo?'); ids.forEach(id => { S.photos[id].star = a.on !== false; }); People.touch(); return L(`${ids.length} photo star aaythu, sheets-alli dodda barutte`, `${ids.length} photos starred; they get the big place on their sheets`); },
    async use_designs(a) { Sheets.setAuto(a.on !== false); return L('Set aaythu', 'Done'); },
    async tab(a) { const t = { photos: 'photos', designs: 'designs', elements: 'elements', text: 'text', psd: 'templates' }[a.name]; if (t) S.tab = t; return t ? L(`${a.name} tab`, `${a.name} tab`) : no('Aa tab illa.', 'No such tab.'); },
    async language(a) { Lang.set(/eng/i.test(a.value) ? 'en' : 'kn'); return L('Bhaashe badalisde', 'Language changed'); },
    async undo(a) { undoN += clamp(int(a.times) || 1, 1, 20); return L('Undo aaythu', 'Undone'); },
    async redo() { redoN++; return L('Redo aaythu', 'Redone'); },
  };
  const side = v => /^l/i.test(v || '') ? 'L' : /^r/i.test(v || '') ? 'R' : null;
  let later = [], undoN = 0, redoN = 0;

  /* do them in order; a failed one does not stop the rest. Afterwards one Undo takes the whole message back. */
  async function run(list) {
    const out = [], before = histState(), past = [...hist.undo]; later = []; undoN = redoN = 0;
    for (const a of (Array.isArray(list) ? list : [list]).slice(0, 25)) {
      const f = a && Object.prototype.hasOwnProperty.call(A, a.do) ? A[a.do] : null; if (!f) { out.push({ ok: false, msg: L(`"${esc(a && a.do)}" gottilla`, `I don't know "${esc(a && a.do)}"`) }); continue; }
      try { out.push({ ok: true, msg: await f(a) }); } catch (e) { if (!e.soft) console.error(e); out.push({ ok: false, msg: e.message }); }
    }
    const changed = histState() !== before;
    if (changed) { hist.undo = [...past, before].slice(-60); hist.last = 0; Project.dirty(); } else hist.undo = past;
    for (; undoN > 0; undoN--) undoRedo(hist.undo, hist.redo); for (; redoN > 0; redoN--) undoRedo(hist.redo, hist.undo);
    renderAll();
    const el = main.querySelector('.sheet.cur'); if (el && S.spreads.length > 1) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    for (const f of later) await f();
    return { out, changed };
  }
  return { run, names: () => Object.keys(A), placed, numOf, byNum, colour };
})();
