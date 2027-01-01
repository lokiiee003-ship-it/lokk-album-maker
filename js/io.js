/* Saving to this computer (IndexedDB), JPG / PSD export, PSD import. */
const DB = (() => {
  let db = null;
  function open() {
    return new Promise(res => {
      try {
        const r = indexedDB.open('lokk-album' + Gate.suffix, 2);
        r.onupgradeneeded = () => {
          const d = r.result, has = n => d.objectStoreNames.contains(n);
          if (!has('assets')) d.createObjectStore('assets', { keyPath: 'id' });
          if (!has('templates')) d.createObjectStore('templates', { keyPath: 'id' });
          if (!has('projects')) d.createObjectStore('projects', { keyPath: 'id' });
          if (!has('photos')) d.createObjectStore('photos', { keyPath: 'key' });   // key = projectId/photoId
        };
        r.onsuccess = () => { db = r.result; res(true); };
        r.onerror = () => res(false);
      } catch (e) { res(false); }
    });
  }
  const req = (store, mode, fn) => new Promise((res, rej) => {
    if (!db) return res(null);
    const t = db.transaction(store, mode), r = fn(t.objectStore(store));
    t.oncomplete = () => res(r && r.result); t.onerror = t.onabort = () => rej(t.error || new Error('storage'));
  });
  const range = pre => IDBKeyRange.bound(pre, pre + '\uffff');
  return { open, ok: () => !!db, put: (s, v) => req(s, 'readwrite', o => o.put(v)), del: (s, id) => req(s, 'readwrite', o => o.delete(id)),
    all: s => req(s, 'readonly', o => o.getAll()), get: (s, id) => req(s, 'readonly', o => o.get(id)),
    allPrefix: (s, pre) => req(s, 'readonly', o => o.getAll(range(pre))), delPrefix: (s, pre) => req(s, 'readwrite', o => o.delete(range(pre))) };
})();

const IO = (() => {
  let PPI = 300;
  /* print resolution: a fixed DPI, or 'auto' = high enough that no photo gets shrunk (max 600) */
  function dpiFor(sp) {
    const { W, H } = S.size, cap = Math.floor(Math.sqrt(220e6 / (W * H)));
    if (S.exportDpi !== 'auto') return Math.min(+S.exportDpi, cap);
    let need = 300;
    for (const it of sp.items) {
      if (it.kind !== 'photo' || it.photo == null) continue;
      const p = S.photos[it.photo], b = Render.inset(it);
      const r = Render.cover(p.ar, it.w - 2 * b, it.h - 2 * b, it.px, it.py, it.zoom);
      need = Math.max(need, p.w / r.w);
    }
    return Math.min(600, cap, Math.ceil(need / 50) * 50);
  }

  function setJpegDpi(buf, dpi) {
    const b = new Uint8Array(buf);
    if (b[2] === 0xFF && b[3] === 0xE0 && String.fromCharCode(b[6], b[7], b[8], b[9]) === 'JFIF') { b[13] = 1; b[14] = dpi >> 8; b[15] = dpi & 255; b[16] = dpi >> 8; b[17] = dpi & 255; }
    return b;
  }
  async function download(blob, name) {
    Disk.before();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); const done = Disk.on ? Disk.wrote(a.href) : null; a.click(); a.remove();
    if (done) try { await done; } finally { URL.revokeObjectURL(a.href); } else setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }
  function resources() {
    const cache = new Map();
    return {
      photo: id => { if (!cache.has(id)) cache.set(id, Disk.file(S.photos[id]).then(f => createImageBitmap(f))); return cache.get(id); },
      async close() { for (const p of cache.values()) (await p).close(); },
    };
  }
  async function fontsReady(sp) {
    await Promise.all(sp.items.filter(i => i.kind === 'text').map(i => document.fonts.load(`${i.italic ? 'italic ' : ''}${i.weight} 40px "${i.font}"`, i.text)));
  }
  const fileName = (i, ext) => `sheet-${String(i + 1).padStart(2, '0')}_${S.size.H}x${S.size.W}_${PPI}dpi.${ext}`;

  async function composite(sp, res) {
    const { W, H } = S.size, c = Render.canvas(W * PPI, H * PPI), ctx = c.getContext('2d');
    ctx.fillStyle = Render.col(sp.bg, sp); ctx.fillRect(0, 0, c.width, c.height);
    for (const it of sp.items) await Render.drawItem(ctx, sp, it, PPI, res);
    const gl = Grade.lutFor(sp, 'all'); if (gl) Grade.run(c, gl);   // colour grading of the whole sheet
    return c;
  }

  async function exportJPG(i) {
    const sp = S.spreads[i]; await fontsReady(sp);
    PPI = dpiFor(sp);
    const res = resources();
    try {
      const c = await composite(sp, res);
      const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 1));
      c.width = c.height = 0;
      await download(new Blob([setJpegDpi(await blob.arrayBuffer(), PPI)], { type: 'image/jpeg' }), fileName(i, 'jpg'));
    } finally { await res.close(); }
  }

  /* one PDF: every sheet is a page in its real size, the picture inside is a fine JPG */
  async function exportPDF(list, tell = () => {}) {
    const { W, H } = S.size, parts = [], at = [], enc = s => new TextEncoder().encode(s); let len = 0;
    const add = (...x) => x.forEach(p => { const b = typeof p === 'string' ? enc(p) : p; parts.push(b); len += b.size ?? b.length; }), obj = (n, ...x) => { at[n] = len; add(`${n} 0 obj\n`, ...x, '\nendobj\n'); };
    add('%PDF-1.4\n', new Uint8Array([37, 200, 201, 202, 10]));
    const pw = +(W * 72).toFixed(2), ph = +(H * 72).toFixed(2), page = k => 3 + k * 3;
    for (let k = 0; k < list.length; k++) {
      tell(k + 1); await new Promise(r => setTimeout(r, 20)); const sp = S.spreads[list[k]]; await fontsReady(sp); PPI = dpiFor(sp); const res = resources();
      try {
        const c = await composite(sp, res), w = c.width, h = c.height, jpg = await new Promise(r => c.toBlob(r, 'image/jpeg', .95)); c.width = c.height = 0; if (!jpg) throw new Error(L('Memory saaladu, quality 300 DPI maadi', 'Not enough memory, set the quality to 300 DPI'));
        const draw = `q ${pw} 0 0 ${ph} 0 0 cm /I Do Q`, n = page(k);
        obj(n, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /I ${n + 1} 0 R >> >> /Contents ${n + 2} 0 R >>`);
        obj(n + 1, `<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.size} >>\nstream\n`, jpg, '\nendstream');
        obj(n + 2, `<< /Length ${draw.length} >>\nstream\n${draw}\nendstream`);
      } finally { await res.close(); }
    }
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>'); obj(2, `<< /Type /Pages /Count ${list.length} /Kids [${list.map((_, k) => page(k) + ' 0 R').join(' ')}] >>`);
    const x = len, n = 3 + list.length * 3; add(`xref\n0 ${n}\n0000000000 65535 f \n` + Array.from({ length: n - 1 }, (_, i) => String(at[i + 1]).padStart(10, '0') + ' 00000 n \n').join('') + `trailer\n<< /Size ${n} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF\n`);
    await download(new Blob(parts, { type: 'application/pdf' }), (($('#projName').value || 'Album').replace(/[<>:"/\\|?*]/g, '-').trim() || 'Album') + '.pdf');
  }

  const layerName = it => it.kind === 'photo' ? (it.photo != null ? 'Photo - ' + S.photos[it.photo].name : 'Photo slot')
    : it.kind === 'text' ? 'Text - ' + it.text.replace(/\n/g, ' ').slice(0, 40) : it.kind === 'art' ? (it.bdrop ? 'Backdrop - ' : 'Element - ') + (artOf(it)?.name || '') : it.cov ? 'Cover' : 'Colour block';

  /* Layered PSD: background + one layer per photo, block, element and text. */
  async function exportPSD(i) {
    const sp = S.spreads[i], { W, H } = S.size;
    PPI = dpiFor(sp);
    const PW = Math.round(W * PPI), PH = Math.round(H * PPI);
    await fontsReady(sp);
    const res = resources();
    try {
      const bg = Render.canvas(PW, PH), bctx = bg.getContext('2d');
      bctx.fillStyle = Render.col(sp.bg, sp); bctx.fillRect(0, 0, PW, PH);
      const gl = Grade.lutFor(sp, 'all'); if (gl) Grade.run(bg, gl);
      const children = [{ name: 'Background', left: 0, top: 0, canvas: bg }];
      for (const it of sp.items) {
        const b = Render.itemBounds(it, PPI, PW, PH);
        if (!b) continue;
        const c = Render.canvas(b.w, b.h), ctx = c.getContext('2d');
        ctx.translate(-b.x, -b.y);
        await Render.drawItem(ctx, sp, { ...it, opacity: 1 }, PPI, { ...res, slots: true }); if (gl) Grade.run(c, gl);
        children.push({ name: layerName(it), left: b.x, top: b.y, canvas: c, opacity: it.opacity ?? 1 });   // the layer's own Opacity in Photoshop
      }
      const comp = await composite(sp, res);
      const psd = { width: PW, height: PH, children, canvas: comp,
        imageResources: { resolutionInfo: { horizontalResolution: PPI, horizontalResolutionUnit: 'PPI', widthUnit: 'Inches', verticalResolution: PPI, verticalResolutionUnit: 'PPI', heightUnit: 'Inches' } } };
      const buf = agPsd.writePsd(psd, { generateThumbnail: true });
      children.forEach(l => { l.canvas.width = l.canvas.height = 0; }); comp.width = comp.height = 0;
      await download(new Blob([buf], { type: 'image/vnd.adobe.photoshop' }), fileName(i, 'psd'));
    } finally { await res.close(); }
  }

  /* ---------- PSD import ---------- */
  const SLOT_NAME = /photo|image|img|pic|placeholder|ಫೋಟೋ/i;
  function isOpaqueRect(c) {
    const ctx = c.getContext('2d'), n = 12;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
      const x = Math.min(c.width - 1, Math.round(i / n * (c.width - 1))), y = Math.min(c.height - 1, Math.round(j / n * (c.height - 1)));
      if (ctx.getImageData(x, y, 1, 1).data[3] < 240) return false;
    }
    return true;
  }
  const toBlob = c => new Promise(r => c.toBlob(r, 'image/png'));

  async function saveAsset(c, name, group) {
    const blob = await toBlob(c), a = { id: 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: cleanName(name), group, blob, w: c.width, h: c.height };
    await DB.put('assets', a);
    a.url = URL.createObjectURL(blob);
    S.assets.set(a.id, a);
    return a;
  }

  /* Reads the layers of a PSD (bottom first). Clipping bases, smart objects and layers named
     "photo" become photo slots; everything else becomes artwork. */
  async function readLayers(file) {
    const psd = agPsd.readPsd(await file.arrayBuffer(), { skipThumbnail: true, skipCompositeImageData: true });
    if (psd.width > 30000 || psd.height > 30000) throw new Error('PSD too large');
    const flat = [];
    (function walk(list, hidden) {
      for (const l of list || []) {
        const hid = hidden || l.hidden;
        if (l.children) walk(l.children, hid);
        else if (!hid && l.canvas && l.canvas.width > 1 && l.canvas.height > 1) flat.push(l);
      }
    })(psd.children, false);
    const out = [];
    for (let i = 0; i < flat.length; i++) {
      const l = flat[i];
      if (l.clipping) continue;                               // photo clipped into the layer below: that layer is the slot
      const clippedAbove = flat[i + 1] && flat[i + 1].clipping;
      const slot = clippedAbove || !!l.placedLayer || SLOT_NAME.test(l.name || '');
      out.push({ layer: l, slot });
    }
    return { psd, out };
  }

  async function importTemplate(file) {
    const { psd, out } = await readLayers(file);
    const items = [];
    for (const { layer: l, slot } of out) {
      const box = { nx: l.left / psd.width, ny: l.top / psd.height, nw: l.canvas.width / psd.width, nh: l.canvas.height / psd.height };
      if (slot) {
        let mask = null;
        if (!isOpaqueRect(l.canvas)) mask = (await saveAsset(l.canvas, l.name || 'mask', 'template')).id;
        items.push({ kind: 'photo', mask, ...box });
      } else {
        const a = await saveAsset(l.canvas, l.name || 'layer', 'template');
        items.push({ kind: 'art', asset: a.id, ...box });
      }
    }
    // small preview
    const tw = 300, th = Math.round(tw * psd.height / psd.width), pv = Render.canvas(tw, th), pc = pv.getContext('2d');
    pc.fillStyle = '#fff'; pc.fillRect(0, 0, tw, th);
    for (const { layer: l, slot } of out) {
      const x = l.left / psd.width * tw, y = l.top / psd.height * th, w = l.canvas.width / psd.width * tw, h = l.canvas.height / psd.height * th;
      if (slot) { pc.fillStyle = '#b9b9b9'; pc.fillRect(x, y, w, h); } else pc.drawImage(l.canvas, x, y, w, h);
    }
    const t = { id: 't' + Date.now().toString(36), name: cleanName(file.name.replace(/\.psd$/i, '')), aspect: psd.width / psd.height, items, preview: pv.toDataURL('image/jpeg', .7) };
    await DB.put('templates', t);
    S.templates.push(t);
    return t;
  }

  async function importElements(file) {
    const { out } = await readLayers(file);
    const added = [];
    for (const { layer: l } of out) added.push(await saveAsset(l.canvas, l.name || file.name, 'element'));
    return added;
  }

  async function importImageElement(file) {
    const bmp = await createImageBitmap(file), c = Render.canvas(bmp.width, bmp.height);
    c.getContext('2d').drawImage(bmp, 0, 0); bmp.close();
    if (/svg/.test(file.type)) {
      const a = { id: 'a' + Date.now().toString(36), name: cleanName(file.name), group: 'element', blob: file, w: c.width, h: c.height };
      await DB.put('assets', a); a.url = URL.createObjectURL(file); S.assets.set(a.id, a); return a;
    }
    return saveAsset(c, file.name, 'element');
  }

  return { exportJPG, exportPSD, exportPDF, importTemplate, importElements, importImageElement, dpiFor };
})();
