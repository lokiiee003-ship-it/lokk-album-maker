/* Tools at the left side and the keys of Photoshop. Move works as before; every other tool takes the mouse on the sheet. */
const Tools = (() => {
  const LIST = [['move', 'V', 'Move', 'M12 2v20M2 12h20M12 2l-3 3M12 2l3 3M12 22l-3-3M12 22l3-3M2 12l3-3M2 12l3 3M22 12l-3-3M22 12l-3 3'],
    ['area', 'M', 'Select box', 'M4 8V4h4M11 4h3M17 4h3v4M20 11v3M20 17v3h-4M13 20h-3M7 20H4v-3M4 14v-3'],
    ['crop', 'C', 'Crop', 'M7 2v15h15M2 7h15v15'],
    ['pick', 'I', 'Eyedropper', 'M14 6l4 4M12.5 7.500l4 4L8 20H4v-4zM15 5l2-2a2.1 2.1 0 0 1 4 4l-2 2z'],
    ['frame', 'K', 'Photo frame', 'M4 4h16v16H4zM4 4l16 16M20 4L4 20'],
    ['text', 'T', 'Text', 'M5 7V4h14v3M12 4v16M9 20h6'],
    ['shape', 'U', 'Shape', 'M4 5h16v14H4z'],
    ['hand', 'H', 'Hand', 'M8 12V5.500a1.5 1.5 0 0 1 3 0V11M11 11V4a1.5 1.5 0 0 1 3 0v7M14 11V5.500a1.5 1.5 0 0 1 3 0V12M17 12V8.500a1.5 1.5 0 0 1 3 0V15c0 4-2.5 7-6.5 7-3.5 0-5-1.5-6.5-4L4 13.500c-.8-1.600 1.200-2.600 2.200-1.300L8 14.5'],
    ['zoom', 'Z', 'Zoom', 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.5 15.500L21 21M10.5 8v5M8 10.500h5']];
  const KEYS = [['Undo / Redo', 'Ctrl+Z / Ctrl+Shift+Z'], ['Copy / Cut / Paste', 'Ctrl+C / X / V'], ['Duplicate', 'Ctrl+J, Alt + drag'], ['Select all / Deselect', 'Ctrl+A / Ctrl+D'], ['Free transform', 'Ctrl+T'], ['Group / Ungroup', 'Ctrl+G / Ctrl+Shift+G'],
    ['Forward / Backward', 'Ctrl+] / Ctrl+['], ['Front / Back', 'Ctrl+Shift+] / Ctrl+Shift+['], ['Delete', 'Delete'], ['Move 0.05 in / 0.5 in', '← ↑ → ↓ / Shift'], ['Opacity 10–100%', '1 … 9, 0'], ['Fill with colour', 'Alt+Backspace'], ['Colours: default / swap', 'D / X'],
    ['Black & white', 'Ctrl+Shift+U'], ['Colour grading (Camera Raw)', 'Ctrl+Shift+A, Ctrl+M / L / U'], ['Zoom in / out', 'Ctrl++ / Ctrl+−'], ['Fit / 100%', 'Ctrl+0 / Ctrl+1'], ['Hand', 'Space + drag'], ['Next / previous sheet', 'Page Down / Page Up'],
    ['Finish typing', 'Esc, Ctrl+Enter'], ['Add photos', 'Ctrl+O'], ['New sheet', 'Ctrl+N'], ['Save album', 'Ctrl+S'], ['This sheet: PSD', 'Ctrl+Shift+S'], ['This sheet: JPG', 'Ctrl+Alt+Shift+S'], ['Hide panels', 'Tab'], ['Full screen', 'F'], ['All keys', 'Ctrl+Alt+Shift+K']];
  let tool = 'move', space = false, clip = null, fg = '#000000', bg = '#ffffff', act = null, nudged = 0, dup = null;
  const now = () => space ? 'hand' : tool, sel = () => multiItems().length ? multiItems() : selItem() ? [selItem()] : [];
  const whole = its => { const sp = curSp(), g = new Set(its.map(i => i.grp).filter(Boolean)); return sp ? sp.items.filter(i => its.includes(i) || (i.grp && g.has(i.grp))) : []; };   // a layout goes as one piece
  function draw() {
    const el = $('#tools'); el.innerHTML = LIST.map(([k, key, n, d]) => `<button data-tool="${k}" class="${k === tool ? 'on' : ''}" title="${n} (${key})" aria-label="${n}"><svg viewBox="0 0 24 24"><path d="${d}"/></svg></button>`).join('') +
      `<span class="tsw"><input type="color" id="tBg" value="${bg}" title="Background colour (X)"><input type="color" id="tFg" value="${fg}" title="Foreground colour (D, X)"></span><button data-tool="keys" title="Shortcuts (Ctrl+Alt+Shift+K)" aria-label="Shortcuts">⌨</button>`;
    $('#tFg').oninput = e => { fg = e.target.value; }; $('#tBg').oninput = e => { bg = e.target.value; }; main.dataset.tool = now();
  }
  function set(k) { tool = k; if (k !== 'crop' && S.crop) { S.crop = false; drawOverlay(); renderProps(); } if (k === 'crop') { if (cropped().length) { S.crop = true; drawOverlay(); renderProps(); } } draw(); }
  function help() {
    const m = $('#modal'); m.innerHTML = `<div class="box"><div class="head"><b>⌨ Shortcuts</b><span class="sp"></span><button data-x="1">✕</button></div><table class="utable keys">${LIST.map(l => `<tr><td>${l[2]}</td><td><kbd>${l[1]}</kbd></td></tr>`).join('')}${KEYS.map(([n, k]) => `<tr><td>${n}</td><td><kbd>${k}</kbd></td></tr>`).join('')}</table></div>`;
    m.hidden = false; m.ondblclick = null; m.onclick = e => { if (e.target === m || e.target.closest('[data-x]')) m.hidden = true; };
  }

  /* ---------- the mouse ---------- */
  const rect = (a, b) => ({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) });
  const free = i => !i.bdesign && !i.bdrop && !i.back && !i.lock && !(i.fix && i.kind !== 'text');
  function ghost(svg, r, on) { const o = svg.querySelector('.ovl'); let g = o.querySelector('.tgh'); if (!g) { g = document.createElementNS('http://www.w3.org/2000/svg', 'rect'); g.setAttribute('class', 'tgh'); o.append(g); } for (const k of ['x', 'y']) g.setAttribute(k, r[k]); g.setAttribute('width', r.w); g.setAttribute('height', r.h); g.setAttribute('stroke-width', S.size.H / 300); if (!on) g.remove(); }
  function down(e) {
    dup = null;
    const t = now(), svg = e.target.closest('svg[data-sid]'); if (e.button !== 0 && e.button !== 1) return;
    if (t === 'hand' || e.button === 1) { stop(e); act = { t: 'hand', x: e.clientX, y: e.clientY, l: main.scrollLeft, u: main.scrollTop }; main.setPointerCapture(e.pointerId); return; }
    if (!svg) return;
    if (t === 'move') {   // Alt + drag: a copy is dragged
      if (!e.altKey || e.ctrlKey || e.shiftKey) return; const g = hitItem(e), sp = spBySid(svg.dataset.sid), it = g && sp.items.find(i => i.id === g.dataset.id); if (!it || it.bdesign || it.bdrop) return;
      if (S.cur !== sp.sid || (S.sel !== it.id && !S.multi.includes(it.id))) select(sp.sid, it.id); dup = { sid: sp.sid, id: it.id }; snap(true); copyIn(sp, whole(sel()), 0); drawSheet(sp); return;   // the normal drag takes the new copy
    }
    if (t === 'crop') { const g = hitItem(e), sp = spBySid(svg.dataset.sid), it = g && sp.items.find(i => i.id === g.dataset.id); if (e.target.closest('[data-h]') || (S.crop && it && S.cur === sp.sid && S.multi.includes(it.id))) return; if (it && it.kind === 'photo' && it.photo != null) { if (S.sel !== it.id || S.cur !== sp.sid) select(sp.sid, it.id); if (!S.crop) { S.crop = true; drawOverlay(); renderProps(); } } return; }
    stop(e); const sp = spBySid(svg.dataset.sid), p = svgPt(svg, e);
    if (t === 'zoom') return setView(S.view * (e.altKey ? 1 / 1.25 : 1.25), e);
    if (t === 'pick') return colour(e, sp);
    if (S.cur !== sp.sid) select(sp.sid, null);
    if (t === 'text') {
      const g = hitItem(e), it = g && sp.items.find(i => i.id === g.dataset.id);
      if (it && it.kind === 'text') select(sp.sid, it.id); else { const n = makeText('modern', p.x, p.y, S.size.H, L('Nimma text', 'Your text')); n.color = fg; n.x = p.x; n.y = p.y - n.h / 2; addToSheet(n); }
      set('move'); return setTimeout(() => { const ta = $('#props textarea'); if (ta) { ta.focus(); ta.select(); } }, 60);
    }
    act = { t, sp, svg, a: p, r: rect(p, p) }; main.setPointerCapture(e.pointerId);
  }
  function stop(e) { e.preventDefault(); e.stopImmediatePropagation(); if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); }
  function move(e) {
    if (!act) return; e.stopImmediatePropagation();
    if (act.t === 'hand') { main.scrollLeft = act.l - e.clientX + act.x; main.scrollTop = act.u - e.clientY + act.y; return; }
    const p = svgPt(act.svg, e); act.r = rect(act.a, p); if (e.shiftKey && act.t !== 'area') { const s = Math.max(act.r.w, act.r.h); act.r = { x: p.x < act.a.x ? act.a.x - s : act.a.x, y: p.y < act.a.y ? act.a.y - s : act.a.y, w: s, h: s }; }
    ghost(act.svg, act.r, true); showReadout(e, `W ${act.r.w.toFixed(2)} × H ${act.r.h.toFixed(2)} in`);
  }
  function up(e) {
    if (dup) { const d = dup; dup = null; setTimeout(() => { undoRedo(hist.undo, hist.redo); hist.redo.pop(); select(d.sid, d.id); }); }   // Alt + click without a drag: no hidden copy stays
    if (!act) return; e.stopImmediatePropagation(); const { t, sp, svg, r } = act; act = null; if (t === 'hand') return; $('#readout').hidden = true; if (svg.isConnected) ghost(svg, r, false); const big = r.w > S.size.H * .02 && r.h > S.size.H * .02;
    if (e.type === 'pointercancel') return;
    if (t === 'area') { const hit = big ? sp.items.filter(i => free(i) && i.x < r.x + r.w && i.x + i.w > r.x && i.y < r.y + r.h && i.y + i.h > r.y) : []; return many(sp, hit); }
    if (!big) return toast(L('Sheet mele eLedu box haaki', 'Drag on the sheet to draw it'));
    if (t === 'shape') addToSheet({ id: uid(), kind: 'block', ...r, rot: 0, color: fg, shape: 'rect', opacity: 1 });
    if (t === 'frame') addToSheet(photoItem(r, null, { user: true }));
    set('move');
  }
  function many(sp, l) { S.cur = sp.sid; S.crop = false; S.multi = l.length > 1 ? l.map(i => i.id) : []; S.sel = l.length === 1 ? l[0].id : null; drawOverlay(); renderProps(); }
  async function colour(e, sp) {
    let c = null;
    if (window.EyeDropper) { try { c = (await new EyeDropper().open()).sRGBHex; } catch (x) { if (x.name === 'AbortError') return; } }
    if (!c) {   // from the thing under the mouse
      const g = hitItem(e), it = g && sp.items.find(i => i.id === g.dataset.id), hex = v => /^#[0-9a-f]{6}$/i.test(v) ? v : null; c = !it ? hex(Render.col(sp.bg, sp)) : it.color ? hex(Render.col(it.color, sp)) : null;
      if (it && it.kind === 'photo' && it.photo != null) { const im = await createImageBitmap(S.photos[it.photo].thumbBlob), p = svgPt(g.closest('svg'), e), r = Render.cover(S.photos[it.photo].ar, it.w, it.h, it.px, it.py, it.zoom), cv = Render.canvas(1, 1), x = cv.getContext('2d'); x.drawImage(im, clamp((p.x - it.x - r.x) / r.w, 0, .999) * im.width, clamp((p.y - it.y - r.y) / r.h, 0, .999) * im.height, 1, 1, 0, 0, 1, 1); im.close(); c = '#' + [...x.getImageData(0, 0, 1, 1).data].slice(0, 3).map(v => v.toString(16).padStart(2, '0')).join(''); }
    }
    if (!c) return; fg = c.toLowerCase(); draw(); toast(L(`Colour ${fg}. Alt+Backspace = fill`, `Colour ${fg}. Alt+Backspace fills with it`), 3500);
  }

  /* ---------- the keys ---------- */
  function copyIn(sp, its, d) {
    const gs = {}, c = its.map(i => { const n = { ...JSON.parse(JSON.stringify(i)), id: uid() }; n.x += d; n.y += d; if (n.grp) n.grp = gs[n.grp] = gs[n.grp] || 'g' + uid(); delete n.cov; return n; }).filter(i => i.kind !== 'photo' || i.photo == null || (S.photos[i.photo] && !S.photos[i.photo].removed));
    if (!c.length) return; sp.items.push(...c); syncIds(sp); const one = c.length === 1 || Object.keys(gs).length === 1 && c.every(i => i.grp); S.cur = sp.sid; S.crop = false; S.multi = one ? [] : c.map(i => i.id); S.sel = one ? (c.find(i => i.kind === 'photo') || c[0]).id : null;
  }
  const again = sp => { drawSheet(sp); drawOverlay(); renderProps(); renderTab(); status(); };
  function order(d) { if (multiItems().length) return multiAction(d === 'fwd' ? 'front' : d === 'bwd' ? 'back' : d); if (selItem()) itemAction(d); }
  function group(on) {
    const sp = curSp(), l = whole(sel()); if (!l.length) return;
    if (on) { if (l.length < 2) return toast(L('2 athava jaasti select maadi (Ctrl + click)', 'Select two or more (Ctrl + click)')); snap(true); const g = 'g' + uid(); l.forEach(i => { delete i.cell; Object.assign(i, { grp: g, user: true, rot0: i.rot || 0 }); }); S.multi = []; S.sel = (l.find(i => i.kind === 'photo') || l[0]).id; }
    else { if (!l.some(i => i.grp)) return; snap(true); l.forEach(i => { delete i.grp; delete i.rot0; }); S.sel = null; S.multi = l.length > 1 ? l.map(i => i.id) : []; }
    again(sp); toast(on ? 'Group aaythu' : 'Ungroup aaythu', 1800);
  }
  function step(d) { const i = S.spreads.indexOf(curSp()), sp = S.spreads[clamp(i + d, 0, S.spreads.length - 1)]; if (!sp) return; select(sp.sid, null); renderTab(); main.querySelector(`.sheet[data-sid="${sp.sid}"]`)?.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
  function blank() { const at = curSp(), sp = { sid: uid(), ids: [], design: 'blank', v: 0, accent: at ? at.accent : S.theme, bg: '#ffffff', items: [] }; snap(true); S.spreads.splice(at ? S.spreads.indexOf(at) + 1 : S.spreads.length, 0, sp); S.cur = sp.sid; S.sel = null; S.multi = []; renderAll(); main.querySelector(`.sheet[data-sid="${sp.sid}"]`)?.scrollIntoView({ block: 'nearest' }); }
  /* true = done here. Text boxes keep their own keys. */
  function key(e) {
    if (!$('#modal').hidden || Grade.view) return false; const k = e.key.toLowerCase(), c = e.ctrlKey || e.metaKey, sh = e.shiftKey, al = e.altKey, sp = curSp(), l = sel(), done = f => { e.preventDefault(); if (f) f(); return true; };
    const sheet = kind => sp ? exportOne(S.spreads.indexOf(sp), kind) : toast(L('Sheet illa', 'There is no sheet'));
    if (c && al && sh) { if (k === 's') return done(() => sheet('jpg')); if (k === 'k') return done(help); return false; }
    if (c && al && k === 'z') return done(() => undoRedo(hist.undo, hist.redo));
    if (c && !al) {
      const X = e.code;
      if (X === 'BracketRight') return done(() => order(sh ? 'front' : 'fwd')); if (X === 'BracketLeft') return done(() => order(sh ? 'back' : 'bwd'));
      if (k === '=' || k === '+') return done(() => setView(S.view * 1.25)); if (k === '-' || k === '_') return done(() => setView(S.view / 1.25)); if (k === '0') return done(() => setView(1)); if (k === '1') return done(() => $('#vzCur').click());
      if (k === 'backspace') return done(() => fill(bg));
      if (sh) { if (k === 'g') return done(() => group(false)); if (k === 's') return done(() => sheet('psd')); if (k === 'a') return done(() => sp && Grade.open(S.spreads.indexOf(sp))); if (k === 'u') return done(() => { const p = l.filter(i => i.kind === 'photo'); if (!p.length) return; snap(true); const v = !p.every(i => i.bw); p.forEach(i => { i.bw = v; }); again(sp); }); return false; }
      switch (k) {
        case 'c': case 'x': if (!l.length) return false; return done(() => { clip = { sid: sp.sid, n: 0, items: JSON.parse(JSON.stringify(whole(l))) }; if (k === 'x') { snap(true); const w = whole(l); sp.items = sp.items.filter(i => !w.includes(i)); S.sel = null; S.multi = []; clip.n = -1; syncIds(sp); again(sp); } });
        case 'v': if (!clip || !sp) return false; return done(() => { snap(true); clip.n++; copyIn(sp, clip.items, sp.sid === clip.sid ? S.size.H * .03 * clip.n : 0); again(sp); });
        case 'j': return done(() => { if (!l.length) return; snap(true); copyIn(sp, whole(l), S.size.H * .03); again(sp); });
        case 'a': return done(() => sp && many(sp, sp.items.filter(free)));
        case 'd': return done(() => { if (sp) select(sp.sid, null); });
        case 't': return done(() => { set('move'); if (!l.length) toast(L('Modalu photo / text select maadi', 'Select a photo or text first')); });
        case 'g': return done(() => group(true));
        case 'm': case 'l': case 'u': return done(() => sp && Grade.open(S.spreads.indexOf(sp)));
        case 's': return done(() => $('#saveBtn').click());
        case 'o': return done(() => $('#filePhotos').click());
        case 'n': return done(blank);
      }
      return false;
    }
    if (al) return k === 'backspace' ? done(() => fill(fg)) : false;
    if (k === ' ') return done(() => { if (!space) { space = true; main.dataset.tool = 'hand'; } });
    if (k === 'tab') return done(() => document.body.classList.toggle('nopanels'));
    if (k === 'pagedown') return done(() => step(1)); if (k === 'pageup') return done(() => step(-1));
    if (k === 'escape' && act) return done(() => { if (act.svg) ghost(act.svg, act.r, false); act = null; $('#readout').hidden = true; });
    if (k === 'escape' && tool !== 'move' && !l.length) return done(() => set('move'));
    if (k === 'enter' && S.crop) return done(() => set('move'));
    if (sh) return false;
    if (/^\d$/.test(k) && l.length) return done(() => { if (Date.now() - nudged > 900) snap(true); nudged = Date.now(); l.forEach(i => { i.opacity = k === '0' ? 1 : +k / 10; }); again(sp); });
    if (k === 'd') return done(() => { fg = '#000000'; bg = '#ffffff'; draw(); }); if (k === 'x') return done(() => { [fg, bg] = [bg, fg]; draw(); });
    if (k === 'f') return done(() => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}));
    const t = LIST.find(x => x[1].toLowerCase() === k); if (t) return done(() => set(t[0]));
    return false;
  }
  function fill(c) { const sp = curSp(), l = sel().filter(i => i.kind === 'text' || i.kind === 'block' || i.tint !== undefined); if (!sp) return; snap(true); if (sel().length) l.forEach(i => { if (i.kind === 'art') i.tint = c; else i.color = c; }); else sp.bg = c; again(sp); }
  function init() {
    main.addEventListener('pointerdown', down, true); main.addEventListener('pointermove', move, true); main.addEventListener('pointerup', up, true); main.addEventListener('pointercancel', up, true);
    main.addEventListener('dblclick', e => { if (now() !== 'move' && now() !== 'crop') e.stopImmediatePropagation(); }, true);
    document.addEventListener('keyup', e => { if (e.key === ' ' && space) { space = false; main.dataset.tool = tool; e.preventDefault(); } if (e.key === 'Alt') e.preventDefault(); });
    addEventListener('blur', () => { space = false; main.dataset.tool = tool; });
    /* sliders, lists and buttons give the keys back after use, so Ctrl+Z works at once */
    document.addEventListener('change', e => { if (e.target.matches('select,input[type=range],input[type=checkbox],input[type=radio],input[type=color]')) e.target.blur(); });
    document.addEventListener('click', e => { const b = e.target.closest('button'); if (b && e.detail && document.activeElement === b) b.blur(); });
    $('#tools').onclick = e => { const b = e.target.closest('[data-tool]'); if (b) b.dataset.tool === 'keys' ? help() : set(b.dataset.tool); }; draw();
  }
  /* the drag of a new copy is one step together with the copy */
  const copied = () => { const d = !!dup; dup = null; return d; };
  return { init, key, set, copied, get tool() { return tool; } };
})();
