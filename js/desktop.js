/* The Windows program: photos stay in their own folder and are read from there (only a small preview is kept in the
   album), JPG / PSD go straight into the album's folder. On the website this does nothing. */
const Disk = (() => {
  const A = window.LokkApp || null, on = !!A, name = p => p.replace(/^.*[\\/]/, '');
  /* the original of a photo, for printing and grading */
  async function file(p) {
    if (!on || !p.path) return p.file;
    if (p.file instanceof Blob && await p.file.slice(0, 1).arrayBuffer().then(b => b.byteLength, () => 0)) return p.file;   // still where it was
    const get = () => fetch('/__photo?path=' + encodeURIComponent(p.path)).catch(() => null);
    let r = await get(); if ((!r || !r.ok) && !(await find([p])).length) r = await get();
    if (!r || !r.ok) throw new Error(L(`"${name(p.path)}" sikkilla. Photo iro drive / folder connect maadi: ${p.path}`, `"${name(p.path)}" was not found. Connect the drive or folder with the photos: ${p.path}`));
    return r.blob();
  }
  /* photos that were moved to another folder or drive letter are found again; the album remembers the new place. -> those still missing */
  const gone = new Map(), put = (ps, got) => { const m = new Map(got); let n = 0; const left = ps.filter(p => { const to = m.get(p.path); if (!to) { gone.set(p.path, Date.now()); return true; } gone.delete(p.path); if (to !== p.path) { p.path = to; p.file = { size: p.bytes }; p.saved = false; n++; } return false; }); if (n) Project.dirty(); return left; };
  const ask4 = ps => ps.map(p => ({ path: p.path, size: p.bytes }));
  async function find(ps) {
    if (!on || !A.find) return []; ps = ps.filter(p => p && !p.removed && p.path); if (!ps.length || ps.every(p => Date.now() - (gone.get(p.path) || 0) < 30000)) return ps;
    return put(ps, await A.find(ask4(ps)));
  }
  /* before an export: all photos of these sheets must be there. What is not found, the user shows once */
  async function ready(list) {
    if (!on || !A.find) return; const ids = new Set(list.flatMap(i => S.spreads[i].items.map(it => it.photo).filter(x => x != null)));
    gone.clear(); let left = await find([...ids].map(i => S.photos[i])); if (!left.length) return;
    toast(L(`${left.length} photos haLe folder-alli illa. Photos iro folder select maadi`, `${left.length} photos are not in their old folder. Choose the folder with the photos`), 60000);
    left = put(left, await A.relink(ask4(left), L(`${left.length} photos sikkilla (${name(left[0].path)}…). Photos iro folder select maadi`, `${left.length} photos not found (${name(left[0].path)}…). Choose the folder with the photos`)));
  }
  /* after opening an album: quietly */
  async function check(pid) { const left = await find(S.photos); if (left.length && Project.id === pid) toast(L(`⚠ ${left.length} photos avara folder-alli illa (${name(left[0].path)}…). Drive connect maadi; export maaDuvaaga folder kelutte`, `⚠ ${left.length} photos are not in their folder (${name(left[0].path)}…). Connect the drive; the export will ask for the folder`), 12000); }
  /* a file counts as saved when the program has written it */
  const waits = new Map(), wrote = url => new Promise((ok, no) => waits.set(url, { ok, no }));
  function init() {
    if (!on) return; const b = document.createElement('button'); b.id = 'outDir'; b.textContent = '📂'; b.title = L('Export aada files iro folder', 'The folder with the exported files'); b.onclick = () => { A.album($('#projName').value); A.openOut(); }; $('#pdfAll').after(b);
    if (A.onClose) A.onClose(() => Project.id ? Project.flush() : null);   // closing the program: the last change is saved first
    A.onSaved(r => { const w = waits.get(r.url); if (w) { waits.delete(r.url); last = r.dir || last; return r.error ? w.no(new Error(L('file bareyalu aaglilla (drive full / connect illa?): ', 'the file could not be written (drive full or not connected?): ') + r.error)) : w.ok(r.file); } if (r.error) toast(L('Save aaglilla: ', 'Could not save: ') + r.error, 9000); else toast('Save aaythu: ' + r.file, 6000); });
  }
  /* where should the files go? false = closed without choosing */
  const ask = async () => !on || !A.pick || !!(await A.pick(L('Yelli save maadbeku anta folder select maadi', 'Choose the folder to save in')));
  let last = '';
  return { on, ready, check, wrote, get last() { return last; }, file, ask, path: f => on ? A.path(f) : '', before: () => { if (on) A.album($('#projName').value); }, init };
})();
