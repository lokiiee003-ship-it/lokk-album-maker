/* LOKK Album Maker: state, editing and the panels. */
const SIZES = {
  '12x36': [36, 12, '12 × 36'], '12x30': [30, 12, '12 × 30'], '12x24': [24, 12, '12 × 24'], '10x30': [30, 10, '10 × 30'],
  '10x24': [24, 10, '10 × 24'], '8x24': [24, 8, '8 × 24'], '15x24': [24, 15, '15 × 24'], '17x24': [24, 17, '17 × 24'],
  '18x24': [24, 18, '24 × 18'], custom: [24, 12, 'Custom…'],
};
const S = { photos: [], spreads: [], assets: new Map(), templates: [], size: { key: '12x36', W: 36, H: 12 },
  per: 'auto', sort: 'story', colorMode: 'auto', theme: '#9b7bd1', cur: null, sel: null, crop: false, tab: 'photos',
  exportDpi: '300', swap: null, pick: new Set(), pside: 'R', pstyle: 'box', multi: [], view: 1, folders: [], fview: '',
  upMode: localStorage.getItem('lokk-upflow') || 'collage', nSheets: localStorage.getItem('lokk-nsheets') || '', useTpl: localStorage.getItem('lokk-usetpl') !== '0', smart: localStorage.getItem('lokk-smart') !== '0',
  glock: false, people: [], peopleOn: true, lang: localStorage.getItem('lokk-lang') === 'en' ? 'en' : 'kn' };
const $ = s => document.querySelector(s);
const main = $('#main');

/* ---------- helpers ---------- */
function toast(t, ms = 2600, undo = false) {
  const el = $('#toast'); el.textContent = t;
  if (undo) { const b = document.createElement('button'); b.textContent = '↶ Undo'; b.onclick = () => { el.classList.remove('show'); typeof undo === 'function' ? undo() : undoRedo(hist.undo, hist.redo); }; el.append(' ', b); ms = Math.max(ms, 6000); }
  el.classList.toggle('act', !!undo); el.classList.add('show'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('show'), ms);
}
const spBySid = sid => S.spreads.find(s => s.sid === sid);
const curSp = () => spBySid(S.cur) || S.spreads[0];
const selItem = () => { const sp = curSp(); return sp && S.sel ? sp.items.find(i => i.id === S.sel) : null; };
const livePhotos = () => S.photos.filter(p => p && !p.removed);
const albumPhotos = () => livePhotos().filter(p => !p.folder);        // main album, not inside a folder
const folderPhotos = f => livePhotos().filter(p => p.folder === f);
/* every folder gets its own sheet with all its photos */
function syncFolderSheet(f) {
  const ids = folderPhotos(f).map(p => p.id);
  let sp = S.spreads.find(s => s.folder === f);
  if (!ids.length) { if (sp && !sp.items.some(i => i.user)) S.spreads = S.spreads.filter(s => s !== sp); else if (sp) { sp.ids = []; build(sp); } return null; }
  if (!sp) { sp = newSheet(ids, S.spreads.length); sp.folder = f; S.spreads.push(sp); }
  else if (sp.ids.join() !== ids.join()) {
    sp.ids = ids;
    if (sp.design !== 'pages') { refit(sp); if (!sp.design.startsWith('tpl:')) sp.design = pickDesign(ids.length, S.spreads.indexOf(sp)); sp.v = 0; sp.accent = autoAccent(ids); }
    build(sp);
  }
  return sp;
}
function moveToFolder(ids, f) {
  if (!ids.length) return;
  snap(true);
  const from = new Set(ids.map(id => S.photos[id].folder).filter(Boolean));
  ids.forEach(id => {
    S.photos[id].folder = f || undefined;
    // leave the album sheets: the photo now lives on its folder's sheet
    if (f) S.spreads.forEach(sp => { if (sp.folder === f) return; sp.items.forEach(i => { if (i.photo === id) i.photo = null; }); if (sp.ids.includes(id)) { sp.ids = sp.ids.filter(x => x !== id); if (sp.design !== 'pages') build(sp); else buildPages(sp); } });
  });
  for (const o of from) syncFolderSheet(o);
  let sp = null; if (f) { if (!S.folders.includes(f)) S.folders.push(f); sp = syncFolderSheet(f); }
  S.pick.clear(); if (sp) { S.cur = sp.sid; S.sel = null; }
  Project.dirty(); renderAll();
  if (sp) setTimeout(() => { const el = main.querySelector(`.sheet[data-sid="${sp.sid}"]`); if (el) el.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 50);
  toast(f ? `${ids.length} photos ${f} folder-ge hodvu — adara sheet bere ide` : `${ids.length} photos album-ge vaapas bandvu`, 4500);
}
function newFolder() {
  let n = 1; while (S.folders.includes('Selected' + (n > 1 ? ' ' + n : ''))) n++;
  const f = 'Selected' + (n > 1 ? ' ' + n : '');
  S.folders.push(f); S.fview = f; Project.dirty(); return f;
}
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const usedCounts = () => { const m = new Map(); S.spreads.forEach(sp => sp.items.forEach(i => { if (i.kind === 'photo' && i.photo != null) m.set(i.photo, (m.get(i.photo) || 0) + 1); })); return m; };
function photoItem(c, photo, o = {}) {
  return { id: uid(), kind: 'photo', x: c.x, y: c.y, w: c.w, h: c.h, rot: 0, photo, px: .5, py: .4, zoom: 1, shape: 'rect', border: 0,
    borderColor: '#ffffff', shadow: 0, bw: false, fade: 0, blur: 0, opacity: 1, ...o };
}
function syncIds(sp) {
  const present = [];
  sp.items.forEach(i => { if (i.kind === 'photo' && i.photo != null && !present.includes(i.photo)) present.push(i.photo); });
  sp.ids = [...sp.ids.filter(id => present.includes(id)), ...present.filter(id => !sp.ids.includes(id))];
}

/* ---------- undo ---------- */
const hist = { undo: [], redo: [], last: 0 };
function snap(force) {
  Project.dirty();
  const now = Date.now();
  if (!force && now - hist.last < 800) return;
  hist.last = now;
  hist.undo.push(histState());
  if (hist.undo.length > 60) hist.undo.shift();
  hist.redo = [];
}
const histState = () => JSON.stringify({ sp: S.spreads, rm: S.photos.filter(p => p && p.removed).map(p => p.id), fd: S.photos.map(p => (p && p.folder) || ''), fl: S.folders, sz: S.size });
function undoRedo(from, to) {
  if (!from.length) return;
  to.push(histState());
  const st = JSON.parse(from.pop());
  S.spreads = st.sp;
  S.photos.forEach(p => { if (p && p.file) p.removed = st.rm.includes(p.id); });
  if (st.fd) { S.photos.forEach((p, i) => { if (p) p.folder = st.fd[i] || undefined; }); S.folders = st.fl; }
  if (st.sz) { S.size = st.sz; $('#size').value = S.size.key; $('#customSize').hidden = S.size.key !== 'custom'; }
  S.sel = null; S.multi = []; S.crop = false; hist.last = 0;
  Project.dirty();
  renderAll();
}

/* ---------- projects: saved on this computer (IndexedDB), original photo files kept as they are ---------- */
const Project = (() => {
  let id = null, name = '', timer = null, busy = false, again = false, warned = 0, bad = '';
  const label = t => { const el = $('#saveState'); if (el) el.textContent = t; };
  function dirty() { if (!id && !S.photos.length) return; label('Saving…'); clearTimeout(timer); timer = setTimeout(save, 1500); }
  async function save() {
    if (!DB.ok()) { label('Not saved (storage off)'); return; }
    if (!id && !livePhotos().length && !S.spreads.length) { label(''); return; }
    if (busy) { again = true; return; }
    busy = true; bad = '';
    try {
      if (!id) { id = 'p' + Date.now().toString(36); name = name || 'Album ' + new Date().toLocaleDateString('en-IN'); $('#projName').value = name; }
      for (const p of S.photos) if (p && p.removed && p.saved) { await DB.del('photos', id + '/' + p.id); p.saved = false; }
      for (const p of S.photos) if (p && !p.removed && !p.saved && p.file) {
        await DB.put('photos', { key: id + '/' + p.id, ...(p.path ? { path: p.path } : { file: p.copy || p.file }), thumb: p.thumbBlob }).catch(async e => { if (e?.name !== 'QuotaExceededError') throw e; p.lite = 2; await DB.put('photos', { key: id + '/' + p.id, file: p.thumbBlob, thumb: p.thumbBlob }); });   // no room at all: at least the preview
        p.saved = true; p.copy = null;
      }
      await DB.put('projects', { id, name, story: 1, updated: Date.now(), size: S.size, per: S.per, sort: S.sort, colorMode: S.colorMode, theme: S.theme,
        exportDpi: S.exportDpi, spreads: S.spreads, uid: UID,
        photos: S.photos.map(p => p && !p.removed ? { id: p.id, name: p.name, lm: p.lm, shot: p.shot, bytes: p.bytes, lite: p.lite, w: p.w, h: p.h, ar: p.ar, hist: p.hist, folder: p.folder, star: p.star, faces: p.faces, fb: p.fb } : null), folders: S.folders, people: S.people, peopleOn: S.peopleOn });
      localStorage.setItem('lokk-last-project' + Gate.suffix, id);
      const low = S.photos.filter(p => p && !p.removed && p.lite === 2).length;
      if (low) { if (low !== warned) toast(L(`Computer storage full: ${low} photos preview maatra save aagive. Ivattu ne export maadi, athava jaaga maadi photos matte upload maadi`, `Storage is full: only a preview of ${low} photos is saved. Export today, or free some space and upload the photos again`), 12000); warned = low; label(L('⚠ Storage full: preview maatra save', '⚠ Storage full: only previews saved')); }
      else label('Saved ✓ ' + new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }));
    } catch (e) { console.error(e); bad = e.message || 'storage'; label('Save failed: ' + bad); toast(L('⚠ Album save aaglilla: ', '⚠ The album was not saved: ') + bad + L('. Matte try aagutte', '. Trying again'), 8000); clearTimeout(timer); timer = setTimeout(save, 8000); }
    busy = false;
    if (again) { again = false; save(); }
  }
  /* everything waiting is saved now */
  async function flush() { clearTimeout(timer); for (let i = 0; i < 200 && busy; i++) await new Promise(r => setTimeout(r, 50)); await save(); }
  async function create(n, k) {   // a new album has its own file from the start
    if (id) await flush(); reset(); const z = SIZES[k] || SIZES['12x36']; S.size = { key: SIZES[k] ? k : '12x36', W: z[0], H: z[1] }; $('#size').value = S.size.key; $('#customSize').hidden = true;
    id = 'p' + Date.now().toString(36); name = cleanName(n); $('#projName').value = name; await save(); renderAll();
  }
  async function renameOf(pid, n) { n = cleanName(n); if (pid === id) { name = n; $('#projName').value = n; return flush(); } const p = await DB.get('projects', pid); if (p) { p.name = n; await DB.put('projects', p); } }
  async function open(pid) {
    clearTimeout(timer); const pr = await DB.get('projects', pid);
    if (!pr) return false;
    S.photos.forEach(p => p && p.thumb && URL.revokeObjectURL(p.thumb));
    const recs = await DB.allPrefix('photos', pid + '/'), byId = new Map(recs.map(r => [+r.key.split('/')[1], r]));
    S.photos = pr.photos.map((m, i) => {
      const r = m && byId.get(m.id);
      if (!r) return { id: i, removed: true };
      return { ...m, name: cleanName(m.name), file: r.file || { size: m.bytes }, path: r.path, thumbBlob: r.thumb, thumb: URL.createObjectURL(r.thumb), saved: true };
    });
    Object.assign(S, { size: pr.size, per: pr.per, sort: pr.sort === 'added' && !pr.story ? 'story' : pr.sort, colorMode: pr.colorMode, theme: pr.theme, exportDpi: pr.exportDpi || '300',
      spreads: pr.spreads, sel: null, crop: false, swap: null, folders: pr.folders || [], fview: '', people: pr.people || [], peopleOn: pr.peopleOn !== false, pick: new Set() }); People.touch();
    S.spreads.forEach(sp => sp.items.forEach(it => { if (it.photo != null && (!S.photos[it.photo] || S.photos[it.photo].removed)) it.photo = null; }));
    S.cur = S.spreads[0] ? S.spreads[0].sid : null;
    UID = Math.max(UID, pr.uid || 1);
    id = pr.id; name = cleanName(pr.name);
    hist.undo = []; hist.redo = [];
    localStorage.setItem('lokk-last-project' + Gate.suffix, id);
    $('#projName').value = name; $('#size').value = S.size.key; $('#dpi').value = S.exportDpi;
    $('#customSize').hidden = S.size.key !== 'custom';
    label('Opened ✓');
    renderAll(); Disk.check(id);
    return true;
  }
  function reset() {
    clearTimeout(timer);
    S.photos.forEach(p => p && p.thumb && URL.revokeObjectURL(p.thumb));
    Object.assign(S, { photos: [], spreads: [], cur: null, sel: null, crop: false, swap: null, folders: [], fview: '', people: [], peopleOn: true, pick: new Set() });
    id = null; name = ''; hist.undo = []; hist.redo = [];
    $('#projName').value = ''; label('');
    renderAll();
  }
  async function remove(pid) { await DB.del('projects', pid); await DB.delPrefix('photos', pid + '/'); if (pid === id) reset(); }
  async function removePhoto(pid) { if (id) await DB.del('photos', id + '/' + pid); }
  async function list() { return ((await DB.all('projects')) || []).sort((a, b) => b.updated - a.updated); }
  return { dirty, save, flush, create, renameOf, open, reset, remove, removePhoto, list, get id() { return id; }, get bad() { return bad; }, rename(n) { name = n; dirty(); } };
})();

/* ---------- photos ---------- */
const isPic = f => /\.(jpe?g|png|webp)$/i.test(f.name), inOrder = l => [...l].sort((a, b) => (a.webkitRelativePath || a.name).localeCompare(b.webkitRelativePath || b.name, undefined, { numeric: true }));
/* files that were dropped, with everything inside dropped folders */
async function dropped(dt) {
  const es = [...(dt.items || [])].map(i => i.webkitGetAsEntry && i.webkitGetAsEntry()), files = [...dt.files]; if (!es.some(e => e && e.isDirectory)) return files;
  const out = [], walk = async e => {
    if (e.isFile) { const f = await new Promise((ok, no) => e.file(ok, no)).catch(() => null); if (f && isPic(f)) out.push(f); return; }
    const r = e.createReader(); for (;;) { const l = await new Promise((ok, no) => r.readEntries(ok, no)).catch(() => []); if (!l.length) break; for (const x of l.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))) await walk(x); }
  };
  for (const e of es) if (e) await walk(e); return out;
}
async function addFiles(list, opts = {}) {
  const files = [...list].filter(f => /^image\/(jpeg|png|webp)$/.test(f.type) || /\.(jpe?g|png|webp)$/i.test(f.name));
  const added = [], skipped = [], used = new Set(S.spreads.flatMap(sp => sp.ids)); let same = 0, back = 0;
  /* the browser gives a limited room for saving: when the originals do not fit, a 300 DPI print copy is saved (this session still uses the original) */
  const est = navigator.storage && navigator.storage.estimate ? await navigator.storage.estimate().catch(() => null) : null, total = files.reduce((s, f) => s + f.size, 0) + S.photos.reduce((s, p) => s + (p && !p.removed && !p.saved && p.file ? p.file.size : 0), 0);
  const small = !Disk.on && !!(est && est.quota && total > (est.quota - est.usage) * .8), PRINT = Math.round(Math.max(S.size.W / 2, S.size.H) * 300);
  let n = 0;
  for (const f of files) {
    if (n && n % 8 === 0) Project.save();   // saved while loading: closing the page in between does not lose them
    const old = S.photos.find(p => p && !p.removed && p.bytes === f.size && p.lm === f.lastModified && p.name === cleanName(f.name) && (p.folder || '') === (opts.folder || ''));
    if (old) {   // the same file again: not twice in the album
      n++; const at = Disk.path(f); if (at && at !== old.path) { old.path = at; old.file = f; old.saved = false; } if (old.lite) { old.file = f; old.lite = 0; old.saved = small; back++; if (small) old.lite = 1; } else same++;
      if (opts.noSheets || opts.folder || !used.has(old.id)) added.push(old.id); continue;
    }
    $('#status').textContent = `Loading photo ${++n} / ${files.length}…`;
    try {
      const bmp = await createImageBitmap(f);
      const w = bmp.width, h = bmp.height, k = Math.min(1, 1200 / Math.max(w, h));
      const cv = Render.canvas(w * k, h * k), cx = cv.getContext('2d');
      cx.drawImage(bmp, 0, 0, cv.width, cv.height);
      const sm = Render.canvas(64, 64 * h / w); sm.getContext('2d').drawImage(bmp, 0, 0, sm.width, sm.height);
      let copy = null; if (small && f.size > 3e6) { const z = Math.min(1, PRINT / Math.max(w, h)), pc = Render.canvas(w * z, h * z), px = pc.getContext('2d'); px.imageSmoothingQuality = 'high'; px.drawImage(bmp, 0, 0, pc.width, pc.height); copy = await new Promise(r => pc.toBlob(r, 'image/jpeg', .93)); pc.width = pc.height = 0; if (copy && copy.size > f.size) copy = null; }
      bmp.close();
      const hst = Color.histogram(sm.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, sm.width, sm.height));
      const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', .86));
      const id = S.photos.length;
      S.photos.push({ id, file: f, path: Disk.path(f) || undefined, name: cleanName(f.name), lm: f.lastModified, shot: await Pro.shot(f), bytes: f.size, copy, lite: copy ? 1 : 0, w, h, ar: w / h, thumb: URL.createObjectURL(blob), thumbBlob: blob, hist: hst });
      added.push(id);
    } catch (e) { skipped.push(f.name); }
  }
  if (same && !opts.noSheets) toast(L(`${same} photos munche ne ive, matte serisilla`, `${same} photos were already here and were not added twice`), 5000);
  if (back) toast(L(`${back} original photos matte sikkavu`, `${back} original photos are back`), 5000);
  if (small && !same && !back) toast(L('Photos tumba dodda: album-ge 300 DPI print copy save aagutte. Original quality export ivattu ne maadabahudu', 'These photos are very large: a 300 DPI print copy is saved with the album. Full original quality export works until you close this page'), 9000);
  if (skipped.length) toast(`${skipped.length} photo open aaglilla: ${skipped.slice(0, 3).join(', ')}`, 5000);
  if (added.length && S.people.length && People.active()) { try { await People.scan(added); } catch (e) { console.error(e); } }   // so the sheets know who is in them
  const manual = S.upMode === 'manual' && !opts.noSheets && !opts.folder, collage = S.upMode === 'collage' && !opts.noSheets && !opts.folder;
  if (manual && added.length) toast(`${added.length} photos library-ge bandvu. Bekaada photos ✓ maadi → "⤓ Import" ottiri`, 6000);
  if (!manual && !opts.noSheets && added.length && S.smart && S.upMode === 'auto') await People.look(added).catch(e => console.error(e));   // to know which photo should be the big one
  if (manual || collage) { /* library only: you choose which photos go together, or the collage window opens below */ }
  else if (opts.folder && added.length) { added.forEach(id => { S.photos[id].folder = opts.folder; }); snap(true); syncFolderSheet(opts.folder); }
  else if (!opts.noSheets && added.length) { snap(true); makeSheets(added); }
  if (added.length) Project.dirty();
  renderAll();
  if (collage && added.length) Collage.open(added);
  return added;
}
function sortedIds(ids) {
  const a = [...ids];
  if (S.sort === 'story') Pro.story(a);
  else if (S.sort === 'name') a.sort((x, y) => S.photos[x].name.localeCompare(S.photos[y].name, undefined, { numeric: true }));
  else if (S.sort === 'date') a.sort((x, y) => S.photos[x].lm - S.photos[y].lm || x - y);
  else a.sort((x, y) => x - y);
  return a;
}

/* ---------- sheets ---------- */
function autoAccent(ids) {
  if (S.colorMode === 'fixed') return S.theme;
  return Color.swatches(ids.map(id => S.photos[id].hist), 1)[0] || S.theme;
}
function newSheet(ids, idx, design) {
  const sp = { sid: uid(), ids: [...ids], design: design || 'blank', v: 0, accent: autoAccent(ids), bg: '#ffffff', items: [] };
  if (!design) Sheets.auto(sp, ids, idx);
  build(sp, idx);
  return sp;
}
/* photos of the sheet that are not inside a layout added by hand */
function freeIds(sp) { const f = new Set(sp.items.filter(i => i.user && i.kind === 'photo').map(i => i.photo)); return sp.ids.filter(id => !f.has(id)); }
/* photo count changed: an album-sheet design with other places is swapped for a matching one */
/* the photo that gets the big place: the one you highlighted, else a photo of the chosen people */
const heroFor = (sp, ids) => sp.hero != null && ids.includes(sp.hero) ? sp.hero : People.hero(ids);
function refit(sp, i = S.spreads.indexOf(sp)) {
  if (!sp.design.startsWith('tpl:')) return;
  const t = S.templates.find(t => 'tpl:' + t.id === sp.design), ids = freeIds(sp);
  if (!ids.length || (t && tplSlots(t) === ids.length)) return;
  const fx = t && Sheets.fixOf(sp);
  if (fx && (tplSlots(t) > ids.length || Sheets.adapt(t, ids.length, heroFor(sp, ids) != null))) { if (tplSlots(t) < ids.length) fx.adapt = true; return; }   // you chose this design: keep it
  Sheets.auto(sp, ids, i);
}
/* Layout ▶ / ◀ : on an album-sheet design go through all that match, then the ready-made designs */
function nextLayout(sp, d, i = S.spreads.indexOf(sp)) {
  if (sp.design.startsWith('tpl:')) {
    const m = tplsFor(freeIds(sp).length), at = m.findIndex(t => 'tpl:' + t.id === sp.design), to = at < 0 ? 0 : at + d;
    if (m[to]) sp.design = 'tpl:' + m[to].id; else { sp.design = pickDesign(sp.ids.length, i); sp.v = 0; }
  } else sp.v += d;
  build(sp, i);
}
function build(sp, idx = S.spreads.indexOf(sp)) {
  const { W, H } = S.size;
  if (sp.design.startsWith('tpl:')) {
    const t = S.templates.find(t => 'tpl:' + t.id === sp.design);
    const n = freeIds(sp).length, fx = t && Sheets.fixOf(sp);
    if (t && (tplSlots(t) >= n || (fx && Sheets.adapt(t, n, heroFor(sp, freeIds(sp)) != null)))) return applyTemplate(sp, t);
    Sheets.auto(sp, freeIds(sp), idx);   // more photos than places: another design
    if (sp.design.startsWith('tpl:')) return build(sp, idx);
  }
  if (sp.design === 'pages') return buildPages(sp);
  if (!sp.ids.length && DESIGNS[sp.design].basic) {   // no photos yet: empty places to fill
    const out = DESIGNS[sp.design].build({ list: Array.from({ length: DESIGNS[sp.design].basic }, () => ({ id: null, ar: 1.2 })), W, H, v: sp.v, idx: 0 });
    sp.bg = out.bg; sp.items = [...out.items, ...sp.items.filter(i => i.user)]; return;
  }
  if (!sp.ids.length && sp.design !== 'blank') { sp.items = sp.items.filter(i => i.kind !== 'photo'); return; }
  const inFrames = new Set(sp.items.filter(i => i.user && i.kind === 'photo').map(i => i.photo)), free = sp.ids.filter(id => !inFrames.has(id));
  if (!free.length && sp.design !== 'blank') { sp.items = sp.items.filter(i => i.user); return; }
  const out = DESIGNS[sp.design].build({ list: free.map(id => ({ id, ar: S.photos[id].ar })), W, H, v: sp.v, idx: Math.max(0, idx), hero: heroFor(sp, free), sp });
  if (out.exact) { sp.bg = out.bg; sp.items = [...out.items, ...sp.items.filter(i => i.user)]; return; }   // smart: frames already have the exact photo shape
  const ph = out.items.filter(i => i.kind === 'photo'), h = heroFor(sp, free), big = ph.filter(i => !i.blur && !i.fade).sort((a, b) => b.w * b.h - a.w * a.h)[0];
  if (h != null && big && big.photo !== h) { const o = big.photo; ph.forEach(i => { i.photo = i.photo === o ? h : i.photo === h ? o : i.photo; }); }   // the highlighted photo gets the biggest place
  ph.forEach(i => People.crop(i));
  sp.bg = out.bg; sp.items = [...out.items, ...sp.items.filter(i => i.user)];   // text / elements you added stay
}
build = (base => function (sp, idx) { base(sp, idx); Cover.again(sp); })(build);   // covers put on its pages stay
/* ---------- page mode: left page and right page designed separately ---------- */
const PSTYLES = {
  box: { name: '▢ Box', shape: 'rect', border: .01, shadow: .006 },
  grid: { name: '▦ Grid', shape: 'rect', gap: .008 },
  round: { name: '▢ Rounded', shape: 'round', shadow: .006 },
  circle: { name: '◯ Circle', shape: 'circle', square: true, border: .008, shadow: .005 },
  arch: { name: '⌓ Arch', shape: 'arch', border: .008 },
  row: { name: '▭▭▭ One line', shape: 'rect', row: true, border: .008, shadow: .006 },
  polaroid: { name: '▣ Polaroid', shape: 'rect', border: .018, shadow: .01, tilt: true },
  panel: { name: '■ Colour panel', shape: 'rect', border: .01, panel: true },
  fit: { name: '⤢ Full photo (no cut)', shape: 'rect', fitWhole: true, border: .006, shadow: .005 },
  f2: { name: '▭ 4×6 · 2 box', shape: 'rect', four: 2, shadow: .004 },   // real 4 x 6 inch boxes, no border, small gap
  f3: { name: '▭ 4×6 · 3 box', shape: 'rect', four: 3, shadow: .004 },
  f4: { name: '▭ 4×6 · 4 box', shape: 'rect', four: 4, shadow: .004 },
};
/* n boxes of 4 x 6 inches on a page (smaller only when the page is too small). Layout ▶ turns them upright. */
function fourBySix(n, r, v) {
  const g = .15, fit = up => { const bw = up ? 4 : 6, bh = up ? 6 : 4, [c, rw] = up ? [n, 1] : n === 4 ? [2, 2] : [1, n]; return { bw, bh, c, rw, k: Math.min(1, r.w / (c * bw + (c - 1) * g), r.h / (rw * bh + (rw - 1) * g)) }; };
  const a = fit(false), b = fit(true), first = a.k >= 1 || a.k >= b.k ? a : b, { bw, bh, c, rw, k } = v % 2 ? (first === a ? b : a) : first;   // the one that keeps real 4 x 6 first
  const w = bw * k, h = bh * k, gg = g * k;
  const x0 = r.x + (r.w - (c * w + (c - 1) * gg)) / 2, y0 = r.y + (r.h - (rw * h + (rw - 1) * gg)) / 2;
  return Array.from({ length: n }, (_, i) => ({ x: x0 + (i % c) * (w + gg), y: y0 + Math.floor(i / c) * (h + gg), w, h }));
}
const SIDE_NAME = { L: 'Left page', R: 'Right page', F: 'Full sheet' };
function pageRect(side) {
  const { W, H } = S.size, m = H * .06;
  return side === 'F' ? { x: m, y: m, w: W - 2 * m, h: H - 2 * m } : { x: side === 'L' ? m : W / 2 + m, y: m, w: W / 2 - 2 * m, h: H - 2 * m };
}
function pageItems(side, pg, sv) {
  const { W, H } = S.size, st = PSTYLES[pg.style] || PSTYLES.box, out = [];
  let r = pageRect(side);
  if (!pg.ids.length) return out;
  if (st.panel) {
    const m = H * .03;
    out.push({ id: uid(), kind: 'block', x: r.x - m, y: r.y - m, w: r.w + 2 * m, h: r.h + 2 * m, rot: 0, color: '@accent', shape: 'rect', opacity: 1, page: side });
    r = { x: r.x + H * .04, y: r.y + H * .04, w: r.w - H * .08, h: r.h - H * .08 };
  }
  const g = H * (st.gap ?? .025), v = (pg.v || 0) + (sv || 0);
  const list = pg.ids.map(id => ({ id, ar: st.square ? 1 : S.photos[id].ar }));
  let cells;
  if (st.four) {
    const boxes = fourBySix(st.four, r, v);
    boxes.forEach((b, i) => out.push(photoItem(b, pg.ids[i] ?? null, { shadow: st.shadow * H, page: side })));
    return out;
  }
  if (st.row) {   // all photos side by side in one line, each keeps its own shape
    const sum = list.reduce((a, p) => a + p.ar, 0), h = Math.min(r.h * .8, (r.w - g * (list.length - 1)) / sum);
    let x = r.x + (r.w - (sum * h + g * (list.length - 1))) / 2; const y = r.y + (r.h - h) / 2;
    cells = list.map(p => { const c = { id: p.id, x, y, w: p.ar * h, h }; x += c.w + g; return c; });
  } else if (side === 'F' && list.length > 1) {
    const L = { ...r, w: r.w / 2 - H * .06 }, R = { ...L, x: W / 2 + H * .06 };
    cells = Engine.split(list, L, R, r, g, v);
  } else cells = Engine.box(list, r, g, v);
  cells.forEach((c, i) => {
    let { x, y, w, h } = c; const ar = S.photos[c.id].ar;
    if (st.square) { const q = Math.min(w, h); x += (w - q) / 2; y += (h - q) / 2; w = h = q; }
    if (st.fitWhole) { const fw = Math.min(w, h * ar), fh = fw / ar; x += (w - fw) / 2; y += (h - fh) / 2; w = fw; h = fh; }
    const shape = st.shape === 'arch' ? (w / h < 1.05 ? 'arch' : 'round') : st.shape;
    out.push(photoItem({ x, y, w, h }, c.id, { shape, border: (st.border || 0) * H, borderColor: '#ffffff', shadow: (st.shadow || 0) * H,
      rot: st.tilt ? [-3, 2, -2, 3][i % 4] : 0, page: side }));
  });
  return out;
}
function buildPages(sp) {
  const P = sp.pages || (sp.pages = {});
  const ok = id => sp.ids.includes(id) && S.photos[id] && !S.photos[id].removed;
  for (const k of Object.keys(P)) { P[k].ids = P[k].ids.filter(ok); if (!P[k].ids.length && P[k].auto) delete P[k]; }
  const used = new Set(Object.values(P).flatMap(p => p.ids));
  const rest = sp.ids.filter(id => !used.has(id));
  if (rest.length) {   // photos not given a page go to the free page
    const free = P.F ? 'F' : !P.L ? 'L' : !P.R ? 'R' : P.L.auto ? 'L' : P.R.auto ? 'R' : null;
    if (free && P[free]) P[free].ids.push(...rest);
    else if (free) P[free] = { ids: rest, style: 'box', v: 0, auto: true };
    else sp.ids = sp.ids.filter(id => used.has(id));
  }
  const items = [];
  for (const k of ['F', 'L', 'R']) if (P[k]) items.push(...pageItems(k, P[k], sp.v));
  sp.items = [...items, ...sp.items.filter(i => i.user)];
}
/* put photos on one page of a sheet with a style; the other page is kept */
function placePage(sp, side, ids, style, v = 0) {
  if (sp.design !== 'pages') { sp.design = 'pages'; sp.pages = {}; sp.v = 0; if (/^@/.test(sp.bg) || !sp.bg) sp.bg = '#ffffff'; }
  const P = sp.pages;
  if (side === 'F') { for (const k of Object.keys(P)) delete P[k]; }
  else delete P.F;
  for (const k of Object.keys(P)) if (k !== side) P[k].ids = P[k].ids.filter(x => !ids.includes(x));
  P[side] = { ids: [...ids], style, v };
  for (const id of ids) if (!sp.ids.includes(id)) sp.ids.push(id);
  buildPages(sp);
}
function clearPage(sp, side) {
  if (sp.design !== 'pages' || !sp.pages[side]) return;
  const gone = sp.pages[side].ids;
  sp.ids = sp.ids.filter(id => !gone.includes(id));
  sp.pages[side] = { ids: [], style: sp.pages[side].style, v: 0 };   // stays empty
  buildPages(sp);
}
/* which photos a page action uses: ✓ picked in library, else the sheet's photos not on the other page */
function photosFor(sp, side, n) {
  const mp = multiItems().filter(i => i.kind === 'photo' && i.photo != null).map(i => i.photo);
  if (mp.length) { S.multi = []; return mp.slice(0, n || 99); }
  if (S.pick.size) return [...S.pick].slice(0, n || 99);
  let ids = sp.ids.slice();
  if (sp.design === 'pages' && side !== 'F') {
    const other = sp.pages[side === 'L' ? 'R' : 'L'];
    if (other && !other.auto && n == null) ids = ids.filter(id => !other.ids.includes(id));
  }
  if (n == null && !ids.length) { const used = usedCounts(); ids = livePhotos().filter(p => !used.has(p.id)).map(p => p.id).slice(0, 4); }
  if (n != null && ids.length < n) {   // not enough on the sheet: take unused library photos
    const used = usedCounts();
    ids.push(...livePhotos().filter(p => !used.has(p.id) && !ids.includes(p.id)).map(p => p.id).slice(0, n - ids.length));
  }
  return n != null ? ids.slice(0, n) : ids;
}
function applyTemplate(sp, t) {
  const { W, H } = S.size; let k = 0, tk = 0;
  const left = freeIds(sp), mine = sp.items.filter(i => i.user);   // text / elements / layouts you added stay
  const hero = heroFor(sp, left), fx = Sheets.fixOf(sp), n = left.length, ed = n && (fx && fx.adapt ? tplSlots(t) !== n : tplSlots(t) < n) ? Sheets.adapt(t, n, hero != null) : null;
  sp.bg = t.bg || '#ffffff';
  sp.items = (ed || t).items.map(ti => {
    if (ti.kind === 'text') return NewSheets.title(ti, W, H, sp, t, tk++);
    let box = { x: ti.nx * W, y: ti.ny * H, w: ti.nw * W, h: ti.nh * H };
    if (ti.shape === 'circle') { const q = Math.sqrt(box.w * box.h), o = ti.nw * t.aspect / ti.nh; if (Math.abs(o - 1) < .06) { box.x += (box.w - q) / 2; box.y += (box.h - q) / 2; box.w = box.h = q; } }
    if (ti.kind === 'block') return { id: uid(), kind: 'block', ...box, rot: 0, color: ti.color, shape: ti.shape || 'rect', opacity: ti.opacity ?? 1, ...(ti.bdesign ? { bdesign: true } : {}) };
    if (ti.kind === 'art' && ti.keep && S.assets.has(ti.asset)) box = NewSheets.whole(box, S.assets.get(ti.asset), ti);
    if (ti.kind === 'art') return { id: uid(), kind: 'art', asset: ti.asset, ...box, rot: 0, opacity: ti.opacity ?? 1, tint: ti.tint || null, flip: false };
    return photoItem(box, null, { mask: ti.mask, shape: ti.shape || 'rect', opacity: ti.opacity ?? 1, bw: !!ti.bw, slot: k++, ...(ti.line ? { border: ti.line * H, shadow: ti.shade * H } : {}) });
  });
  // each photo goes to the slot whose shape fits it best (portrait → tall slot), biggest slots first
  const slots = sp.items.filter(i => i.kind === 'photo').sort((a, b) => b.w * b.h - a.w * a.h);
  if (hero != null && slots.length) {   // highlighted photo: the biggest clear place
    const src = (ed || t).items, hp = Sheets.heroPlace(src), at = hp ? slots.find(s => s.slot === src.filter(i => i.kind === 'photo').indexOf(hp.i)) : slots[0];
    at.photo = left.splice(left.indexOf(hero), 1)[0]; slots.splice(slots.indexOf(at), 1);
  }
  for (const sl of slots) {
    if (!left.length) break;
    let best = 0, bd = Infinity;
    left.forEach((id, j) => { const d = Math.abs(Math.log((sl.w / sl.h) / S.photos[id].ar)); if (d < bd - 1e-9) { bd = d; best = j; } });
    sl.photo = left.splice(best, 1)[0];
  }
  sp.items.forEach(i => { delete i.slot; if (i.photo != null) People.crop(i); }); sp.items.push(...mine); if (t.isNew) Backdrop.fix(sp);
}
const tplSlots = t => t.items.filter(i => i.kind === 'photo').length;
const tplsFor = n => S.templates.filter(t => tplSlots(t) === n && Sheets.fits(t) && Sheets.good(t));
function makeSheets(ids) {
  const own = S.per === 'auto' && (S.smart ? Pro.group(sortedIds(ids)).map(g => ({ ids: g })) : Sheets.group(sortedIds(ids)));
  if (own) own.forEach(g => S.spreads.push(newSheet(g.ids, S.spreads.length, g.design)));
  else {
  const groups = Engine.group(sortedIds(ids).map(id => ({ id, ar: S.photos[id].ar })), S.per, S.size.W, S.size.H);
  for (const g of groups) S.spreads.push(newSheet(g.map(p => p.id), S.spreads.length));
  }
  if (!S.cur && S.spreads.length) S.cur = S.spreads[0].sid;
}
/* all album photos → exactly N sheets, designed; folder sheets stay as they are */
function makeAlbumN(N, o = {}) {   // o.ids = only these photos, in this order; o.add = keep the sheets that are there
  const ids = o.ids || sortedIds(albumPhotos().map(p => p.id));
  if (!ids.length) return toast('Modalu photos upload maadi');
  N = Math.max(1, Math.min(+N || 1, ids.length));
  const keep = S.spreads.filter(sp => sp.folder), was = o.add ? S.spreads.filter(sp => !sp.folder) : [];
  snap(true); S.spreads = was; S.cur = null; S.sel = null;
  const groups = S.smart ? Pro.split(ids, N).map(g => g.map(id => ({ id }))) : Engine.groupCount(ids.map(id => ({ id, ar: S.photos[id].ar })), N, S.size.W, S.size.H);
  groups.forEach(g => S.spreads.push(newSheet(g.map(p => p.id), S.spreads.length)));
  S.cur = S.spreads[o.add ? S.spreads.length - groups.length : 0]?.sid; S.spreads.push(...keep);
  renderAll(); const first = main.querySelector('.sheet.cur'); if (first) first.scrollIntoView({ block: 'start' });
  toast(`${ids.length} photos → ${groups.length} sheets ready. Bekaada sheet-na Layout ▶ / design / drag-inda change maadi`, 7000, true);
  return groups.length;
}
function remakeAlbum() {
  const had = S.spreads.length;
  const keep = S.spreads.filter(sp => sp.folder);
  snap(true); S.spreads = []; S.cur = null; S.sel = null;
  makeSheets(albumPhotos().map(p => p.id)); S.spreads.push(...keep); renderAll();
  if (had) toast('Album hosadaagi maadide', 6000, true);
}
function rebuildAll() { S.spreads.forEach((sp, i) => build(sp, i)); }
/* backdrops stay at the back and fill their page after any rebuild */
const build0 = build; build = function (sp, i) { const r = build0(sp, i); Backdrop.fix(sp); return r; };

/* ---------- rendering ---------- */
function sheetEl(sp, i) {
  const sec = document.createElement('section');
  sec.className = 'sheet' + (sp.sid === S.cur ? ' cur' : ''); sec.dataset.sid = sp.sid;
  const opts = Object.entries(DESIGNS).filter(([k, d]) => !d.hidden || sp.design === k).map(([k, d]) => `<option value="${k}"${sp.design === k ? ' selected' : ''}>${d.name}</option>`).join('') +
    S.templates.filter(t => sp.design === 'tpl:' + t.id || !t.pack || (tplSlots(t) === sp.ids.length && Sheets.fits(t))).map(t => `<option value="tpl:${t.id}"${sp.design === 'tpl:' + t.id ? ' selected' : ''}>${t.pack ? '' : 'PSD: '}${t.name}</option>`).join('') +
    (sp.design === 'pages' ? '<option value="pages" selected>Left / Right pages</option>' : '');
  sec.innerHTML = `<div class="bar"><b>Sheet ${i + 1}</b>${sp.folder ? `<span class="ftag">${sp.folder}</span>` : ''}<span class="muted">${sp.ids.length} photos</span>
    <select data-a="design" title="Design">${opts}</select>
    <button data-a="prev" title="Previous layout">◀</button><button data-a="next" title="Next layout">Layout ▶</button>${S.templates.length ? '<button data-a="tplnext" title="Nimma album sheet designs-alli mundina design">Sheet ▶</button>' : ''}
    <input type="color" data-a="accent" value="${sp.accent}" title="Sheet colour (photos-inda auto)">
    <button data-a="minus" title="Last photo next sheet-ge">− photo</button><button data-a="plus" title="Next sheet-inda ondu photo">+ photo</button>
    <button data-a="fit" title="Photo exchange aada mele, ee sheet-na eega iro photos-ge match aago haage layout maadutte">⟳ Fit to photos</button>
    <span class="sp"></span>
    <button data-a="up" title="Move up">↑</button><button data-a="down" title="Move down">↓</button>
    <button data-a="dup">Duplicate</button><button data-a="new">+ New sheet</button><button data-a="del" title="Delete sheet">✕</button>
    <button data-a="grade" class="${Grade.on(sp.grade) ? 'on' : ''}" title="${L('Photoshop tara colour grading', 'Colour grading, like Photoshop')}">🎨 Colour${Grade.on(sp.grade) ? ' ✓' : ''}</button><button data-a="jpg">JPG</button><button data-a="psd">PSD</button></div>
    <div class="paper"></div>`;
  sec.querySelector('.paper').innerHTML = Render.svgSpread(sp, S.size.W, S.size.H);
  return sec;
}
function renderMain() {
  if (!S.spreads.length) {
    main.innerHTML = `<div class="drop"><div class="big">Photos illi drop maadi</div><p>Upload maadida takshana layout mattu photos-ge match aago colour jothe sheets ready aagutte.</p>
      <button class="primary" id="dropPick">Choose photos</button>
      ${livePhotos().length ? '<p><button id="dropMake">Make sheets from library photos</button></p>' : ''}</div>`;
    $('#dropPick').onclick = () => $('#filePhotos').click(); const dm = $('#dropMake'); if (dm) dm.onclick = () => remakeAlbum();
    return;
  }
  const top = main.scrollTop;
  main.replaceChildren(...S.spreads.map(sheetEl));
  main.scrollTop = top;
  drawOverlay();
}
function drawSheet(sp) {
  const sec = main.querySelector(`.sheet[data-sid="${sp.sid}"]`);
  if (!sec) return renderMain();
  sec.querySelector('.paper').innerHTML = Render.svgSpread(sp, S.size.W, S.size.H);
  drawOverlay();
}
function redrawItem(sp, it) {
  const g = main.querySelector(`svg[data-sid="${sp.sid}"] g[data-id="${it.id}"]`);
  if (g) g.outerHTML = Render.svgItem(sp, it, sp.sid + '_'); else drawSheet(sp);
  drawOverlay();
}
function drawOverlay() {
  main.querySelectorAll('.ovl').forEach(g => { g.innerHTML = ''; });
  main.querySelectorAll('.sheet').forEach(s => s.classList.toggle('cur', s.dataset.sid === S.cur));
  const g = main.querySelector(`svg[data-sid="${S.cur}"] .ovl`);
  const ms = multiItems();
  if (ms.length && g) {
    if (S.crop) { g.innerHTML = cropped().map(it => `<g data-mi="${it.id}">${Render.svgOverlay(it, S.size.W, 'many', Part.u())}</g>`).join(''); return; }
    const sw = Part.u() * .8;
    g.innerHTML = ms.map((it, k) => `<g transform="translate(${it.x} ${it.y}) rotate(${it.rot || 0} ${it.w / 2} ${it.h / 2})" pointer-events="none">
      <rect width="${it.w}" height="${it.h}" fill="#e11d2e18" stroke="#e11d2e" stroke-width="${sw * 1.6}" stroke-dasharray="${sw * 6} ${sw * 4}"/>
      <circle cx="${sw * 14}" cy="${sw * 14}" r="${sw * 11}" fill="#e11d2e"/><text x="${sw * 14}" y="${sw * 18.5}" font-size="${sw * 13}" text-anchor="middle" fill="#fff" font-family="sans-serif" font-weight="700">${k + 1}</text></g>`).join('');
    return;
  }
  const it = selItem();
  if (!it) return;
  if (g && it.grp && !S.crop) {   // a layout shows one box around all its parts
    const sw = Part.u(), ms = Frames.of(curSp(), it);
    g.innerHTML = (ms.filter(i => i.kind === 'photo').length > 1 ? `<rect x="${it.x}" y="${it.y}" width="${it.w}" height="${it.h}" fill="none" stroke="#e11d2e" stroke-width="${sw}" stroke-dasharray="${sw * 5}" pointer-events="none"${it.rot ? ` transform="rotate(${it.rot} ${it.x + it.w / 2} ${it.y + it.h / 2})"` : ''}/>` : '') + Render.svgOverlay(Frames.frame(ms), S.size.W, false, sw);
  } else if (g) g.innerHTML = Render.svgOverlay(it, S.size.W, S.crop, Part.u());
}
function status() {
  const n = livePhotos().length, un = n - usedCounts().size;
  $('#status').textContent = `${n} photos · ${S.spreads.length} sheets · ${S.size.H}×${S.size.W} in${un > 0 ? ` · ${un} unused` : ''}`;
}
function renderAll() { renderMain(); renderTab(); renderProps(); status(); }
function select(sid, id) { S.cur = sid; S.sel = id; S.crop = false; S.multi = []; drawOverlay(); renderProps(); }
const multiItems = () => { const sp = curSp(); return sp && S.multi.length > 1 ? S.multi.map(id => sp.items.find(i => i.id === id)).filter(Boolean) : []; };
function toggleMulti(sp, id) {
  if (S.cur !== sp.sid) { S.cur = sp.sid; S.multi = []; S.sel = null; }
  if (!S.multi.length && S.sel) S.multi = [S.sel];
  S.multi = S.multi.includes(id) ? S.multi.filter(x => x !== id) : [...S.multi, id];
  S.sel = S.multi.length === 1 ? S.multi[0] : null; S.crop = false;
  if (S.multi.length < 2) S.multi = [];
  drawOverlay(); renderProps();
}

/* ---------- left panel ---------- */
function renderTab() {
  const left = $('.left'), box = $('#tabbody .shs'), was = renderTab.last === S.tab ? { t: left.scrollTop, b: box ? box.scrollTop : 0, n: renderTab.n } : null;
  renderTabInner(); renderStep();
  left.scrollTop = was ? was.t : 0;
  const b = $('#tabbody .shs'); if (b && was && was.n === S.pick.size) b.scrollTop = was.b;
  renderTab.last = S.tab; renderTab.n = S.pick.size;
}
/* the next step of the work: photos → designs → elements → text → next photos */
const STEPS = { photos: 'designs', designs: 'elements', elements: 'text', text: 'photos' };
function renderStep() {
  const el = $('#step'), nx = STEPS[S.tab], n = S.pick.size;
  el.hidden = !nx || !livePhotos().length; if (el.hidden) return;
  el.innerHTML = `<button class="primary big" id="stepNext">${S.tab === 'photos' ? (n ? `✓ ${n} photos → Designs nodi ▶` : 'Designs nodi ▶') : S.tab === 'designs' ? 'Next: Elements ▶' : S.tab === 'elements' ? 'Next: Text ▶' : 'Mundina sheet: Photos ▶'}</button>`;
  $('#stepNext').onclick = () => { S.tab = nx; renderTab(); };
}
function renderTabInner() {
  document.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === S.tab));
  const body = $('#tabbody'), used = usedCounts();
  if (S.tab === 'photos') {
    if (S.fview && !S.folders.includes(S.fview)) S.fview = '';
    const F = S.fview, live = F ? folderPhotos(F) : albumPhotos(), un = live.filter(p => !used.has(p.id)).length;
    const fbar = `<div class="fbar"><button class="fchip${F ? '' : ' on'}" data-fview="">Album (${albumPhotos().length})</button>${S.folders.map(f => `<button class="fchip${F === f ? ' on' : ''}" data-fview="${f}" data-fdrop="${f}">${f} (${folderPhotos(f).length})</button>`).join('')}<button class="fchip" id="fNew" title="Selected photos-ge hosa folder">+ Folder</button></div>
      ${S.pick.size ? `<div class="btnrow"><b class="pickinfo">✓ ${S.pick.size}</b>${S.folders.filter(f => f !== F).map(f => `<button class="small" data-fmove="${f}">→ ${f}</button>`).join('')}<button class="small" data-fmove="*new">→ New folder</button>${F ? '<button class="small" data-fmove="">→ Album</button>' : ''}</div>` : ''}
      ${F ? `<div class="fhead"><b>${F}</b> <span class="muted">— ee photos bere sheet-alli, album jothe mix aagalla</span>
        <div class="btnrow"><button id="fSheet">Show its sheet</button><button id="fRen">Rename</button><button id="fDel" class="danger">Folder tegi (photos album-ge)</button></div></div>` : ''}`;
    const mode = `<div class="upmode"><span class="muted">Upload aadaga:</span><div class="seg"><button class="small${S.upMode === 'collage' ? ' on' : ''}" data-upmode="collage" title="${L('Modalu collage, aamele sheet-ge apply', 'A collage first, then on a sheet')}">▦ Collage</button><button class="small${S.upMode === 'auto' ? ' on' : ''}" data-upmode="auto" title="Upload aada takshana sheets thanaagi">Auto sheets</button><button class="small${S.upMode === 'manual' ? ' on' : ''}" data-upmode="manual" title="Photos library-ge maatra; neeve select maadi Import">Manual</button></div></div>
      ${Collage.waiting().length ? `<button class="primary big" id="doCollage">▦ ${L("Collage maadi", "Make a collage")} (${S.pick.size ? '✓ ' : ''}${Collage.waiting().length} photos)</button>` : ''}
      ${S.pick.size ? `<button class="primary big" id="doImport">⤓ Import ✓ ${S.pick.size} photos → layout nodi</button>` : S.upMode === 'manual' ? '<p class="hint">Manual: photos-na ✓ (athava Ctrl + click) maadi, aamele <b>⤓ Import</b> button barutte.</p>' : ''}`;
    const nAlb = albumPhotos().length, nN = +S.nSheets || 0;
    const sheetsN = F ? '' : `<div class="nsheets"><div class="btnrow"><label>Ella ${nAlb} photos →</label><input type="number" id="nSheets" min="1" max="${Math.max(1, nAlb)}" value="${nN || ''}" placeholder="eg 15"><label>sheets</label><button class="primary" id="mkN">Design maadi ▶</button></div>
      <label class="usetpl"><input type="checkbox" id="smartOn"${S.smart ? ' checked' : ''}> <b>✨ ${L('Smart design: photo cut aagalla, khaali jaaga illa', 'Smart design: no photo is cut, no empty space')}</b></label>
      <div class="btnrow"><button id="smartAll" title="${L('Eega iro sheets-na kooda smart design maadutte', 'Changes the sheets you have to the smart design')}">✨ ${L('Ee album-na smart maadi', 'Make this album smart')}</button></div>
      <div class="hint" id="nHint">${nN && nAlb ? `≈ ${Math.floor(nAlb / Math.min(nN, nAlb))}${nAlb % Math.min(nN, nAlb) ? '–' + Math.ceil(nAlb / Math.min(nN, nAlb)) : ''} photos prati sheet-alli` : 'Yeshtu sheets beku anta haaki — ella photos aa sheets-alli design aagi baruttave'}</div></div>`;
    body.innerHTML = Fill.bar() + fbar + mode + People.panel() + sheetsN + `<div class="btnrow"><button class="primary" id="up">+ Upload photos${F ? ` to ${F}` : ''}</button><button id="upDir" title="${L('Folder select maadidre adara ella photos (oLagina folders kooda) ondhe sari barutte', 'Adds every photo in a folder, with the folders inside it')}">📁 ${L('Folder upload', 'Upload folder')}</button>
      ${un ? `<button id="mkUnused">Sheets from unused (${un})</button>` : ''}<button id="remake">↻ Re-make album</button></div>
      <div class="btnrow"><button id="delSheets" class="danger">Delete all sheets</button><button id="clearLib" class="danger">Remove all photos</button></div>
      <div class="btnrow"><label>Photos / sheet <select id="per">${['auto', 1, 2, 3, 4, 5, 6, 7, 8, 9].map(v => `<option${String(v) === String(S.per) ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
      <label>Order <select id="sort"><option value="story">${L('Photo tegeda time', 'Time taken')}</option><option value="added">As added</option><option value="name">Name</option><option value="date">Date</option></select></label></div>
      ${S.pick.size ? `<div class="btnrow"><span class="pickinfo">✓ ${S.pick.size} photos select aagive → right panel "Place on…" athava message</span><button id="pickClear" class="small">Clear ✓</button></div>` : ''}
      <p class="hint"><b>✓</b> = page creation-ge photos select maadi. Sheet-alli photo select maadi, illi photo click maadidre <b>replace</b> aagutte. Select illade click maadidre current sheet-ge <b>add</b> aagutte. Drag maadi sheet mele haakabahudu. Yellow = innu use aagilla.</p>
      <div class="thumbs">${live.map(p => `<div class="thumb${used.has(p.id) ? '' : ' unused'}" draggable="true" data-photo="${p.id}" title="${p.name} (${p.w}×${p.h})" style="background-image:url(${p.thumb})">${used.has(p.id) ? `<span class="n">${used.get(p.id)}</span>` : ''}<button class="x" data-delphoto="${p.id}" title="Remove this photo">×</button><button class="st${p.star ? ' on' : ''}" data-star="${p.id}" title="${L('Star = ella sheets-alli dodda jaaga', 'Star = big place on its sheet')}">★</button><span class="no">${Act.numOf(p.id)}</span><button class="pk${S.pick.has(p.id) ? ' on' : ''}" data-pick="${p.id}" title="Select for page creation">✓</button></div>`).join('')}</div>`;
    $('#sort').value = S.sort; People.bind(body); if ($('#fillUp')) $('#fillUp').onclick = () => Fill.ask();
    $('#up').onclick = () => $('#filePhotos').click(); $('#upDir').onclick = () => $('#dirPhotos').click();
    body.querySelectorAll('[data-upmode]').forEach(b => b.onclick = () => { S.upMode = b.dataset.upmode; localStorage.setItem('lokk-upflow', S.upMode); renderTab(); toast(S.upMode === 'collage' ? L('Upload aadmele modalu collage, aamele sheet', 'After an upload: first the collage, then the sheet') : S.upMode === 'manual' ? 'Manual: upload aada photos sheets-ge thanaagi hogalla' : 'Auto: upload aada takshana sheets ready aagutte'); });
    if ($('#doCollage')) $('#doCollage').onclick = () => Collage.open(Collage.waiting());
    if ($('#doImport')) $('#doImport').onclick = () => openImport([...S.pick]);
    if ($('#smartOn')) { $('#smartOn').onchange = e => { Smart.setOn(e.target.checked); renderTab(); }; $('#smartAll').onclick = () => Smart.all(); }
    if ($('#mkN')) {
      $('#nSheets').oninput = e => { S.nSheets = e.target.value; const n = +e.target.value, a = albumPhotos().length; $('#nHint').textContent = n > 0 && a ? `≈ ${Math.floor(a / Math.min(n, a))}${a % Math.min(n, a) ? '–' + Math.ceil(a / Math.min(n, a)) : ''} photos prati sheet-alli` : ''; };
      $('#nSheets').onkeydown = e => { if (e.key === 'Enter') $('#mkN').click(); };
      $('#mkN').onclick = () => { const n = +$('#nSheets').value; if (!(n > 0)) { $('#nSheets').focus(); return toast('Sheets sankhye haaki (udaharane 15)'); } S.nSheets = n; localStorage.setItem('lokk-nsheets', n); const b = $('#mkN'); b.disabled = true; (S.smart ? People.look(albumPhotos().map(p => p.id)) : Promise.resolve()).catch(e => console.error(e)).then(() => makeAlbumN(n)).finally(() => { b.disabled = false; }); };
    }
    $('#fNew').onclick = () => { const f = newFolder(); if (S.pick.size) moveToFolder([...S.pick], f); else { renderTab(); toast(`${f} maadide — photos ✓ maadi "→ ${f}" ottiri, athava illi upload maadi`, 5000); } };
    body.querySelectorAll('[data-fview]').forEach(b => b.onclick = () => { S.fview = b.dataset.fview; renderTab(); });
    body.querySelectorAll('[data-fmove]').forEach(b => b.onclick = () => { const f = b.dataset.fmove === '*new' ? newFolder() : b.dataset.fmove; moveToFolder([...S.pick], f); });
    body.querySelectorAll('[data-fdrop]').forEach(b => {
      b.ondragover = e => { e.preventDefault(); b.classList.add('over'); }; b.ondragleave = () => b.classList.remove('over');
      b.ondrop = e => { e.preventDefault(); e.stopPropagation(); b.classList.remove('over'); const d = e.dataTransfer.getData('text/plain'); if (d.startsWith('photo:')) { const id = +d.slice(6); moveToFolder(S.pick.has(id) ? [...S.pick] : [id], b.dataset.fdrop); } };
    });
    if (F) {
      $('#fSheet').onclick = () => { const sp = syncFolderSheet(F); if (sp) { S.cur = sp.sid; renderAll(); main.querySelector(`.sheet[data-sid="${sp.sid}"]`).scrollIntoView({ block: 'start' }); } else toast('Folder-alli photos illa'); };
      $('#fRen').onclick = () => {
        const b = $('#fRen'); if (b.querySelector('input')) return;
        b.innerHTML = `<input value="${F}" style="width:110px">`; const inp = b.querySelector('input'); inp.focus(); inp.select();
        const done = () => { const n = inp.value.trim(); if (n && n !== F && !S.folders.includes(n)) { S.folders = S.folders.map(x => x === F ? n : x); livePhotos().forEach(p => { if (p.folder === F) p.folder = n; }); S.spreads.forEach(sp => { if (sp.folder === F) sp.folder = n; }); S.fview = n; Project.dirty(); renderAll(); } else renderTab(); };
        inp.onkeydown = e => { if (e.key === 'Enter') done(); if (e.key === 'Escape') renderTab(); }; inp.onblur = done;
      };
      $('#fDel').onclick = () => { const ids = folderPhotos(F).map(p => p.id); S.fview = ''; if (ids.length) moveToFolder(ids, ''); S.folders = S.folders.filter(x => x !== F); S.spreads.forEach(sp => { if (sp.folder === F) delete sp.folder; }); Project.dirty(); renderAll(); };
    }
    if ($('#mkUnused')) $('#mkUnused').onclick = () => { snap(true); if (F) syncFolderSheet(F); else makeSheets(live.filter(p => !used.has(p.id)).map(p => p.id)); renderAll(); };
    $('#delSheets').onclick = () => {
      if (!S.spreads.length) return;
      snap(true); S.spreads = []; S.cur = null; S.sel = null; renderAll(); toast('Ella sheets delete aaythu', 6000, true);
    };
    $('#clearLib').onclick = () => {
      if (!live.length) return;
      snap(true); live.forEach(p => removePhoto(p.id, true)); S.spreads = []; S.cur = null; S.sel = null; renderAll();
      toast(`${live.length} photos mattu sheets remove aaythu`, 6000, true);
    };
    $('#remake').onclick = remakeAlbum;
    if ($('#pickClear')) $('#pickClear').onclick = () => { S.pick.clear(); renderTab(); renderProps(); };
    $('#per').onchange = e => { S.per = e.target.value; };
    $('#sort').onchange = e => { S.sort = e.target.value; };
  } else if (S.tab === 'designs') {
    const sp = curSp();
    const sws = sp ? Color.swatches(sp.ids.map(id => S.photos[id].hist), 6) : [];
    body.innerHTML = Sheets.panel() + `
      <div class="btnrow"><button id="mixAll">Mix designs on all sheets</button><button id="allSame">This design on all sheets</button></div>
      <h3>Colour</h3>
      <label><input type="radio" name="cm" value="auto"${S.colorMode === 'auto' ? ' checked' : ''}> Auto — prati sheet-ge adara photos-inda colour</label><br>
      <label><input type="radio" name="cm" value="fixed"${S.colorMode === 'fixed' ? ' checked' : ''}> One colour for whole album</label>
      <div class="btnrow"><input type="color" id="theme" value="${S.theme}"><button id="applyCol">Apply colour to all sheets</button></div>
      <div class="swatches">${['#9b7bd1', '#7d8f69', '#5f8a83', '#8a8d93', '#b08a96', '#c8a46b', '#7b2d3b', '#2f3e46', '#d98e6b', '#4a6fa5'].map(c => `<span class="sw" data-theme="${c}" style="background:${c}"></span>`).join('')}</div>
      ${sws.length ? `<h3>This sheet's photo colours</h3><div class="swatches">${sws.map(c => `<span class="sw" data-sheetcol="${c}" style="background:${c}" title="${c}"></span>`).join('')}</div>` : ''}`;
    Sheets.bind(body);
    $('#mixAll').onclick = () => { snap(true); S.spreads.forEach(sp => { sp.design = 'blank'; }); S.spreads.forEach((sp, i) => Sheets.auto(sp, freeIds(sp), i, true)); rebuildAll(); renderAll(); };
    $('#allSame').onclick = () => { const sp = curSp(); if (!sp) return; snap(true); S.spreads.forEach(s => { s.design = sp.design; s.v = 0; s.fix = { id: sp.design, adapt: true }; }); rebuildAll(); renderAll(); };
    body.querySelectorAll('[name=cm]').forEach(r => r.onchange = () => { S.colorMode = r.value; });
    $('#theme').oninput = e => { S.theme = e.target.value; };
    $('#applyCol').onclick = () => { snap(true); S.spreads.forEach(sp => { sp.accent = S.colorMode === 'fixed' ? S.theme : autoAccent(sp.ids); }); renderAll(); };
    body.querySelectorAll('[data-theme]').forEach(s => s.onclick = () => { S.theme = s.dataset.theme; S.colorMode = 'fixed'; renderTab(); });
    body.querySelectorAll('[data-sheetcol]').forEach(s => s.onclick = () => { const sp = curSp(); snap(true); sp.accent = s.dataset.sheetcol; renderAll(); });
  } else if (S.tab === 'elements') {
    const et = S.elTab === 'bd' ? 'bd' : 'el', seg = `<div class="seg etabs">${[['el', 'Elements'], ['bd', 'Background']].map(([k, l]) => `<button class="${et === k ? 'on' : ''}" data-etab="${k}">${l}</button>`).join('')}</div>`;
    if (et === 'bd') { body.innerHTML = seg + Backdrop.panel(); Backdrop.bind(body); }
    else {
      const all = [...S.assets.values()].filter(a => a.builtin || a.group === 'element' || a.group === 'own' || a.group === 'pack'), ek = S.elKind || '';
      const kinds = [['', L('Ella', 'All')], ['leaf', L('Ele / hoovu', 'Leaves / flowers')], ['line', L('Line / divider', 'Lines / dividers')], ['icon', 'Icons'], ['sheet', L('✨ New sheets-alli iro elements', '✨ On the new sheets')], ['panel', L('Colour panels', 'Colour panels')], ['mine', L('Nanna uploads', 'My uploads')]];
      const kindOf = a => a.builtin ? 'icon' : a.group === 'element' ? 'mine' : a.kind || 'leaf', inKind = (a, k) => !k || (k === 'sheet' ? NewSheets.isUsed(a) : kindOf(a) === k), list = all.filter(a => inKind(a, ek));
      body.innerHTML = `${seg}<div class="btnrow"><button class="primary" id="upEl">+ Add PNG / SVG / PSD</button><button id="upElDir">📁 ${L('Folder add maadi', 'Add a folder')}</button><button id="psdSheet">+ PSD on this sheet</button></div>
      <p class="hint">${L('Click = current sheet-ge add. Aamele corner eLedu yaava size beku adakke maadi. PSD haakidre adara prati layer ondu element aagutte.', 'Click to add to the sheet, then drag a corner to any size. A PSD adds each layer as an element.')}</p>
      <div class="chips echips">${kinds.map(([k, l]) => { const n = all.filter(a => inKind(a, k)).length; return n ? `<button class="fchip${ek === k ? ' on' : ''}" data-ek="${k}">${l} (${n})</button>` : ''; }).join('')}</div>
      <div class="assets">${list.map(a => `<div class="asset${a.builtin ? '' : ' big'}" draggable="true" data-asset="${a.id}" title="${a.name}" ${a.builtin ? `><img src="${a.url}" alt="">` : `style="background-image:url(&quot;${a.tu || a.url}&quot;)">`}${a.group === 'element' ? `<button class="x" data-delasset="${a.id}">×</button>` : ''}</div>`).join('')}</div>`;
      $('#upEl').onclick = () => $('#fileElem').click();
      $('#upElDir').onclick = () => $('#dirElem').click();
      $('#psdSheet').onclick = () => $('#filePsdSheet').click();
      body.querySelectorAll('[data-ek]').forEach(b => b.onclick = () => { S.elKind = b.dataset.ek; renderTab(); });
      body.querySelectorAll('[data-asset]').forEach(el => el.onclick = e => { if (e.target.dataset.delasset) return; addArt(el.dataset.asset); });
      body.querySelectorAll('[data-delasset]').forEach(b => b.onclick = async () => { await DB.del('assets', b.dataset.delasset); S.assets.delete(b.dataset.delasset); renderTab(); });
    }
    body.querySelectorAll('[data-etab]').forEach(b => b.onclick = () => { S.elTab = b.dataset.etab; renderTab(); });
  } else if (S.tab === 'text') {
    Texts.panel(body);   // styles + trending texts (js/texts.js)
  } else if (S.tab === 'templates') {
    body.innerHTML = `<label class="usetpl"><input type="checkbox" id="useTpl"${S.useTpl && !S.smart ? ' checked' : ''}> <b>Auto sheets-alli nanna album sheets / PSD designs use maadu</b><br><span class="muted">Photos sankhye-ge sari aago PSD idre (udaharane 3 photo → 3 jaaga iro PSD), adu modalu barutte. Sheet mele "PSD ▶" = mundina PSD.</span></label>
      <h3>My PSD files</h3><div class="btnrow"><button class="primary" id="upTpl">+ Add PSD files</button><button id="psdSheet2">+ PSD on this sheet</button></div>
      <p class="hint"><b>Use as design</b> = sheet design aagi, sheet photos thanaagi jaaga-ge hoguttave. <b>Add on sheet</b> = eega iro sheet mele PSD layers add aagutte. Nimma PSD album templates haaki. "photo" anno hesarina layer, smart object, athava clipping mask base = photo jaaga. Ulidaddu design aagi ulyutte. Click = current sheet-ge apply. Templates ee computer-alle save aagutte.</p>
      <div class="tpls">${S.templates.filter(t => !t.pack).map(t => `<div class="tpl" data-tpl="${t.id}"><img src="${t.preview}"><div><span>${t.name} · ${tplSlots(t)} photo jaaga</span></div>
        <div class="btnrow"><button class="small" data-usetpl="${t.id}">Use as design</button><button class="small" data-addtpl="${t.id}">Add on sheet</button><button class="small" data-deltpl="${t.id}">Delete</button></div></div>`).join('') || '<p class="hint">Innu PSD files illa.</p>'}</div>`;
    $('#upTpl').onclick = () => $('#fileTpl').click();
    $('#useTpl').onchange = e => Sheets.setAuto(e.target.checked);
    $('#psdSheet2').onclick = () => $('#filePsdSheet').click();
    body.querySelectorAll('[data-addtpl]').forEach(b => b.onclick = () => placeTemplate(S.templates.find(t => t.id === b.dataset.addtpl)));
    body.querySelectorAll('[data-tpl]').forEach(el => el.onclick = e => {
      if (e.target.dataset.deltpl || e.target.dataset.addtpl) return;
      const sp = curSp(); if (!sp) return toast('Modalu photos upload maadi');
      snap(true); Sheets.set(sp, S.templates.find(t => t.id === el.dataset.tpl)); build(sp); S.sel = null; renderAll();
    });
    body.querySelectorAll('[data-deltpl]').forEach(b => b.onclick = async () => {
      const t = S.templates.find(t => t.id === b.dataset.deltpl);
      await DB.del('templates', t.id);
      for (const ti of t.items) { const a = ti.asset || ti.mask; if (a) { await DB.del('assets', a); } }
      S.templates = S.templates.filter(x => x !== t); renderAll();
    });
  }
}

/* ---------- adding things ---------- */
function addToSheet(it) {
  const sp = curSp(); if (!sp) { toast('Modalu photos upload maadi athava + New sheet'); return; }
  snap(true); if (it.kind !== 'photo') it.user = true; sp.items.push(it); S.cur = sp.sid; S.sel = it.id; S.crop = false;
  if (it.kind === 'photo') syncIds(sp);
  if (it.kind === 'text') document.fonts.load(`${it.italic ? 'italic ' : ''}${it.weight} 40px "${it.font}"`, it.text).then(() => {
    const cx = it.x + it.w / 2; fitText(it); it.x = cx - it.w / 2; redrawItem(sp, it);
  });
  drawSheet(sp); renderProps(); status();
}
function addText(key) { const { W, H } = S.size; addToSheet(makeText(key, W * .75, H * .4, H)); }
function addArt(assetId, at) {
  const a = S.assets.get(assetId), { W, H } = S.size, w = a.builtin ? W * .12 : W * .2, h = w * a.h / a.w;
  const c = at || { x: W * .75, y: H / 2 };
  addToSheet({ id: uid(), kind: 'art', asset: assetId, x: c.x - w / 2, y: c.y - h / 2, w, h, rot: 0, opacity: 1, tint: a.builtin ? a.tint : null, flip: false });
}
function addPhotoFree(pid, at) {
  const p = S.photos[pid], { W, H } = S.size; let w = W * .16, h = w / p.ar;
  if (h > H * .5) { h = H * .5; w = h * p.ar; }
  addToSheet(photoItem({ x: at.x - w / 2, y: at.y - h / 2, w, h }, pid));
}
const emptyPlaces = sp => sp.items.filter(i => i.kind === 'photo' && i.photo == null).length;
function replacePhoto(sp, it, pid) {
  snap(true);
  const old = it.photo; it.photo = pid; it.px = .5; it.py = .4; it.zoom = 1; if (it.cell && sp.design !== 'pro') Smart.refit(it); else People.crop(it);
  const k = sp.ids.indexOf(old);
  if (k >= 0 && !sp.items.some(i => i !== it && i.photo === old)) sp.ids[k] = pid;
  syncIds(sp); if (Pro.refit(sp)) { S.sel = null; drawSheet(sp); } else if (Fill.fit(sp, it)) { drawSheet(sp); drawOverlay(); } else redrawItem(sp, it); renderTab(); renderProps(); status();
}
/* after filling an empty place: go on to the next empty one, so photos can be clicked one after another */
function nextEmpty(sp, it) {
  const e = sp.items.filter(i => i.kind === 'photo' && i.photo == null), to = e.find(i => it.grp && i.grp === it.grp) || e[0];
  select(sp.sid, to ? to.id : null); if (S.tab === 'photos') renderTab();
  toast(to ? `Photo bantu · innu ${e.length} jaaga khaali, mundina photo click maadi` : 'Photo bantu', 3500);
}
function addPhotoToSheet(pid) {
  const sp = curSp();
  if (!sp) { snap(true); S.spreads.push(newSheet([pid], 0)); S.cur = S.spreads[0].sid; return renderAll(); }
  const empty = sp.items.find(i => i.kind === 'photo' && i.photo == null);
  if (empty) { S.cur = sp.sid; replacePhoto(sp, empty, pid); return nextEmpty(sp, empty); }
  snap(true); sp.ids.push(pid); if (sp.design === 'blank') sp.design = pickDesign(sp.ids.length, S.spreads.indexOf(sp));
  refit(sp); build(sp); S.sel = null; drawSheet(sp); renderAll();
}

function removePhoto(pid, bulk) {
  const p = S.photos[pid]; if (!p || p.removed) return;
  if (!bulk) snap(true);
  p.removed = true; S.pick.delete(pid);   // kept in memory so Undo can bring it back
  S.spreads.forEach(sp => { sp.items.forEach(i => { if (i.photo === pid) i.photo = null; }); sp.ids = sp.ids.filter(x => x !== pid); });
  if (!bulk) { renderAll(); toast('Photo remove aaythu', 6000, true); }
}
function doPlace(sp, side, n, style) {
  if (!sp) return 'Modalu photos upload maadi';
  const ids = photosFor(sp, side, n ?? PSTYLES[style]?.four);
  if (!ids.length) { toast('Photos illa: library-alli photos ✓ maadi athava upload maadi'); return 'Photos sikkilla'; }
  snap(true); placePage(sp, side, ids, style);
  S.pick.clear(); S.pside = side; S.pstyle = style; S.sel = null; S.cur = sp.sid;
  renderAll();
  const msg = `${ids.length} photos → ${SIDE_NAME[side]} (${PSTYLES[style].name.replace(/^\S+ /, '')})`;
  toast(msg);
  return msg;
}
function swapSides(sp) {
  if (sp.design !== 'pages') return;
  const P = sp.pages; [P.L, P.R] = [P.R, P.L];
  for (const k of ['L', 'R']) if (!P[k]) delete P[k];
  buildPages(sp);
}
/* swap the photos of two frames (any sheets); frames keep their place and size */
function swapPhotos(a, b) {
  snap(true);
  const pa = a.it.photo, pb = b.it.photo;
  a.it.photo = pb; b.it.photo = pa;
  for (const { it, sp } of [a, b]) { it.px = .5; it.py = .4; it.zoom = 1; if (it.cell && sp.design !== 'pro') Smart.refit(it); else if (it.photo != null) People.crop(it); }
  if (a.sp === b.sp) {
    const i = a.sp.ids.indexOf(pa), j = a.sp.ids.indexOf(pb);
    if (i >= 0 && j >= 0) { a.sp.ids[i] = pb; a.sp.ids[j] = pa; }
  } else {
    a.sp.ids = a.sp.ids.map(x => x === pa ? pb : x); b.sp.ids = b.sp.ids.map(x => x === pb ? pa : x);
  }
  syncIds(a.sp); syncIds(b.sp); Pro.refit(a.sp); if (a.sp !== b.sp) Pro.refit(b.sp);
  S.swap = null; S.cur = b.sp.sid; S.sel = b.it.id;
  renderAll();
  toast('Swap aaythu. Size match aagbeku andre "Frame = photo shape" athava sheet mele "⟳ Fit to photos"', 5000);
}
/* put a PSD (saved in My PSD files) on the current sheet as editable layers */
function placeTemplate(t) {
  const sp = curSp(); if (!sp) return toast('Modalu photos upload maadi athava + New sheet');
  const { W, H } = S.size;
  let box = { x: 0, y: 0, w: W, h: H };
  if (Math.abs(Math.log(t.aspect / (W / H))) > .06) { const w = Math.min(W * .45, H * .8 * t.aspect), h = w / t.aspect; box = { x: W * .75 - w / 2, y: (H - h) / 2, w, h }; }
  snap(true);
  const add = t.items.map(ti => {
    const r = { x: box.x + ti.nx * box.w, y: box.y + ti.ny * box.h, w: ti.nw * box.w, h: ti.nh * box.h };
    return ti.kind === 'art' ? { id: uid(), kind: 'art', asset: ti.asset, ...r, rot: 0, opacity: 1, tint: null, flip: false, user: true }
      : photoItem(r, null, { mask: ti.mask });
  });
  sp.items.push(...add);
  S.cur = sp.sid; S.sel = null; drawSheet(sp); renderProps();
  toast(`PSD "${t.name}" sheet mele bantu. Photo jaaga select maadi, left side photo click maadi.`, 5000);
}

/* ---------- right panel ---------- */
const row = (label, html) => `<label class="row"><span>${label}</span>${html}</label>`;
const DEF = { zoom: 1, border: 0, shadow: 0, fade: 0, blur: 0, rot: 0, opacity: 1, spacing: 0, lh: 1.15, stroke: 0, fillOpacity: 1 };
const r3 = v => Math.round(v * 1000) / 1000;
/* slider + exact number + reset */
const num = (k, v, min, max, step) => `<span class="rng"><input type="range" data-k="${k}" min="${min}" max="${max}" step="${step}" value="${v}" style="--p:${Math.max(0, Math.min(100, ((v ?? min) - min) / (max - min) * 100))}%">` +
  `<input type="number" class="val" data-k="${k}" data-t="num" step="${step}" value="${r3(v)}"><button class="rs" data-reset="${k}" title="Reset">↺</button></span>`;
/* the red fill of a slider follows the knob */
const fillRange = r => r.style.setProperty('--p', ((r.value - r.min) / ((r.max - r.min) || 1) * 100) + '%');
document.addEventListener('input', e => { if (e.target.type === 'range') fillRange(e.target); }, true);
new MutationObserver(() => document.querySelectorAll('input[type=range]').forEach(fillRange)).observe(document.body, { childList: true, subtree: true });
const posRows = it => row('X · Y (in)', `<span class="pair"><input type="number" data-k="x" data-t="num" step="0.05" value="${r3(it.x)}"><input type="number" data-k="y" data-t="num" step="0.05" value="${r3(it.y)}"></span>`) +
  (it.kind === 'text' ? '' : row('W · H (in)', `<span class="pair"><input type="number" data-k="w" data-t="num" step="0.05" min="0.1" value="${r3(it.w)}"><input type="number" data-k="h" data-t="num" step="0.05" min="0.1" value="${r3(it.h)}"></span>`)) +
  row('Size', `<div class="seg"><button class="small" data-do="smaller">− Smaller</button><button class="small" data-do="bigger">+ Bigger</button></div>`);
const colorIn = (k, v, sp) => `<input type="color" data-k="${k}" data-t="color" value="${Render.col(v, sp)}">`;
const tokenBtns = k => `<div class="seg"><button class="small" data-tok="${k}" data-v="@accent">Sheet colour</button><button class="small" data-tok="${k}" data-v="@light">Light</button><button class="small" data-tok="${k}" data-v="@dark">Dark</button></div>`;
const arrange = `<h3>Arrange</h3><div class="btnrow"><button data-do="front">Front</button><button data-do="fwd">Forward</button><button data-do="back2">Backward</button><button data-do="back">Back</button></div>
  <div class="btnrow"><button data-do="dup">Duplicate</button><button data-do="del" class="danger">✕ Remove from sheet</button></div>`;
const common = it => posRows(it) + row('Rotate°', num('rot', it.rot || 0, -180, 180, 1)) + row('Opacity', num('opacity', it.opacity ?? 1, .05, 1, .05));
function pagePanel(sp) {
  const P = sp.design === 'pages' ? sp.pages : {}, cur = P[S.pside];
  const n = S.pick.size ? S.pick.size : photosFor(sp, S.pside).length;
  return `<details class="card" id="pageBox"${S.pageOpen ? ' open' : ''}><summary><b>Page creation (left / right bere bere)</b></summary>
    <div class="seg">${['L', 'R', 'F'].map(k => `<button class="small${S.pside === k ? ' on' : ''}" data-pside="${k}">${SIDE_NAME[k]}${P[k] && P[k].ids.length ? ` (${P[k].ids.length})` : ''}</button>`).join('')}</div>
    <div class="pstyles">${Object.entries(PSTYLES).map(([k, st]) => `<button class="small${(cur ? cur.style : S.pstyle) === k ? ' on' : ''}" data-pstyle="${k}">${st.name}</button>`).join('')}</div>
    <p class="hint">${S.pick.size ? `Library-alli ✓ maadida <b>${S.pick.size} photos</b>` : `Ee sheet-na <b>${n} photos</b> (bere photos beku andre library-alli ✓ maadi)`} → <b>${SIDE_NAME[S.pside]}</b></p>
    <div class="btnrow"><button class="primary" data-do="pageplace">Place on ${SIDE_NAME[S.pside]}</button>${cur ? '<button data-do="pagenext">Layout ▶</button><button data-do="pageclear">Empty this page</button>' : ''}</div>
    ${sp.design === 'pages' ? '<div class="btnrow"><button data-do="pageswap">⇄ Swap left / right</button><button data-do="pageauto">Back to auto design</button></div>' : ''}</details>`;
}
function photoInfo(it) {
  if (it.photo == null) return '<p class="hint">Khaali frame: left side photo click maadi.</p>';
  const p = S.photos[it.photo], b = Render.inset(it), r = Render.cover(p.ar, it.w - 2 * b, it.h - 2 * b, 0, 0, it.zoom);
  const dpi = Math.round(p.w / r.w);
  return `<p class="hint">${p.name} · ${p.w}×${p.h} px · ee frame-alli <b style="color:${dpi < 200 ? '#f5b400' : '#6ee7a0'}">${dpi} DPI</b>${dpi < 200 ? ' (frame dodda, print swalpa soft aagbahudu)' : ''}</p>`;
}

function renderProps() {
  const el = $('#props'), sp = curSp(), it = selItem(), { W, H } = S.size;
  if (!sp) { el.innerHTML = '<h3>Start</h3><p class="hint">Left side "Upload photos" click maadi, athava Projects-inda hale album open maadi.</p>'; return; }
  const idx = S.spreads.indexOf(sp);
  renderPropsInner(el, sp, it, idx, W, H);
  /* box sets / layouts live here on the right: under the sheet's options, or under a chosen set's options */
  const dock = `<details class="boxdock" id="boxDock"${S.boxOpen === false ? '' : ' open'}><summary>▦ ${L('Box sets / Layouts', 'Box sets / Layouts')}</summary>${Frames.panel()}</details>`;
  if (it && it.grp && !multiItems().length) el.insertAdjacentHTML('afterbegin', Frames.props(sp, it) + dock);
  else if (!it && !multiItems().length) { const k = el.querySelector('.kbd'); k ? k.insertAdjacentHTML('beforebegin', dock) : el.insertAdjacentHTML('beforeend', dock); }
  /* a photo in its box: move it inside, zoom, crop - first thing on the right */
  if (it && it.kind === 'photo' && it.photo != null && !multiItems().length) { el.insertAdjacentHTML('afterbegin', inBox([it])); bindBox(el); }
  { const at = el.querySelector('#boxDock'), cv = Cover.panel(sp); if (cv) el.querySelector('.pnav') ? el.querySelector('.pnav').insertAdjacentHTML('afterend', cv) : at ? at.insertAdjacentHTML('beforebegin', cv) : el.insertAdjacentHTML('beforeend', cv); }
  const bdk = el.querySelector('#boxDock'); if (bdk) bdk.ontoggle = () => { S.boxOpen = bdk.open; };
  if (multiItems().length) { const p = multiItems().filter(i => i.kind === 'photo'); el.insertAdjacentHTML('afterbegin', (S.crop ? inBox(p) : '') + Part.panel() + (p.length && !S.crop ? inBox(p) : '')); Part.bind(el); bindBox(el); }
  Frames.bind(el); const pb = el.querySelector('#pageBox'); if (pb) pb.ontoggle = () => { S.pageOpen = pb.open; };
}
/* the photos that are cropped now: the chosen one, or all chosen ones */
const cropped = () => (multiItems().length ? multiItems() : [selItem()]).filter(i => i && i.kind === 'photo' && i.photo != null);
/* move, zoom, crop and opacity of the photo inside its box */
function inBox(l) {
  const n = cropped().length, many = multiItems().length > 0, one = S.cropOne;
  return `<div class="pnav"><h3>${many ? L(`Ee ${n} photos crop / zoom`, `Crop / zoom these ${n} photos`) : L('Box-olage photo', 'Photo in its box')}</h3>${n ? `
      <div class="pad"><span></span><button data-pp="up" title="Mele">↑</button><span></span><button data-pp="left" title="Edakke">←</button><button data-pp="reset" title="${L('Madhya', 'Centre')}">⊙</button><button data-pp="right" title="Balakke">→</button><span></span><button data-pp="down" title="Kelage">↓</button><span></span></div>
      <div class="btnrow"><button data-pp="zout">− Zoom</button><button data-pp="zin">+ Zoom</button><button data-pp="z1">${L('Full photo', 'Whole photo')}</button><button data-do="crop" class="${S.crop ? 'on' : ''}">${S.crop ? '✓ Crop' : 'Crop'}</button></div>` : ''}
      ${many && S.crop && n > 1 ? `<div class="seg"><button class="small${one ? '' : ' on'}" data-c1="0">${L('Ella jothe crop', 'Crop all together')}</button><button class="small${one ? ' on' : ''}" data-c1="1">${L('Ondondu bere bere', 'One by one')}</button></div><p class="hint">${L('Green side / corner eLedre cut aagutte, photo drag = move, wheel = zoom. Enter = done', 'Pull a green side or corner to cut, drag the photo to move it, wheel to zoom. Enter when done')}</p>` : ''}${see(l)}</div>`;
}
function bindBox(el) {
  el.querySelectorAll('[data-c1]').forEach(b => b.onclick = () => { S.cropOne = b.dataset.c1 === '1'; renderProps(); });
  el.querySelectorAll('[data-pp]').forEach(b => b.onclick = () => {
    const l = cropped(), sp = curSp(), d = b.dataset.pp; if (!l.length || !sp) return; snap(true);
    for (const p of l) {
      const st = .06 / Math.max(1, p.zoom);
      if (d === 'left') p.px = Math.min(1, p.px + st); if (d === 'right') p.px = Math.max(0, p.px - st);
      if (d === 'up') p.py = Math.min(1, p.py + st); if (d === 'down') p.py = Math.max(0, p.py - st);
      if (d === 'reset') { p.px = .5; p.py = .5; } if (d === 'zin') p.zoom = Math.min(6, p.zoom * 1.12); if (d === 'zout') p.zoom = Math.max(1, p.zoom / 1.12); if (d === 'z1') { p.zoom = 1; p.px = .5; p.py = .5; }
    }
    drawSheet(sp); drawOverlay();
  });
}
/* Opacity as in Photoshop, in percent; for one photo or all chosen ones */
const see = l => { const v = Math.round((l[0].opacity ?? 1) * 100); return row('Opacity %', `<span class="rng"><input type="range" data-see min="0" max="100" step="1" value="${v}" style="--p:${v}%"><input type="number" class="val" data-see min="0" max="100" value="${v}"><button class="rs" data-see100 title="Reset">↺</button></span>`); };
function setSee(v) {
  const sp = curSp(), l = (multiItems().length ? multiItems() : [selItem()]).filter(i => i && i.kind === 'photo'); if (!l.length || !Number.isFinite(v)) return;
  snap(); l.forEach(i => { i.opacity = clamp(v, 0, 100) / 100; }); l.length === 1 ? redrawItem(sp, l[0]) : drawSheet(sp);
}
function multiAction(d) {
  const sp = curSp(), ms = multiItems(); if (!ms.length) return;
  const photos = ms.filter(i => i.kind === 'photo' && i.photo != null).map(i => i.photo);
  if (d === 'L' || d === 'R' || d === 'F') { S.pick = new Set(photos); S.multi = []; return doPlace(sp, d, null, S.pstyle); }
  snap(true);
  const { W } = S.size, x0 = Math.min(...ms.map(i => i.x)), x1 = Math.max(...ms.map(i => i.x + i.w)), y0 = Math.min(...ms.map(i => i.y)), y1 = Math.max(...ms.map(i => i.y + i.h));
  if (d === 'del') { sp.items = sp.items.filter(i => !ms.includes(i)); syncIds(sp); S.multi = []; S.sel = null; drawSheet(sp); renderAll(); return toast(`${ms.length} items remove aaythu`, 6000, true); }
  if (d === 'dup') { const cp = ms.map(i => ({ ...JSON.parse(JSON.stringify(i)), id: uid(), x: i.x + S.size.H * .03, y: i.y + S.size.H * .03 })); sp.items.push(...cp); S.multi = cp.map(i => i.id); }
  if (d === 'swap' && ms.length === 2 && ms.every(i => i.kind === 'photo')) { S.multi = []; return swapPhotos({ sp, it: ms[0] }, { sp, it: ms[1] }); }
  if (d === 'aL') ms.forEach(i => i.x = x0); if (d === 'aR') ms.forEach(i => i.x = x1 - i.w); if (d === 'aC') ms.forEach(i => i.x = (x0 + x1) / 2 - i.w / 2);
  if (d === 'aT') ms.forEach(i => i.y = y0); if (d === 'aB') ms.forEach(i => i.y = y1 - i.h); if (d === 'aM') ms.forEach(i => i.y = (y0 + y1) / 2 - i.h / 2);
  if (d === 'sameH') ms.forEach(i => { const k = ms[0].h / i.h; i.w *= k; i.h = ms[0].h; });
  if (d === 'sameS') ms.forEach(i => { i.w = ms[0].w; i.h = ms[0].h; });
  if (d === 'row' || d === 'col') {   // line them up evenly, each keeps its shape
    const o = [...ms].sort((a, b) => d === 'row' ? a.x - b.x : a.y - b.y), g = S.size.H * .02;
    if (d === 'row') { const h = Math.min(...o.map(i => i.h)); o.forEach(i => { i.w *= h / i.h; i.h = h; }); let x = o[0].x; o.forEach(i => { i.x = x; i.y = y0; x += i.w + g; }); }
    else { const w = Math.min(...o.map(i => i.w)); o.forEach(i => { i.h *= w / i.w; i.w = w; }); let y = o[0].y; o.forEach(i => { i.y = y; i.x = x0; y += i.h + g; }); }
  }
  if (d === 'front' || d === 'back') { const rest = sp.items.filter(i => !ms.includes(i)); sp.items = d === 'front' ? [...rest, ...ms] : [...ms, ...rest]; }
  drawSheet(sp); renderProps();
}
function renderPropsInner(el, sp, it, idx, W, H) {
  const ms = multiItems();
  if (ms.length) {
    const np = ms.filter(i => i.kind === 'photo').length;
    el.innerHTML = `<h3>${ms.length} items select aagive</h3>
      <p class="hint">Ctrl + click = innondu add / tegi. Group drag maadi move maadi. Esc = clear.</p>
      <div class="btnrow"><button data-m="del" class="danger">✕ Remove all ${ms.length}</button><button data-m="dup">Duplicate</button>${ms.length === 2 && np === 2 ? '<button data-m="swap">⇄ Swap photos</button>' : ''}</div>
      <h3>Line up</h3>
      <div class="btnrow"><button data-m="row">▭▭▭ Ondu line (row)</button><button data-m="col">Column</button></div>
      <div class="btnrow"><button data-m="sameH">Same height</button><button data-m="sameS">Same size</button></div>
      <div class="seg"><button class="small" data-m="aL">⇤ Left</button><button class="small" data-m="aC">Centre</button><button class="small" data-m="aR">Right ⇥</button></div>
      <div class="seg"><button class="small" data-m="aT">Top</button><button class="small" data-m="aM">Middle</button><button class="small" data-m="aB">Bottom</button></div>
      <div class="btnrow"><button data-m="front">Front</button><button data-m="back">Back</button></div>
      ${np ? `<h3>Ee ${np} photos-na page-ge</h3>
      <div class="pstyles">${Object.entries(PSTYLES).map(([k, st]) => `<button class="small${S.pstyle === k ? ' on' : ''}" data-pstyle="${k}">${st.name}</button>`).join('')}</div>
      <div class="btnrow"><button data-m="L">→ Left page</button><button data-m="R">→ Right page</button><button data-m="F">→ Full sheet</button></div>` : ''}`;
    return;
  }
  if (!it) {
    const sws = Color.swatches(sp.ids.map(id => S.photos[id].hist), 6), gaps = emptyPlaces(sp);
    el.innerHTML = `<h3>Sheet ${idx + 1}</h3>
      ${row('Background', colorIn('bg', sp.bg, sp))}${tokenBtns('bg')}
      ${row('Sheet colour', `<input type="color" data-sheet="accent" value="${sp.accent}">`)}
      <p class="hint">Colour blocks, panels mattu titles ee colour use maadutte. Photos-inda sikkida colours:</p>
      <div class="swatches">${sws.map(c => `<span class="sw" data-sheetcol="${c}" style="background:${c}" title="${c}"></span>`).join('') || '<span class="hint">—</span>'}</div>
      <div class="btnrow"><button data-do="autocol">Auto colour from photos</button></div>
      ${gaps ? `<h3>${gaps} photo jaaga khaali</h3><p class="hint">Photos tab-alli photo click maadidre tumbutte. Khaali bitre JPG-alli biLi jaaga aagi barutte.</p><div class="btnrow"><button data-do="fillgaps">Khaali jaaga tegidu design set maadi</button></div>` : ''}
      <h3>Add to this sheet</h3>
      <div class="btnrow"><button data-do="addtext">Text</button><button data-do="addframe">Empty photo frame</button><button data-do="addblock">Colour block</button><button data-do="addpsd">PSD file</button></div>
      <div class="btnrow"><button data-do="fitsheet">⟳ Fit layout to photos</button>${sp.items.some(i => i.fix) ? `<button data-do="unfix">${L('Decoration edit maadi', 'Edit the decoration')}</button>` : ''}</div>
      <div class="btnrow"><button data-do="gobd">🖼 Background</button></div>
      ${pagePanel(sp)}
      <div class="kbd">${L('Click = select · Double-click = photo haaku / crop · Drag = move<br>Ctrl+Z = undo · Ctrl+Shift+Z = redo · Ctrl+J = duplicate · Alt + drag = copy<br>Yalla keys: left kelagade ⌨', 'Click = select · Double-click = add photo / crop · Drag = move<br>Ctrl+Z = undo · Ctrl+Shift+Z = redo · Ctrl+J = duplicate · Alt + drag = copy<br>All keys: ⌨ at the bottom left')}</div>`;
  } else if (it.kind === 'photo') {
    el.innerHTML = `<h3>Photo</h3>
      ${photoInfo(it)}
      <p class="hint"><b>Replace:</b> left side photo click maadi, athava</p>
      <div class="btnrow"><button data-do="replacefile">Replace from computer</button>${it.photo != null ? '<button data-do="clearphoto">Empty the frame</button>' : ''}</div>
      <div class="btnrow"><button data-do="swap" class="${S.swap ? 'on' : ''}">${S.swap ? '… bere photo click maadi' : '⇄ Swap with another photo'}</button></div>
      <div class="btnrow"><button data-do="crop" class="${S.crop ? 'on' : ''}">${S.crop ? '✓ Crop mode' : 'Crop / move photo'}</button><button data-do="fitframe">Frame = photo shape</button></div>
      <div class="btnrow"><button data-do="del" class="danger">✕ Remove from sheet</button></div>
      ${it.grp ? '' : Frames.pages('data-do')}
      ${row('Zoom', num('zoom', it.zoom, 1, 4, .02))}
      ${row('Shape', `<select data-k="shape" data-t="str">${Render.SHAPES[it.shape] ? '' : `<option value="${it.shape || 'rect'}" selected>${L('Vishesha', 'Special')}</option>`}${Object.entries(Render.SHAPES).map(([k, n]) => `<option value="${k}"${it.shape === k ? ' selected' : ''}>${n}</option>`).join('')}</select>`)}
      ${row('Frame width', num('border', it.border, 0, H * .06, .005))}
      ${row('Frame colour', colorIn('borderColor', it.borderColor, sp))}
      ${row('Shadow', num('shadow', it.shadow, 0, H * .04, .002))}
      ${row('Black & white', `<input type="checkbox" data-k="bw" data-t="bool"${it.bw ? ' checked' : ''}>`)}
      ${row('Fade (white)', num('fade', it.fade, 0, .9, .02))}
      ${row('Blur', num('blur', it.blur, 0, H * .05, .002))}
      ${row('Lock (drag = crop)', `<input type="checkbox" data-k="lock" data-t="bool"${it.lock ? ' checked' : ''}>`)}
      ${it.photo != null ? posRows(it) + row('Rotate°', num('rot', it.rot || 0, -180, 180, 1)) : common(it)}${arrange}`;
  } else if (it.kind === 'text') {
    el.innerHTML = `<h3>Text</h3><textarea data-k="text" data-t="str">${it.text.replace(/</g, '&lt;')}</textarea>
      ${row('Style', `<select data-preset-apply><option value="">— apply a style —</option>${Object.entries(TEXT_PRESETS).map(([k, p]) => `<option value="${k}">${p.label}</option>`).join('')}</select>`)}
      ${row('Font', `<select data-k="font" data-t="str">${FONTS.map(f => `<option style="font-family:'${f}'"${it.font === f ? ' selected' : ''}>${f}</option>`).join('')}</select>`)}
      ${row('Size (pt)', `<input type="number" data-k="size" data-t="pt" min="4" max="600" step="1" value="${Math.round(it.size * 72)}">`)}
      ${row('Colour', colorIn('color', it.color, sp))}${tokenBtns('color')}
      ${row('Weight', `<select data-k="weight" data-t="num">${[300, 400, 700].map(w => `<option${it.weight === w ? ' selected' : ''}>${w}</option>`).join('')}</select>`)}
      ${row('Italic', `<input type="checkbox" data-k="italic" data-t="bool"${it.italic ? ' checked' : ''}>`)}
      ${row('CAPITALS', `<input type="checkbox" data-k="upper" data-t="bool"${it.upper ? ' checked' : ''}>`)}
      ${row('Align', `<div class="seg">${['left', 'center', 'right'].map(a => `<button class="small${it.align === a ? ' on' : ''}" data-align="${a}">${a}</button>`).join('')}</div>`)}
      ${row('Letter space', num('spacing', it.spacing, -.05, .8, .01))}
      ${row('Line height', num('lh', it.lh, .8, 2.2, .05))}
      ${row('Outline', num('stroke', it.stroke, 0, .12, .005))}
      ${row('Outline colour', colorIn('strokeColor', it.strokeColor, sp))}
      ${row('Fill', num('fillOpacity', it.fillOpacity ?? 1, 0, 1, .05))}
      ${row('Shadow', `<input type="checkbox" data-k="shadow" data-t="bool"${it.shadow ? ' checked' : ''}>`)}
      ${common(it)}${arrange}`;
  } else if (it.kind === 'art') {
    el.innerHTML = `<h3>Element</h3>
      ${row('Colour it', `<input type="checkbox" data-do="tinttoggle"${it.tint ? ' checked' : ''}>`)}
      ${it.tint ? row('Colour', colorIn('tint', it.tint, sp)) + tokenBtns('tint') : ''}
      ${row('Mirror', `<input type="checkbox" data-k="flip" data-t="bool"${it.flip ? ' checked' : ''}>`)}
      ${common(it)}${arrange}`;
  } else if (it.kind === 'block') {
    el.innerHTML = `<h3>Colour block</h3>${row('Colour', colorIn('color', it.color, sp))}${tokenBtns('color')}
      ${row('Shape', `<select data-k="shape" data-t="str">${Render.SHAPES[it.shape] ? '' : `<option value="${it.shape || 'rect'}" selected>${L('Vishesha', 'Special')}</option>`}${Object.entries(Render.SHAPES).map(([k, n]) => `<option value="${k}"${it.shape === k ? ' selected' : ''}>${n}</option>`).join('')}</select>`)}
      ${common(it)}${arrange}`;
  }
}

$('#props').addEventListener('input', e => {
  const t = e.target, sp = curSp();
  if (t.dataset.see != null) { if (t.value === '') return; setSee(+t.value); t.closest('.rng').querySelectorAll('[data-see]').forEach(o => { if (o !== t) o.value = t.value; if (o.type === 'range') fillRange(o); }); return; }
  if (t.dataset.sheet === 'accent') { snap(); sp.accent = t.value; drawSheet(sp); syncBarColor(sp); return; }
  const k = t.dataset.k; if (!k) return;
  if (k === 'bg' && !selItem()) { snap(); sp.bg = t.value; drawSheet(sp); return; }
  const it = selItem(); if (!it) return;
  snap();
  let v = t.type === 'checkbox' ? t.checked : t.value;
  if (t.dataset.t === 'num' || t.type === 'range') { if (t.value === '' || isNaN(+v)) return; v = +v; }
  if (t.dataset.t === 'pt') v = Math.max(1, +v) / 72;
  if ((k === 'w' || k === 'h') && v < .1) return;
  if ((k === 'w' || k === 'h') && it.grp) { Frames.resize(sp, it, k === 'w' ? v / it.w : 1, k === 'h' ? v / it.h : 1); return drawSheet(sp); }
  const cx = it.x + it.w / 2;
  it[k] = v;
  const box = t.closest('.rng');   // keep slider and number box showing the same value
  if (box) box.querySelectorAll(`[data-k="${k}"]`).forEach(o => { if (o !== t) o.value = o.type === 'number' ? r3(v) : v; });
  if (it.kind === 'text' && ['text', 'font', 'size', 'weight', 'italic', 'upper', 'spacing', 'lh'].includes(k)) {
    if (k === 'font' || k === 'weight' || k === 'italic') document.fonts.load(`${it.italic ? 'italic ' : ''}${it.weight} 40px "${it.font}"`).then(() => { fitText(it); it.x = cx - it.w / 2; redrawItem(sp, it); });
    fitText(it); it.x = cx - it.w / 2;
  }
  if (k === 'x' || k === 'w') { /* typed position: keep as typed */ }
  redrawItem(sp, it);
  if (t.type === 'checkbox') renderProps();
});
$('#props').addEventListener('change', e => {
  const t = e.target;
  if (t.hasAttribute('data-preset-apply') && t.value) {
    const it = selItem(), sp = curSp(), p = TEXT_PRESETS[t.value], { H } = S.size; snap(true);
    const cx = it.x + it.w / 2;
    Object.assign(it, { font: p.font, size: p.size * H, color: p.color, weight: p.weight || 400, italic: !!p.italic, spacing: p.spacing || 0, lh: p.lh || 1.15,
      upper: !!p.upper, shadow: !!p.shadow, stroke: p.stroke || 0, strokeColor: p.strokeColor || '#000000', fillOpacity: p.fillOpacity ?? 1 });
    fitText(it); it.x = cx - it.w / 2; redrawItem(sp, it); renderProps();
  }
});
$('#props').addEventListener('click', e => {
  const t = e.target.closest('button,[data-sheetcol],[data-do]'); if (!t) return;
  const sp = curSp(), it = selItem(), { W, H } = S.size;
  if (t.dataset.see100 != null) { snap(true); setSee(100); return renderProps(); }
  if (t.dataset.m) return multiAction(t.dataset.m);
  if (t.dataset.pside) { S.pside = t.dataset.pside; return renderProps(); }
  if (t.dataset.pstyle) {
    S.pstyle = t.dataset.pstyle;
    if (multiItems().length) return renderProps();
    const pg = sp.design === 'pages' && sp.pages[S.pside];
    if (pg && pg.ids.length) { snap(true); pg.style = S.pstyle; pg.auto = false; const n = PSTYLES[S.pstyle].four; if (n && pg.ids.length > n) pg.ids = pg.ids.slice(0, n); buildPages(sp); drawSheet(sp); }
    return renderProps();
  }
  if (t.dataset.do === 'pageplace') return doPlace(sp, S.pside, null, S.pstyle);
  if (t.dataset.do === 'pagenext') { snap(true); sp.pages[S.pside].v = (sp.pages[S.pside].v || 0) + 1; buildPages(sp); drawSheet(sp); return; }
  if (t.dataset.do === 'pageclear') { snap(true); clearPage(sp, S.pside); drawSheet(sp); renderTab(); status(); return renderProps(); }
  if (t.dataset.do === 'pageswap') { snap(true); swapSides(sp); drawSheet(sp); return renderProps(); }
  if (t.dataset.do === 'pageauto') { snap(true); sp.design = pickDesign(sp.ids.length, S.spreads.indexOf(sp)); sp.pages = null; sp.v = 0; build(sp); drawSheet(sp); renderAll(); return; }
  if (t.dataset.do === 'undo') return undoRedo(hist.undo, hist.redo);
  if (t.dataset.do === 'redo') return undoRedo(hist.redo, hist.undo);
  if (t.dataset.reset && it) {
    snap(true); const k = t.dataset.reset; it[k] = DEF[k];
    if (it.kind === 'text') { const cx = it.x + it.w / 2; fitText(it); it.x = cx - it.w / 2; }
    redrawItem(sp, it); return renderProps();
  }
  if (t.dataset.sheetcol) { snap(true); sp.accent = t.dataset.sheetcol; drawSheet(sp); syncBarColor(sp); return renderProps(); }
  if (t.dataset.tok) { snap(true); if (it) { it[t.dataset.tok] = t.dataset.v; redrawItem(sp, it); } else { sp.bg = t.dataset.v; drawSheet(sp); } return renderProps(); }
  if (t.dataset.align) { snap(true); it.align = t.dataset.align; redrawItem(sp, it); return renderProps(); }
  const d = t.dataset.do; if (!d) return;
  if (d === 'tinttoggle') { snap(true); it.tint = t.checked ? '#b8893b' : null; redrawItem(sp, it); return renderProps(); }
  if (d === 'autocol') { snap(true); sp.accent = autoAccent(sp.ids); drawSheet(sp); syncBarColor(sp); return renderProps(); }
  if (d === 'addtext') return addText('script');
  if (d === 'addpsd') return $('#filePsdSheet').click();
  if (d === 'fillgaps') {
    const t = S.templates.find(t => 'tpl:' + t.id === sp.design); snap(true); if (t) { Sheets.set(sp, t, true); build(sp); }
    sp.items = sp.items.filter(i => i.kind !== 'photo' || i.photo != null); S.sel = null; drawSheet(sp); toast('Khaali jaaga tegede', 5000, true); return renderProps();
  }
  if (d === 'fitsheet') { snap(true); sp.v = 0; build(sp); S.sel = null; drawSheet(sp); return renderProps(); }
  if (d === 'swap') { S.swap = S.swap ? null : { sid: sp.sid, id: it.id }; if (S.swap) toast('Ee photo jothe exchange maadbekaada innondu photo-na sheet mele click maadi'); return renderProps(); }
  if ((d === 'smaller' || d === 'bigger') && it) {
    snap(true); const f = d === 'bigger' ? 1.1 : 1 / 1.1, cx = it.x + it.w / 2, cy = it.y + it.h / 2;
    it.w *= f; it.h *= f; if (it.kind === 'text') it.size *= f;
    it.x = cx - it.w / 2; it.y = cy - it.h / 2; redrawItem(sp, it); return renderProps();
  }
  if (d === 'addframe') return addToSheet(photoItem({ x: W * .7, y: H * .25, w: W * .12, h: H * .5 }, null));
  if (d === 'addblock') return addToSheet({ id: uid(), kind: 'block', x: W * .6, y: 0, w: W * .2, h: H * .3, rot: 0, color: '@accent', shape: 'rect', opacity: 1 });
  if (d === 'gobox') { S.boxOpen = true; S.sel = null; renderProps(); const k = $('#boxDock'); if (k) k.scrollIntoView({ block: 'start', behavior: 'smooth' }); return; }
  if (d === 'gobd') { S.tab = 'elements'; S.elTab = 'bd'; return renderTab(); }
  if (d === 'unfix') { snap(true); sp.items.forEach(i => { delete i.fix; }); drawSheet(sp); renderProps(); return toast(L('Eega flowers, lines, paper ella click maadi badalisabahudu', 'Flowers, lines and paper can now be clicked and changed'), 5000, true); }
  if (d === 'replacefile') return $('#fileReplace').click();
  if (d === 'clearphoto') { snap(true); it.photo = null; syncIds(sp); redrawItem(sp, it); renderProps(); renderTab(); return status(); }
  if (d === 'crop') { S.crop = !S.crop; drawOverlay(); return renderProps(); }
  if (d === 'fitframe' && it.grp) return Frames.action('fit');
  if (/^p[lrf]$/.test(d)) { snap(true); Object.assign(it, Frames.pageBox(d), { rot: 0, zoom: 1 }); People.crop(it); if (d === 'pf') { sp.items.splice(sp.items.indexOf(it), 1); sp.items.unshift(it); } drawSheet(sp); return renderProps(); }
  if (d === 'fitframe' && it.photo != null) { snap(true); const ar = S.photos[it.photo].ar, cx = it.x + it.w / 2; it.w = it.h * ar; it.x = cx - it.w / 2; it.zoom = 1; return redrawItem(sp, it); }
  itemAction(d);
});
function itemAction(d) {
  const sp = curSp(), it = selItem(); if (!it) return;
  snap(true);
  const i = sp.items.indexOf(it);
  if (d === 'del') { sp.items.splice(i, 1); S.sel = null; syncIds(sp); drawSheet(sp); renderProps(); renderTab(); return status(); }
  if (d === 'dup') { const c = { ...JSON.parse(JSON.stringify(it)), id: uid(), x: it.x + S.size.H * .03, y: it.y + S.size.H * .03 }; sp.items.splice(i + 1, 0, c); S.sel = c.id; drawSheet(sp); return renderProps(); }
  sp.items.splice(i, 1);
  const to = d === 'front' ? sp.items.length : d === 'back' ? 0 : d === 'fwd' ? Math.min(sp.items.length, i + 1) : Math.max(0, i - 1);
  sp.items.splice(to, 0, it);
  drawSheet(sp);
}
function syncBarColor(sp) { const c = main.querySelector(`.sheet[data-sid="${sp.sid}"] [data-a="accent"]`); if (c) c.value = sp.accent; }

/* ---------- sheet bar ---------- */
main.addEventListener('click', e => {
  const b = e.target.closest('.bar [data-a]'); if (!b || b.tagName === 'SELECT' || b.type === 'color') return;
  const sec = b.closest('.sheet'), sp = spBySid(sec.dataset.sid), i = S.spreads.indexOf(sp), a = b.dataset.a;
  S.cur = sp.sid;
  if (a === 'jpg' || a === 'psd') return exportOne(i, a);
  if (a === 'grade') return Grade.open(i);
  if ((a === 'next' || a === 'prev') && Part.chosen().length > 1) { if (curSp() === sp) return Part.step(a === 'next' ? 1 : -1); }
  snap(true);
  if (a === 'next' || a === 'prev') { nextLayout(sp, a === 'next' ? 1 : -1, i); S.sel = null; drawSheet(sp); }
  else if (a === 'tplnext') {
    const fn = freeIds(sp).length, m = tplsFor(fn), far = c => Math.abs(tplSlots(c.t) - fn),   // same photo count first, then designs edited to this count
      list = [...m, ...Sheets.cands(freeIds(sp)).filter(c => c.adapt && !c.drop).sort((a, b) => far(a) - far(b) || (a.t.id < b.t.id ? -1 : 1)).map(c => c.t)];
    if (!list.length) return toast(`${fn} photo-ge album sheet design illa`);
    const at = list.findIndex(t => 'tpl:' + t.id === sp.design), t = list[(at + 1) % list.length];
    Sheets.set(sp, t, tplSlots(t) !== fn); build(sp, i); S.sel = null; drawSheet(sp); renderProps();
    toast(`${t.name} (${at + 2 > list.length ? 1 : at + 2} / ${list.length})${tplSlots(t) !== fn ? ` · ${fn} photo-ge edit maadide` : ''}`, 4000);
  }
  else if (a === 'fit') { sp.v = 0; build(sp, i); S.sel = null; drawSheet(sp); toast('Sheet photos-ge match aago layout bantu'); }
  else if (a === 'minus') {
    if (sp.ids.length <= 1) return;
    const inF = new Set(sp.items.filter(x => x.user && x.kind === 'photo').map(x => x.photo)), id = [...sp.ids].reverse().find(x => !inF.has(x));
    if (id == null) return; sp.ids.splice(sp.ids.indexOf(id), 1);
    if (!S.spreads[i + 1]) S.spreads.push({ sid: uid(), ids: [], design: 'clean', v: 0, accent: sp.accent, bg: '#ffffff', items: [] });
    const nx = S.spreads[i + 1]; nx.ids.unshift(id); if (nx.design === 'blank') nx.design = 'clean';
    refit(sp, i); refit(nx, i + 1); build(sp, i); build(nx, i + 1); S.sel = null; renderAll();
  } else if (a === 'plus') {
    const nx = S.spreads[i + 1]; if (!nx || !nx.ids.length) return toast('Next sheet-alli photos illa');
    sp.ids.push(nx.ids.shift());
    if (!nx.ids.length && !nx.items.some(x => x.kind !== 'photo')) S.spreads.splice(i + 1, 1); else { refit(nx, i + 1); build(nx, i + 1); }
    refit(sp, i); build(sp, i); S.sel = null; renderAll();
  } else if (a === 'up' && i > 0) { S.spreads.splice(i, 1); S.spreads.splice(i - 1, 0, sp); renderAll(); }
  else if (a === 'down' && i < S.spreads.length - 1) { S.spreads.splice(i, 1); S.spreads.splice(i + 1, 0, sp); renderAll(); }
  else if (a === 'dup') { const c = JSON.parse(JSON.stringify(sp)); c.sid = uid(); { const n = {}; c.items.forEach(x => { n[x.id] = uid(); }); c.items.forEach(x => { x.id = n[x.id]; if (x.cov) x.cov = x.cov.map(q => n[q] || q); }); } S.spreads.splice(i + 1, 0, c); renderAll(); }
  else if (a === 'new') { const c = { sid: uid(), ids: [], design: 'blank', v: 0, accent: sp.accent, bg: '#ffffff', items: [] }; S.spreads.splice(i + 1, 0, c); S.cur = c.sid; S.sel = null; renderAll(); toast('Blank sheet ready — photos, text, elements add maadi'); }
  else if (a === 'del') { S.spreads.splice(i, 1); S.cur = (S.spreads[i] || S.spreads[i - 1] || {}).sid || null; S.sel = null; renderAll(); toast(`Sheet ${i + 1} delete aaythu`, 6000, true); }
  renderProps(); status();
});
main.addEventListener('change', e => {
  const t = e.target; if (!t.closest('.bar')) return;
  const sp = spBySid(t.closest('.sheet').dataset.sid);
  S.cur = sp.sid; snap(true);
  if (t.dataset.a === 'design') { if (t.value !== 'blank') Frames.unbox(sp); sp.design = t.value; delete sp.fix; sp.v = 0; build(sp); S.sel = null; drawSheet(sp); renderTab(); renderProps(); }
});
main.addEventListener('input', e => {
  const t = e.target; if (t.dataset.a !== 'accent') return;
  const sp = spBySid(t.closest('.sheet').dataset.sid); snap(); sp.accent = t.value; drawSheet(sp);
});

/* ---------- pointer editing ---------- */
let drag = null;
/* item under the pointer; in a layout the photo wins over a border / line drawn on top of it */
function hitItem(e) {
  const all = document.elementsFromPoint(e.clientX, e.clientY).map(x => x.closest('g[data-id]')).filter(Boolean), g = all[0] || e.target.closest?.('g[data-id]');
  const svg = g && g.closest('svg[data-sid]'), sp = svg && spBySid(svg.dataset.sid), it = sp && sp.items.find(i => i.id === g.dataset.id);
  if (!it || !it.grp || it.kind !== 'art') return g || null;
  return all.find(x => { const o = sp.items.find(i => i.id === x.dataset.id); return o && o.grp === it.grp && o.kind === 'photo'; }) || g;
}
function svgPt(svg, e) {
  // a redraw replaces the <svg>, so always measure on the one that is on screen now
  if (!svg.isConnected) svg = main.querySelector(`svg[data-sid="${svg.dataset.sid}"]`) || svg;
  const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse());
}
main.addEventListener('pointerdown', e => {
  const svg = e.target.closest('svg[data-sid]'); if (!svg || e.button !== 0) return;
  const sp = spBySid(svg.dataset.sid), pt = svgPt(svg, e);
  const h = e.target.closest('[data-h]');
  if (h && h.dataset.h === 'close' && S.sel && S.cur === sp.sid) { if (selItem()?.grp) return Frames.action('del'); itemAction('del'); toast('Remove aaythu (Undo ottidre vaapas)'); return; }
  if (S.swap) {
    const g0 = hitItem(e), tgt = g0 && sp.items.find(i => i.id === g0.dataset.id);
    const from = spBySid(S.swap.sid), src = from && from.items.find(i => i.id === S.swap.id);
    if (tgt && tgt.kind === 'photo' && src && tgt !== src) return swapPhotos({ sp: from, it: src }, { sp, it: tgt });
    S.swap = null; toast('Swap cancel aaythu'); renderProps();
  }
  const g1 = hitItem(e);
  if (S.hlWait && g1) { const i = sp.items.find(x => x.id === g1.dataset.id); if (i && i.kind === 'photo' && i.photo != null) { S.cur = sp.sid; return Assist.picked(i.photo); } }
  if ((e.ctrlKey || e.metaKey || e.shiftKey) && g1) { toggleMulti(sp, g1.dataset.id); return; }
  if (S.crop && S.multi.length && S.cur === sp.sid) {   // crop of all chosen photos: a side / corner cuts, the photo itself moves
    const id = h ? h.closest('[data-mi]')?.dataset.mi : g1 && g1.dataset.id, it = cropped().find(i => i.id === id);
    if (it) { drag = { sp, it, mode: h ? 'mcrop' : 'mpan', handle: h && h.dataset.h, start: pt, orig: { ...it }, its: (S.cropOne ? [it] : cropped()).map(i => ({ i, o: { ...i } })), svg, moved: false }; svg.setPointerCapture(e.pointerId); return; }
  }
  if (g1 && S.cur === sp.sid && S.multi.includes(g1.dataset.id)) {   // drag the whole group
    const group = multiItems();
    drag = { sp, it: group[0], mode: 'group', start: pt, group: group.map(i => ({ i, x: i.x, y: i.y })), orig: { ...group[0] }, svg, moved: false };
    svg.setPointerCapture(e.pointerId); return;
  }
  if (h && S.sel && S.cur === sp.sid) {
    const it = selItem();
    drag = { sp, it, mode: h.dataset.h === 'rot' ? 'rot' : 'size', handle: h.dataset.h, start: pt, orig: { ...it }, svg };
  } else {
    const g = hitItem(e);
    if (!g) { if (S.cur !== sp.sid || S.sel || S.multi.length) select(sp.sid, null); else { S.cur = sp.sid; drawOverlay(); } renderTab(); return; }
    const it = sp.items.find(i => i.id === g.dataset.id);
    if (S.sel !== it.id || S.cur !== sp.sid) { select(sp.sid, it.id); if (S.tab === 'designs') renderTab(); }
    const pan = it.kind === 'photo' && it.photo != null && (S.crop || it.lock);
    drag = { sp, it, mode: pan ? 'pan' : 'move', start: pt, orig: { ...it }, svg };
  }
  if (drag.it.grp && (drag.mode === 'move' || drag.mode === 'size' || drag.mode === 'rot')) {   // a layout moves / resizes as one piece
    const ms = Frames.of(sp, drag.it);
    if (drag.mode === 'move') Object.assign(drag, { mode: 'group', group: ms.map(i => ({ i, x: i.x, y: i.y })) });
    else if (drag.mode === 'rot') Object.assign(drag, { mode: 'grot', group: ms.map(i => ({ i, o: { ...i } })), box: Frames.box(ms) });
    else { const l = Frames.local(ms); Object.assign(drag, { mode: 'gsize', loc: l, crop: S.crop, ref: S.crop ? l.parts.find(p => p.i === drag.it).o : l.box }); }
  }
  drag.moved = false;
  svg.setPointerCapture(e.pointerId);
});
main.addEventListener('pointermove', e => {
  if (!drag) return;
  const { sp, it, orig, start } = drag, pt = svgPt(drag.svg, e), dx = pt.x - start.x, dy = pt.y - start.y, { W, H } = S.size;
  if (!drag.moved) { if (Math.hypot(dx, dy) < W / 1500) return; drag.moved = true; if (!Tools.copied()) snap(true); }
  main.classList.toggle('moving', drag.mode === 'move' || drag.mode === 'group');
  if (drag.mode === 'move' || drag.mode === 'group') { const was = !!drag.to; if (Part.over(drag, e)) { if (!was) { drawSheet(sp); $('#readout').hidden = true; } return; } }
  if (drag.mode === 'mpan' || drag.mode === 'mcrop') {
    if (drag.mode === 'mpan') drag.its.forEach(({ i, o }) => panPhoto(i, o, dx, dy));
    else { const sg = SIDE[drag.handle], a = -(orig.rot || 0) * Math.PI / 180, lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a), kx = Math.max(.02, 1 + sg[0] * lx / orig.w), ky = Math.max(.02, 1 + sg[1] * ly / orig.h); drag.its.forEach(({ i, o }) => cropBox(i, o, sg, kx, ky)); }
    drawSheet(sp); showReadout(e, drag.mode === 'mpan' ? `Crop ${Math.round(it.px * 100)}% · ${Math.round(it.py * 100)}%` : `W ${it.w.toFixed(2)} × H ${it.h.toFixed(2)} in`); return;
  }
  if (drag.mode === 'group') {
    drag.group.forEach(o => { o.i.x = o.x + dx; o.i.y = o.y + dy; });
    const gi = drag.group.map(o => o.i), q = Part.line(sp, Part.around(gi), gi); gi.forEach(i => { i.x += q.dx; i.y += q.dy; });
    drawSheet(sp); Part.lines(sp, q.lines);
    showReadout(e, `${drag.group.length} items  (${fmtD(dx)}, ${fmtD(dy)}) in`);
    return;
  }
  if (drag.mode === 'grot') {
    const b = drag.box, cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    let a = (Math.atan2(pt.y - cy, pt.x - cx) - Math.atan2(start.y - cy, start.x - cx)) * 180 / Math.PI;
    a = ((a + 540) % 360) - 180;
    for (const s of [-90, -45, 0, 45, 90]) if (Math.abs(a - s) < 3) a = s;
    Frames.turn(drag.group, cx, cy, a);
    drawSheet(sp); showReadout(e, `Rotate ${a.toFixed(1)}°`);
    return;
  }
  if (drag.mode === 'gsize') {
    const b = drag.ref, k = drag.handle, sx = k.includes('e') ? 1 : k.includes('w') ? -1 : 0, sy = k.includes('s') ? 1 : k.includes('n') ? -1 : 0, a = -drag.loc.r * Math.PI / 180;
    const lx = (dx * Math.cos(a) - dy * Math.sin(a)) * sx, ly = (dx * Math.sin(a) + dy * Math.cos(a)) * sy, mn = .05;
    let kx = 1 + lx / b.w, ky = 1 + ly / b.h;
    if (sx && sy && !drag.crop && !e.shiftKey) kx = ky = 1 + (lx * b.w + ly * b.h) / (b.w * b.w + b.h * b.h);   // corner keeps the shape, Shift = free
    kx = Math.max(mn, kx); ky = Math.max(mn, ky);
    Frames.stretch(drag.loc, kx, ky, sx < 0 ? b.x + b.w : sx ? b.x : b.x + b.w / 2, sy < 0 ? b.y + b.h : sy ? b.y : b.y + b.h / 2, drag.crop);
    drawSheet(sp); showReadout(e, `${drag.crop ? 'Crop' : 'Layout'}  W ${(b.w * kx).toFixed(2)} × H ${(b.h * ky).toFixed(2)} in`);
    return;
  }
  if (drag.mode === 'move') {
    it.x = orig.x + dx; it.y = orig.y + dy;
    if (!it.rot) { const q = Part.line(sp, it, [it]); it.x += q.dx; it.y += q.dy; drag.lines = q.lines; }
  } else if (drag.mode === 'pan') {
    const b = Render.inset(it), r = Render.cover(S.photos[it.photo].ar, it.w - 2 * b, it.h - 2 * b, 0, 0, it.zoom);
    const ox = r.w - (it.w - 2 * b), oy = r.h - (it.h - 2 * b);
    // drag direction is in sheet space; rotate it into the photo's own frame
    const a = -(it.rot || 0) * Math.PI / 180, lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a);
    if (ox > .001) it.px = clamp(orig.px - lx / ox, 0, 1);
    if (oy > .001) it.py = clamp(orig.py - ly / oy, 0, 1);
  } else if (drag.mode === 'rot') {
    const cx = orig.x + orig.w / 2, cy = orig.y + orig.h / 2;
    let ang = Math.atan2(pt.y - cy, pt.x - cx) * 180 / Math.PI + 90;
    if (ang > 180) ang -= 360;
    for (const s of [-180, -90, -45, 0, 45, 90, 180]) if (Math.abs(ang - s) < 4) ang = s;
    it.rot = Math.round(ang * 10) / 10;
  } else if (drag.mode === 'size') {
    const sgn = { nw: [-1, -1], ne: [1, -1], se: [1, 1], sw: [-1, 1], n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] }[drag.handle], a = (orig.rot || 0) * Math.PI / 180;
    const u = [Math.cos(a), Math.sin(a)], v = [-Math.sin(a), Math.cos(a)];
    const c0 = [orig.x + orig.w / 2, orig.y + orig.h / 2];
    const anc = [c0[0] - u[0] * sgn[0] * orig.w / 2 - v[0] * sgn[1] * orig.h / 2, c0[1] - u[1] * sgn[0] * orig.w / 2 - v[1] * sgn[1] * orig.h / 2];
    const d = [pt.x - anc[0], pt.y - anc[1]], mn = H * .02;
    let w = sgn[0] ? Math.max(mn, sgn[0] * (d[0] * u[0] + d[1] * u[1])) : orig.w, h = sgn[1] ? Math.max(mn, sgn[1] * (d[0] * v[0] + d[1] * v[1])) : orig.h;
    const crop = S.crop && it.kind === 'photo' && it.photo != null;
    if (crop) {   // the frame cannot leave the photo
      const b = Render.inset(orig), r = Render.cover(S.photos[it.photo].ar, orig.w - 2 * b, orig.h - 2 * b, orig.px, orig.py, orig.zoom);
      w = Math.min(w, sgn[0] < 0 ? orig.w - r.x : r.x + r.w + 2 * b); h = Math.min(h, sgn[1] < 0 ? orig.h - r.y : r.y + r.h + 2 * b);
    } else if (sgn[0] && sgn[1] && (it.kind === 'text' || it.kind === 'art' || e.shiftKey)) { const s = Math.max(w / orig.w, h / orig.h); w = orig.w * s; h = orig.h * s; }
    const cx = anc[0] + u[0] * sgn[0] * w / 2 + v[0] * sgn[1] * h / 2, cy = anc[1] + u[1] * sgn[0] * w / 2 + v[1] * sgn[1] * h / 2;
    if (it.kind === 'text') it.size = orig.size * w / orig.w;
    it.w = w; it.h = h; it.x = cx - w / 2; it.y = cy - h / 2;
    if (crop) Render.cropTo(it, orig, sgn[0] < 0 ? orig.w - w : 0, sgn[1] < 0 ? orig.h - h : 0);
  }
  redrawItem(sp, it); if (drag.mode === 'move' && drag.lines) Part.lines(sp, drag.lines);
  showReadout(e, drag.mode === 'move' ? `X ${it.x.toFixed(2)}  Y ${it.y.toFixed(2)} in   (${fmtD(it.x - orig.x)}, ${fmtD(it.y - orig.y)})`
    : drag.mode === 'size' ? `W ${it.w.toFixed(2)} × H ${it.h.toFixed(2)} in` + (it.kind === 'text' ? `  ·  ${Math.round(it.size * 72)} pt` : '')
    : drag.mode === 'rot' ? `Rotate ${it.rot}°` : `Crop ${Math.round(it.px * 100)}% · ${Math.round(it.py * 100)}%  ·  Zoom ${it.zoom.toFixed(2)}×`);
});
const SIDE = { nw: [-1, -1], ne: [1, -1], se: [1, 1], sw: [-1, 1], n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };
/* the photo moves inside its box by a distance on the sheet */
function panPhoto(it, o, dx, dy) {
  const b = Render.inset(it), r = Render.cover(S.photos[it.photo].ar, it.w - 2 * b, it.h - 2 * b, 0, 0, it.zoom), ox = r.w - (it.w - 2 * b), oy = r.h - (it.h - 2 * b);
  const a = -(it.rot || 0) * Math.PI / 180, lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a);   // turned into the photo's own frame
  if (ox > .001) it.px = clamp(o.px - lx / ox, 0, 1); if (oy > .001) it.py = clamp(o.py - ly / oy, 0, 1);
}
/* a side or corner of the box goes to a part (kx, ky) of its old size; the other side stays, the photo inside does not move */
function cropBox(it, o, sgn, kx, ky) {
  const b = Render.inset(o), r = Render.cover(S.photos[it.photo].ar, o.w - 2 * b, o.h - 2 * b, o.px, o.py, o.zoom), mn = S.size.H * .02, a = (o.rot || 0) * Math.PI / 180, u = [Math.cos(a), Math.sin(a)], v = [-Math.sin(a), Math.cos(a)];
  const w = sgn[0] ? clamp(o.w * kx, mn, sgn[0] < 0 ? o.w - r.x : r.x + r.w + 2 * b) : o.w, h = sgn[1] ? clamp(o.h * ky, mn, sgn[1] < 0 ? o.h - r.y : r.y + r.h + 2 * b) : o.h;
  const cx = o.x + o.w / 2 + u[0] * sgn[0] * (w - o.w) / 2 + v[0] * sgn[1] * (h - o.h) / 2, cy = o.y + o.h / 2 + u[1] * sgn[0] * (w - o.w) / 2 + v[1] * sgn[1] * (h - o.h) / 2;
  Object.assign(it, { w, h, x: cx - w / 2, y: cy - h / 2 }); delete it.cell; Render.cropTo(it, o, sgn[0] < 0 ? o.w - w : 0, sgn[1] < 0 ? o.h - h : 0);
}
const fmtD = v => (v >= 0 ? '+' : '') + v.toFixed(2);
function showReadout(e, text) { const r = $('#readout'); r.textContent = text; r.style.left = (e.clientX + 16) + 'px'; r.style.top = (e.clientY + 18) + 'px'; r.hidden = false; }
const endDrag = () => { $('#readout').hidden = true; if (main.classList.contains('moving')) { main.classList.remove('moving'); drawOverlay(); } Part.clear(); if (drag && !drag.moved && drag.ask) { const { sp, it } = drag; drag = null; return Fill.touch(sp, it); } if (drag && drag.moved) { renderProps(); toast('Move aaythu — Undo (Ctrl+Z) ottidre vaapas', 1800); } drag = null; };
main.addEventListener('pointerup', e => { if (drag && drag.to) { const d = drag; drag = null; endDrag(); Part.drop(d, e); return; } if (drag && !drag.moved && drag.mode !== 'size' && drag.mode !== 'gsize' && drag.mode !== 'rot' && drag.mode !== 'grot' && !S.multi.length && drag.it.kind === 'photo' && drag.it.photo == null) drag.ask = true; endDrag(); });
main.addEventListener('pointercancel', endDrag);
main.addEventListener('dblclick', e => {
  const g = hitItem(e); if (!g) return;
  const sp = spBySid(g.closest('svg').dataset.sid), it = sp.items.find(i => i.id === g.dataset.id);
  if (it.kind === 'photo' && it.photo == null) return Fill.click(sp, it);   // an empty place: photos come in
  if (it.kind === 'photo') { S.crop = !S.crop; drawOverlay(); renderProps(); toast(S.crop ? L('Crop: side / corner eLedre cut aagutte, photo drag = move, wheel = zoom. Enter = done', 'Crop: pull a side or corner to cut, drag the photo to move it, wheel to zoom. Enter when done') : 'Crop mode off'); }
  if (it.kind === 'text') { const ta = $('#props textarea'); if (ta) { ta.focus(); ta.select(); } }
});
/* ---------- sheet view zoom ---------- */
function setView(z, e) {
  z = clamp(Math.round(z * 100) / 100, .25, 8);
  const r = main.getBoundingClientRect(), ax = e ? e.clientX - r.left : r.width / 2, ay = e ? e.clientY - r.top : r.height / 2;
  const fx = (main.scrollLeft + ax) / main.scrollWidth, fy = (main.scrollTop + ay) / main.scrollHeight;
  S.view = z; main.style.setProperty('--vz', z);
  $('#vzVal').textContent = Math.round(z * 100) + '%';
  main.scrollLeft = fx * main.scrollWidth - ax; main.scrollTop = fy * main.scrollHeight - ay;   // keep the spot under the mouse
  drawOverlay();
}
function initView() {
  addEventListener('resize', () => { clearTimeout(initView.t); initView.t = setTimeout(drawOverlay, 150); });
  $('#vzOut').onclick = () => setView(S.view / 1.25);
  $('#vzIn').onclick = () => setView(S.view * 1.25);
  $('#vzFit').onclick = () => setView(1);
  $('#vzVal').onclick = () => setView(1);
  $('#vzCur').onclick = () => { const sec = main.querySelector(`.sheet[data-sid="${S.cur}"]`); if (sec) { setView(Math.max(1, (main.clientHeight - 60) / sec.querySelector('.paper').offsetHeight * S.view)); sec.scrollIntoView({ block: 'start' }); } };
}
main.addEventListener('wheel', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) { e.preventDefault(); setView(S.view * Math.pow(1.0015, -e.deltaY), e); return; }   // as in Photoshop: Ctrl or Alt + wheel
  const g = hitItem(e), it = selItem(), on = g && S.crop && S.multi.length && cropped().find(i => i.id === g.dataset.id);
  if (on) { e.preventDefault(); snap(); const f = Math.pow(1.1, -e.deltaY / 100); (S.cropOne ? [on] : cropped()).forEach(i => { i.zoom = clamp(i.zoom * f, 1, 4); }); drawSheet(curSp()); return; }
  if (!g || !it || g.dataset.id !== it.id || it.kind !== 'photo' || !(S.crop || it.lock)) return;
  e.preventDefault(); snap();
  it.zoom = clamp(it.zoom * Math.pow(1.1, -e.deltaY / 100), 1, 4);
  redrawItem(curSp(), it); renderProps();
  showReadout(e, `Zoom ${it.zoom.toFixed(2)}×`); clearTimeout(showReadout.t); showReadout.t = setTimeout(() => { $('#readout').hidden = true; }, 900);
}, { passive: false });

/* ---------- drag & drop ---------- */
document.addEventListener('dragstart', e => {
  const t = e.target.closest('[data-photo],[data-asset]'); if (!t) return;
  e.dataTransfer.setData('text/plain', t.dataset.photo != null ? 'photo:' + t.dataset.photo : 'asset:' + t.dataset.asset);
});
document.addEventListener('dragover', e => { e.preventDefault(); document.body.classList.add('dragover'); });
document.addEventListener('dragleave', e => { if (!e.relatedTarget) document.body.classList.remove('dragover'); });
document.addEventListener('drop', async e => {
  e.preventDefault(); document.body.classList.remove('dragover');
  const svg = e.target.closest && e.target.closest('svg[data-sid]');
  const data = e.dataTransfer.getData('text/plain');
  if (e.dataTransfer.files.length && !data) {
    if (Home.on) await Home.make();
    const ids = await addFiles(await dropped(e.dataTransfer), { noSheets: !!svg });
    if (svg && ids.length) dropPhoto(svg, e, ids[0]);
    return;
  }
  if (!svg) return;
  if (data.startsWith('photo:')) dropPhoto(svg, e, +data.slice(6));
  else if (data.startsWith('asset:')) { S.cur = svg.dataset.sid; addArt(data.slice(6), svgPt(svg, e)); }
});
function dropPhoto(svg, e, pid) {
  const sp = spBySid(svg.dataset.sid); S.cur = sp.sid;
  const g = hitItem(e);
  const it = g && sp.items.find(i => i.id === g.dataset.id);
  if (it && it.kind === 'photo') { S.sel = it.id; replacePhoto(sp, it, pid); toast('Photo replace aaythu'); }
  else { const at = svgPt(svg, e), q = Part.hole(sp, at, S.photos[pid].ar); if (q) addToSheet(photoItem(q, pid, { shadow: S.size.H * .003, px: .5, py: .5, user: true })); else addPhotoFree(pid, at); }   // an empty place: it fills it
}

/* ---------- library click ---------- */
$('#tabbody').addEventListener('click', e => {
  const del = e.target.closest('[data-delphoto]');
  if (del) {
    removePhoto(+del.dataset.delphoto);
    return;
  }
  const sr = e.target.closest('[data-star]'); if (sr) { const p = S.photos[+sr.dataset.star]; p.star = !p.star; People.touch(); return renderTab(); }
  const pk = e.target.closest('[data-pick]');
  if (pk) { const id = +pk.dataset.pick; S.pick.has(id) ? S.pick.delete(id) : S.pick.add(id); renderTab(); return renderProps(); }
  const t = e.target.closest('[data-photo]'); if (!t) return;
  if (e.ctrlKey || e.metaKey || e.shiftKey) { const id = +t.dataset.photo; S.pick.has(id) ? S.pick.delete(id) : S.pick.add(id); renderTab(); return renderProps(); }
  const pid = +t.dataset.photo, it = selItem();
  if (it && it.kind === 'photo') {
    const next = it.photo == null;
    replacePhoto(curSp(), it, pid);
    if (next) nextEmpty(curSp(), it); else toast('Photo replace aaythu');
  }
  else addPhotoToSheet(pid);
});

/* ---------- keyboard ---------- */
document.addEventListener('keydown', e => {
  if (Home.on) { if (e.key === 'Escape' && $('#modal').hidden && Project.id && !e.target.matches('input')) Home.hide(); else if (e.key === 'Escape') $('#modal').hidden = true; return; }
  if (e.key === 'Escape' && !$('#modal').hidden) { $('#modal').hidden = true; return; }
  if (e.key === 'Enter' && !$('#modal').hidden && $('#modal [data-i="ok"]') && !e.target.matches('input,textarea')) { $('#modal [data-i="ok"]').click(); return; }
  if (!e.isComposing && e.target.matches('textarea,select,input') && (e.key === 'Escape' || (e.key === 'Enter' && (e.ctrlKey || (e.target.type === 'number' && e.target.closest('#props')))))) { e.preventDefault(); return e.target.blur(); }   // as in Photoshop: Esc or Ctrl+Enter ends typing, the keys work again
  if (e.target.matches('textarea,select,input:not([type=range]):not([type=checkbox]):not([type=radio]):not([type=color])') || (e.target.type === 'range' && e.key.startsWith('Arrow'))) return;
  if (Tools.key(e)) return;
  const ctrl = e.ctrlKey || e.metaKey;
  if (ctrl && e.key.toLowerCase() === 'z') { e.preventDefault(); return e.shiftKey ? undoRedo(hist.redo, hist.undo) : undoRedo(hist.undo, hist.redo); }
  if (ctrl && e.key.toLowerCase() === 'y') { e.preventDefault(); return undoRedo(hist.redo, hist.undo); }
  if (multiItems().length) {
    const ms = multiItems(), sp = curSp();
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); return multiAction('del'); }
    if (e.key === 'Escape') return select(S.cur, null);
    if (e.key.startsWith('Arrow')) {
      e.preventDefault(); snap(); const st = e.shiftKey ? .5 : .05;
      ms.forEach(i => { if (e.key === 'ArrowLeft') i.x -= st; if (e.key === 'ArrowRight') i.x += st; if (e.key === 'ArrowUp') i.y -= st; if (e.key === 'ArrowDown') i.y += st; });
      return drawSheet(sp);
    }
    return;
  }
  const it = selItem(); if (!it) return;
  if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); itemAction('del'); }
  else if (e.key === 'Escape') { if (S.crop) { S.crop = false; drawOverlay(); renderProps(); } else select(S.cur, null); }
  else if (e.key.startsWith('Arrow')) {
    e.preventDefault(); snap();
    const st = e.shiftKey ? .5 : .05;
    if (e.key === 'ArrowLeft') it.x -= st; if (e.key === 'ArrowRight') it.x += st; if (e.key === 'ArrowUp') it.y -= st; if (e.key === 'ArrowDown') it.y += st;
    redrawItem(curSp(), it);
  }
});

/* ---------- export ---------- */
/* asked = the folder was chosen already (many sheets in one go) */
async function exportOne(i, kind, asked) {
  if (!asked) { await Disk.ready([i]); if (!(await Disk.ask())) return false; }
  toast(`Sheet ${i + 1} ${kind.toUpperCase()} ready maadtide…`, 60000);
  await new Promise(r => setTimeout(r, 30));
  try { await (kind === 'psd' ? IO.exportPSD(i) : IO.exportJPG(i)); const em = emptyPlaces(S.spreads[i]); toast(`Sheet ${i + 1} ${kind.toUpperCase()} save aaythu${Disk.last ? ': ' + Disk.last : ''} · ${IO.dpiFor(S.spreads[i])} DPI${em ? ` · ${em} photo jaaga khaali ide` : ''}`, Disk.on || em ? 5000 : 2600); return true; }
  catch (err) { console.error(err); exportOne.why = err.message; toast('Export aaglilla: ' + err.message, 12000); return false; }
}
async function exportAll(kind, list = S.spreads.map((_, i) => i)) {
  if (!list.length) return toast(L('Sheets illa', 'There are no sheets')); await Disk.ready(list); if (!(await Disk.ask())) return;
  if (kind === 'pdf') return exportPDF(list);
  let n = 0, why = ''; for (const i of list) { if (await exportOne(i, kind, true)) n++; else why = exportOne.why; await new Promise(r => setTimeout(r, 400)); }
  if (n === list.length) toast(`${n} sheets ${kind.toUpperCase()} save aaythu${Disk.last ? ': ' + Disk.last : ''}`, 7000); else toast(L(`${n} / ${list.length} sheets maatra save aadvu`, `Only ${n} of ${list.length} sheets were saved`) + (why ? ' · ' + why : ''), 15000);
}
async function exportPDF(list) {   // all sheets in one file, every sheet a page
  try { await IO.exportPDF(list, k => toast(L(`PDF: sheet ${k} / ${list.length}…`, `PDF: sheet ${k} of ${list.length}…`), 60000)); toast('PDF save aaythu' + (Disk.last ? ': ' + Disk.last : ''), 7000); }
  catch (err) { console.error(err); toast('Export aaglilla: ' + err.message, 15000); }
}

/* ---------- top bar & files ---------- */
function initTop() {
  $('#size').innerHTML = Object.entries(SIZES).map(([k, v]) => `<option value="${k}">${v[2]}</option>`).join('');
  $('#size').value = S.size.key;
  const apply = () => {
    const k = $('#size').value; $('#customSize').hidden = k !== 'custom';
    const W = k === 'custom' ? Math.max(4, +$('#cw').value) : SIZES[k][0], H = k === 'custom' ? Math.max(4, +$('#ch').value) : SIZES[k][1];
    if (S.size.key === k && S.size.W === W && S.size.H === H) return;
    snap(true); S.size = { key: k, W, H }; rebuildAll(); S.sel = null; renderAll();
    if (S.spreads.length) toast(`Size ${H} × ${W} aaythu — sheets hosa size-ge set aadvu. Beda andre ↶ Undo`);
  };
  $('#size').onchange = apply; $('#cw').onchange = apply; $('#ch').onchange = apply;
  $('#dpi').value = S.exportDpi;
  $('#dpi').onchange = e => { S.exportDpi = e.target.value; Project.dirty(); };
  $('#projName').onchange = e => Project.rename(e.target.value.trim() || 'Album');
  $('#saveBtn').onclick = async () => { if (!livePhotos().length && !S.spreads.length) return toast('Save maadoke innu yenu illa'); await Project.flush(); if (!Project.bad && DB.ok()) toast(L('Album save aaythu ✓ (Home-alli ide)', 'Album saved ✓ (it is on the Home page)')); };
  $('#filePsdSheet').onchange = async e => {
    const files = [...e.target.files]; e.target.value = '';
    for (const f of files) {
      try { toast(`${f.name} odta ide…`, 60000); const t = await IO.importTemplate(f); placeTemplate(t); }
      catch (err) { console.error(err); toast(`${f.name}: open aaglilla (${err.message})`, 6000); }
    }
    renderTab();
  };
  $('#undo').onclick = () => undoRedo(hist.undo, hist.redo);
  $('#redo').onclick = () => undoRedo(hist.redo, hist.undo);
  $('#jpgAll').onclick = () => S.spreads.length && exportAll('jpg');
  $('#gradeBtn').onclick = () => Grade.open();
  $('#psdAll').onclick = () => S.spreads.length && exportAll('psd');
  $('#pdfAll').onclick = () => S.spreads.length && exportAll('pdf');
  document.querySelector('.tabs').onclick = e => { const b = e.target.closest('[data-tab]'); if (b) { S.tab = b.dataset.tab; renderTab(); } };
  $('#filePhotos').onchange = async e => { const f = [...e.target.files]; e.target.value = ''; await addFiles(f, S.fview ? { folder: S.fview } : {}); };
  $('#fileReplace').onchange = async e => {
    const f = [...e.target.files]; e.target.value = ''; const it = selItem(), sp = curSp();
    const ids = await addFiles(f, { noSheets: true });
    if (ids.length && it && it.kind === 'photo') replacePhoto(sp, it, ids[0]);
  };
  $('#fileFill').onchange = async e => { const f = [...e.target.files]; e.target.value = ''; if (f.length) await Fill.files(f); };
  $('#dirPhotos').onchange = async e => {   // a whole folder, in the order of its folders and names
    const f = inOrder(e.target.files).filter(isPic); e.target.value = ''; if (!f.length) return toast(L('Aa folder-alli JPG / PNG photos illa', 'There are no JPG / PNG photos in that folder'), 5000);
    await addFiles(f, S.fview ? { folder: S.fview } : {});
  };
  $('#dirElem').onchange = $('#fileElem').onchange = async e => {
    const files = inOrder(e.target.files).filter(f => /\.(png|svg|webp|psd)$/i.test(f.name)); e.target.value = ''; let n = 0; if (!files.length) return toast(L('PNG / SVG / PSD files illa', 'There are no PNG / SVG / PSD files'), 5000);
    for (const f of files) {
      try {
        if (/\.psd$/i.test(f.name)) { toast('PSD layers odta ide…', 60000); n += (await IO.importElements(f)).length; }
        else { await IO.importImageElement(f); n++; }
      } catch (err) { console.error(err); toast(`${f.name}: open aaglilla (${err.message})`, 6000); }
    }
    S.tab = 'elements'; renderTab(); if (n) toast(`${n} elements add aaythu`);
  };
  $('#dirBack').onchange = $('#fileBack').onchange = async e => {
    const files = inOrder(e.target.files).filter(isPic); e.target.value = ''; let n = 0; if (!files.length) return toast(L('JPG / PNG files illa', 'There are no JPG / PNG files'), 5000);
    for (const f of files) { try { await Backdrop.importFile(f); n++; } catch (err) { console.error(err); toast(`${cleanName(f.name)}: open aaglilla`, 6000); } }
    S.bdKind = 'my'; renderTab(); if (n) toast(L(`${n} backgrounds add aaythu`, `${n} backgrounds added`));
  };
  $('#filePack').onchange = async e => {
    const files = [...e.target.files]; e.target.value = ''; let n = 0;
    for (const f of files) { try { toast(`${f.name} add aagta ide…`, 60000); n += await Sheets.importFile(f); } catch (err) { console.error(err); toast(`${f.name}: open aaglilla (${err.message})`, 6000); } }
    if (n) { renderAll(); toast(`${n} album sheets add aaythu — ee browser-alli save aagide`, 5000); }
  };
  $('#fileTpl').onchange = async e => {
    const files = [...e.target.files]; e.target.value = ''; let n = 0;
    for (const f of files) {
      try { toast(`${f.name} odta ide…`, 60000); await IO.importTemplate(f); n++; }
      catch (err) { console.error(err); toast(`${f.name}: open aaglilla (${err.message})`, 6000); }
    }
    S.tab = 'templates'; renderAll(); if (n) toast(`${n} PSD templates add aaythu`);
  };
}

async function init() {
  initTop();
  ORNAMENTS.forEach(o => S.assets.set(o.id, o)); PREMIUM_ART.forEach(o => S.assets.set(o.id, o)); BOXSETS.MASKS.forEach(o => S.assets.set(o.id, o));
  Frames.load(); Sheets.load(); Backdrop.load(); NewSheets.panels();
  if (await DB.open()) {
    for (const a of (await DB.all('assets')) || []) { if (a.pack && S.assets.has(a.id)) continue; a.name = cleanName(a.name); a.url = URL.createObjectURL(a.blob); if (a.small) a.tu = URL.createObjectURL(a.small); S.assets.set(a.id, a); }
    const own = new Set(S.templates.map(t => t.id)); S.templates = [...((await DB.all('templates')) || []).filter(t => !own.has(t.id)).map(t => Object.assign(t, { name: cleanName(t.name) })), ...S.templates];
  }
  renderAll();
  if (DB.ok()) await Home.show();
  // fonts are local files; load them so text measures right from the first sheet
  await Promise.all(FONTS.flatMap(f => [400, 700].map(w => document.fonts.load(`${w} 40px "${f}"`, /Kann/.test(f) ? 'Aa ಕನ್ನಡ' : 'Aa').catch(() => {}))));
}
/* ---------- design by message ----------
   Plain words, English / Kannada-English / ಕನ್ನಡ: "ee 3 photo left side round", "4 pic right side box",
   "left side hosa design circle", "background photo remove", "left right swap", "colour purple", "next layout". */
const NUMW = { one: 1, ondu: 1, two: 2, eradu: 2, three: 3, mooru: 3, muru: 3, four: 4, naalku: 4, nalku: 4, five: 5, aidu: 5, six: 6, aaru: 6, seven: 7, elu: 7, eight: 8, entu: 8 };
const COLW = { purple: '#9b7bd1', lavender: '#b9a3e3', pink: '#e08fb0', rose: '#d98e9b', red: '#c0392b', maroon: '#7b2d3b', gold: '#c8a46b', golden: '#c8a46b',
  yellow: '#e6c45a', orange: '#d98e6b', peach: '#f0b9a0', green: '#7d8f69', olive: '#8a8d5a', teal: '#5f8a83', blue: '#4a6fa5', navy: '#2f3e66',
  grey: '#8a8d93', gray: '#8a8d93', black: '#1d1d1f', white: '#ffffff', cream: '#efe6d6', brown: '#8a6a4f', beige: '#d8c7aa' };
function runCommand(raw) {
  const t = ' ' + raw.toLowerCase().replace(/[,.!?]/g, ' ') + ' ';
  const has = re => re.test(t);
  let sp = curSp();
  const done = [];
  if (has(/hosa sheet|new sheet|ಹೊಸ ಶೀಟ್|innondu sheet|another sheet/)) {
    snap(true); const at = sp ? S.spreads.indexOf(sp) + 1 : 0;
    sp = { sid: uid(), ids: [], design: 'blank', v: 0, accent: sp ? sp.accent : S.theme, bg: '#ffffff', items: [] };
    S.spreads.splice(at, 0, sp); S.cur = sp.sid; S.sel = null; renderAll(); done.push('Hosa sheet maadide');
  }
  if (!sp) return 'Modalu photos upload maadi.';
  // colour
  const hex = raw.match(/#[0-9a-f]{6}\b/i), cw = Object.keys(COLW).find(c => t.includes(' ' + c + ' '));
  if ((hex || cw) && has(/colou?r|color|bg|background|banna|ಬಣ್ಣ|panel|block/) || hex) {
    const c = hex ? hex[0] : COLW[cw];
    snap(true);
    if (has(/background|bg|hinde|ಹಿನ್ನೆಲೆ/) && !has(/panel|block/)) { sp.bg = c; done.push('Background colour ' + c); }
    else { sp.accent = c; done.push('Sheet colour ' + c); }
    drawSheet(sp); syncBarColor(sp);
  }
  // remove the big background photo
  if (has(/(background|bg|hinde|ಹಿನ್ನೆಲೆ)\s*(photo|pic|image|ಫೋಟೋ)/) && has(/remove|tegi|tegedu|beda|bedа|delete|clear|illa|hogli|ತೆಗೆ|ಬೇಡ/)) {
    const bgs = sp.items.filter(i => i.kind === 'photo' && i.w >= S.size.W * .9 && i.h >= S.size.H * .9);
    if (bgs.length) { snap(true); sp.items = sp.items.filter(i => !bgs.includes(i)); syncIds(sp); drawSheet(sp); done.push('Background photo tegede'); }
    else done.push('Ee sheet-alli background photo illa');
  }
  // swap pages
  let swapped = false;
  if (has(/swap|exchange|adla ?badli|ಅದಲು/) && has(/left|right|side|page|edag|balag/)) { swapped = true;
    if (sp.design === 'pages') { snap(true); swapSides(sp); drawSheet(sp); done.push('Left / right exchange aaythu'); }
    else { snap(true); sp.items.forEach(i => { if (!i.user && i.w < S.size.W * .9) i.x = S.size.W - i.x - i.w; }); drawSheet(sp); done.push('Left / right exchange aaythu'); }
  }
  // which page and style
  const side = has(/\b(full|both|whole|poora|pura|ella side|eradu side|two side|spread)\b|ಪೂರ್ತಿ/) ? 'F'
    : has(/\bleft\b|edag|edga|ಎಡ|\bl side/) ? 'L' : has(/\bright\b|balag|balga|ಬಲ|\br side/) ? 'R' : null;
  const style = has(/\b(line|row|lines)\b|saalu|salu|ಸಾಲು|ಲೈನ್/) ? 'row' : has(/circle|gol|vrutta|ವೃತ್ತ|ring/) ? 'circle' : has(/round|curve|corner/) ? 'round' : has(/arch|kamaan|temple|gopura/) ? 'arch'
    : has(/polaroid|tilt|white frame/) ? 'polaroid' : has(/panel|colou?r box|block|patti/) ? 'panel' : has(/no cut|full photo|crop beda|cut beda|fit/) ? 'fit'
    : has(/grid|no gap|gap illa|tight/) ? 'grid' : has(/\bbox|square|chouka|ಚೌಕ/) ? 'box' : null;
  let n = null; const dm = t.replace(/#[0-9a-f]{6}/g, ' ').match(/(\d+)\s*(pic|photo|foto|image|img|ಫೋಟೋ|pics|photos)?/);
  if (dm) n = +dm[1]; else { const w = Object.keys(NUMW).find(w => new RegExp(` ${w} (pic|photo|foto|image|ಫೋಟೋ)`).test(t)); if (w) n = NUMW[w]; }
  if (swapped) { /* done */ }
  else if (side && has(/next|bere layout|innondu layout|change layout|layout change/) && sp.design === 'pages' && sp.pages[side]) {
    snap(true); sp.pages[side].v = (sp.pages[side].v || 0) + 1; buildPages(sp); drawSheet(sp); done.push(SIDE_NAME[side] + ' bere layout');
  } else if (has(/next|bere layout|innondu layout|change layout|layout change|matte/) && !side && !style && n == null) {
    snap(true); nextLayout(sp, 1); S.sel = null; drawSheet(sp); done.push('Bere layout');
  } else if (side && has(/clear|empty|khaali|khali|tegi|remove|delete|ಖಾಲಿ/) && !has(/background|bg/)) {
    snap(true); if (sp.design !== 'pages') placePage(sp, side === 'L' ? 'R' : 'L', sp.ids.slice(), 'box');
    clearPage(sp, side); drawSheet(sp); renderTab(); status(); done.push(SIDE_NAME[side] + ' khaali maadide');
  } else if (side || style || n != null) {
    const sd = side || (sp.design === 'pages' && S.pside) || 'R';
    const st = style || (sp.design === 'pages' && sp.pages[sd] && sp.pages[sd].style) || S.pstyle || 'box';
    if (!side && !n && sp.design === 'pages' && sp.pages[sd] && sp.pages[sd].ids.length && !S.pick.size) {
      snap(true); sp.pages[sd].style = st; sp.pages[sd].auto = false; buildPages(sp); drawSheet(sp); done.push(`${SIDE_NAME[sd]} style → ${PSTYLES[st].name}`);
    } else done.push(doPlace(sp, sd, n, st));
  }
  // text in quotes
  const q = raw.match(/["“'‘](.+?)["”'’]/);
  if (q && has(/text|title|hesaru|baravu|bari|name|ಹೆಸರು/)) {
    const key = has(/kannada|ಕನ್ನಡ/) || /[\u0C80-\u0CFF]/.test(q[1]) ? 'kn' : 'script';
    const { W, H } = S.size, x = side === 'L' ? W * .25 : W * .75;
    const it = makeText(key, x, H * .12, H); it.text = q[1]; fitText(it); it.x = x - it.w / 2; addToSheet(it); done.push('Text haakide');
  }
  renderProps(); status();
  return done.length ? done.join(' · ') : 'Artha aaglilla. Udaharane: "3 photo left side round", "right side box", "background photo remove", "left right swap", "colour purple", "next layout".';
}
/* ---------- import: chosen photos → pick a layout → fixed on a sheet ---------- */
function importOptions(ids, target) {
  const opts = [], acc = autoAccent(ids), n = ids.length;
  const mk = (label, fill) => { const sp = { sid: 'pv' + opts.length + '_' + uid(), ids: [...ids], design: 'blank', v: 0, accent: acc, bg: '#ffffff', items: [] }; fill(sp); opts.push({ label, sp }); };
  if (target === 'new') {
    const first = Sheets.ranked(ids);
    for (const t of [...first, ...Sheets.every(ids).filter(t => !first.includes(t))]) mk(`${t.pack ? '' : 'PSD: '}${t.name} · ${Sheets.note(t, n)}`, sp => { Sheets.set(sp, t, tplSlots(t) < n); build(sp); });
    for (const [k, d] of Object.entries(DESIGNS)) {
      if (k === 'blank' || d.hidden) continue;
      const seen = new Set();
      for (let v = 0; v < (d.basic ? 1 : 3); v++) {
        const sp = { sid: 'x', ids: [...ids], design: k, v, accent: acc, bg: '#ffffff', items: [] }; build(sp, 0);
        const key = JSON.stringify(sp.items.filter(i => i.kind === 'photo').map(i => [i.x, i.y, i.w, i.h].map(x => x.toFixed(1))));
        if (seen.has(key)) continue; seen.add(key);
        mk(d.name + (v ? ' ' + (v + 1) : ''), s => { s.design = k; s.v = v; build(s, 0); });
      }
    }
    for (const st of ['row', 'polaroid', 'panel', 'fit']) mk('Full sheet · ' + PSTYLES[st].name.replace(/^\S+ /, ''), sp => placePage(sp, 'F', ids, st));
  } else {
    const base = curSp(), side = target;
    for (const [k, st] of Object.entries(PSTYLES)) for (let v = 0; v < (st.row ? 1 : 2); v++) {
      mk(st.name.replace(/^\S+ /, '') + (v ? ' 2' : ''), sp => {
        if (base) { const c = JSON.parse(JSON.stringify(base)); Object.assign(sp, c, { sid: sp.sid }); }
        placePage(sp, side, ids, k, v);
      });
    }
  }
  return opts;
}
function openImport(ids) {
  if (!ids.length) return toast('Modalu photos ✓ maadi');
  const m = $('#modal'), sp0 = curSp(), sn = sp0 ? S.spreads.indexOf(sp0) + 1 : 0;
  let target = 'new', opts = [], pick = 0;
  const draw = () => {
    opts = importOptions(ids, target); pick = Math.min(pick, opts.length - 1);
    m.innerHTML = `<div class="box wide"><div class="head"><b>⤓ Import ${ids.length} photos — layout aarisi</b><span class="sp"></span><button data-i="close">✕</button></div>
      <div class="istrip">${ids.map(id => `<img src="${S.photos[id].thumb}">`).join('')}</div>
      <div class="seg itarget"><button class="small${target === 'new' ? ' on' : ''}" data-t="new">Hosa sheet</button>${sp0 ? `<button class="small${target === 'L' ? ' on' : ''}" data-t="L">Sheet ${sn} · Left page</button><button class="small${target === 'R' ? ' on' : ''}" data-t="R">Sheet ${sn} · Right page</button>` : ''}</div>
      <div class="igrid">${opts.map((o, k) => `<div class="iopt${k === pick ? ' on' : ''}" data-k="${k}"><div class="ipv" data-o="${k}" style="aspect-ratio:${S.size.W}/${S.size.H}"></div><span>${o.label}</span></div>`).join('')}</div>
      <div class="btnrow ifoot"><span class="muted">Click = aarisi · Double-click = takshana OK</span><span class="sp"></span><button data-i="close">Cancel</button><button class="primary" data-i="ok">✓ OK — sheet-ge fix maadi</button></div></div>`;
    const cur = opts; Sheets.lazy(m.querySelector('.igrid'), '[data-o]', el => Render.svgSpread(cur[+el.dataset.o].sp, S.size.W, S.size.H));
  };
  const ok = () => {
    const o = opts[pick]; if (!o) return;
    snap(true);
    let sp;
    if (target === 'new') {
      sp = o.sp; sp.sid = uid(); sp.accent = sp.accent || autoAccent(ids);
      S.spreads.splice(sp0 ? S.spreads.indexOf(sp0) + 1 : S.spreads.length, 0, sp);
    } else { sp = sp0; const pg = o.sp.pages[target]; placePage(sp, target, ids, pg.style, pg.v); }
    S.pick.clear(); S.cur = sp.sid; S.sel = null; m.hidden = true; S.tab = 'elements';   // next step
    renderAll();
    const el = main.querySelector(`.sheet[data-sid="${sp.sid}"]`); if (el) el.scrollIntoView({ block: 'start', behavior: 'smooth' });
    toast(`${ids.length} photos sheet ${S.spreads.indexOf(sp) + 1}-alli fix aaythu`, 6000, true);
  };
  draw(); m.hidden = false;
  m.onclick = e => {
    const t = e.target.closest('[data-t],[data-i],[data-k]');
    if (!t) { if (e.target === m) m.hidden = true; return; }
    if (t.dataset.t) { target = t.dataset.t; pick = 0; draw(); }
    else if (t.dataset.i === 'close') m.hidden = true;
    else if (t.dataset.i === 'ok') ok();
    else if (t.dataset.k) { pick = +t.dataset.k; m.querySelectorAll('.iopt').forEach((x, k) => x.classList.toggle('on', k === pick)); }
  };
  m.ondblclick = e => { const t = e.target.closest('[data-k]'); if (t) { pick = +t.dataset.k; ok(); } };
  m.onkeydown = null;
}
Assist.init(); People.init(); Disk.init(); Tools.init(); Home.init();
initView(); Lang.init();
Gate.ready.then(init);   // only after logging in
