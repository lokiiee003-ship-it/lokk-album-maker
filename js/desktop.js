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
    if (!on) return; const b = document.createElement('button'); b.id = 'outDir'; b.textContent = '📂'; b.title = L('Export aada files iro folder', 'The folder with the exported files'); b.onclick = () => { A.album($('#projName').value); A.openOut(); }; $('#pdfAll').after(b);
    if (A.onClose) A.onClose(() => Project.id ? Project.flush() : null);   // closing the program: the last change is saved first
    A.onSaved(r => { if (r.error) toast(L('Save aaglilla: ', 'Could not save: ') + r.error, 9000); else toast('Save aaythu: ' + r.file, 6000); });
  }
  /* where should the files go? false = closed without choosing */
  const ask = async () => !on || !A.pick || !!(await A.pick(L('Yelli save maadbeku anta folder select maadi', 'Choose the folder to save in')));
  return { on, file, ask, path: f => on ? A.path(f) : '', before: () => { if (on) A.album($('#projName').value); }, init };
})();
