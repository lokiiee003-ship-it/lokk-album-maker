/* The Windows program: photos stay in their own folder and are read from there (only a small preview is kept in the
   album), JPG / PSD go straight into the album's folder. On the website this does nothing. */
const Disk = (() => {
  const A = window.LokkApp || null, on = !!A, name = p => p.replace(/^.*[\\/]/, '');
  /* the original of a photo, for printing and grading */
  async function file(p) {
    if (!on || !p.path || (p.file instanceof Blob)) return p.file;
    const r = await fetch('/__photo?path=' + encodeURIComponent(p.path)).catch(() => null);
    if (!r || !r.ok) throw new Error(L(`"${name(p.path)}" sikkilla. Photo iro drive / folder connect maadi: ${p.path}`, `"${name(p.path)}" was not found. Connect the drive or folder with the photos: ${p.path}`));
    return r.blob();
  }
  function init() {
    if (!on) return; const b = document.createElement('button'); b.id = 'outDir'; b.textContent = '📂'; b.title = L('JPG / PSD save aago folder', 'The folder with the saved JPG / PSD files'); b.onclick = () => { A.album($('#projName').value); A.openOut(); }; $('#psdAll').after(b);
    A.onSaved(r => { if (r.error) toast(L('Save aaglilla: ', 'Could not save: ') + r.error, 9000); else toast('Save aaythu: ' + r.file, 6000); });
  }
  return { on, file, path: f => on ? A.path(f) : '', before: () => { if (on) A.album($('#projName').value); }, init };
})();
