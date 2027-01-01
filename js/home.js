/* The first page: every album made here, newest first. A new album gets its own file at once; every change is saved into it. */
const Home = (() => {
  let on = false, urls = [], list = [], q = '', making = false, renaming = null, gone = new Map(), turn = 0;
  const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const box = () => $('#home');
  const sizes = () => Object.entries(SIZES).filter(([k]) => k !== 'custom').map(([k, v]) => `<option value="${k}"${k === '12x36' ? ' selected' : ''}>${v[2]}</option>`).join('');
  const day = t => new Date(t).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  const today = () => 'Album ' + new Date().toLocaleDateString('en-IN');

  async function show() {
    if (Project.id) await Project.flush().catch(e => console.error(e));
    on = true; making = false; renaming = null; document.body.classList.add('home'); box().hidden = false; await load();
  }
  function hide() { on = false; document.body.classList.remove('home'); box().hidden = true; box().innerHTML = ''; urls.forEach(u => URL.revokeObjectURL(u)); urls = []; renderAll(); }
  async function load() { list = (await Project.list()).filter(p => !gone.has(p.id)); if (on) draw(); }

  function draw() {
    const my = ++turn, l = list.filter(p => !q || p.name.toLowerCase().includes(q.toLowerCase()));
    const add = making ? `<form class="hnew open" data-h="form"><b>${L('Hosa album', 'New album')}</b><input type="text" name="name" maxlength="60" placeholder="${L('Album hesaru', 'Album name')}" value=""><label>Size <select name="size">${sizes()}</select></label><div class="btnrow"><button class="primary" type="submit">${L('Shuru maadi', 'Start')}</button><button type="button" data-h="stop">${L('Beda', 'Cancel')}</button></div></form>`
      : `<button class="hnew" data-h="new"><span>+</span>${L('Hosa album', 'New album')}</button>`;
    box().innerHTML = `<div class="hin"><div class="hhead"><h2>${L('Nimma albums', 'Your albums')}</h2><span class="muted">${list.length}</span><span class="sp"></span><input type="text" id="hq" placeholder="${L('Hesaru huDuki', 'Search by name')}" value="${esc(q)}">${Project.id ? `<button data-h="back">${L('Album-ge vaapas', 'Back to the album')} ▶</button>` : ''}</div>
      <div class="hgrid">${add}${l.map(p => { const k = p.photos.filter(Boolean).length; return `<div class="hcard" data-id="${p.id}"><button class="hpic" data-h="open" style="aspect-ratio:${p.size.W}/${p.size.H}" aria-label="${esc(p.name)}"></button>
        <div class="hrow">${renaming === p.id ? `<input type="text" class="hren" maxlength="60" value="${esc(p.name)}">` : `<b title="${esc(p.name)}">${esc(p.name)}</b>`}<span class="muted">${p.spreads.length} sheets · ${k} photos · ${p.size.H}×${p.size.W}</span><span class="muted">${day(p.updated)}</span></div>
        <div class="hact"><button class="primary" data-h="open">${L('Open maadi', 'Open')}</button><button data-h="name">${L('Hesaru badalisi', 'Rename')}</button><button data-h="del" class="danger">${L('Delete', 'Delete')}</button></div></div>`; }).join('')}</div>
      ${!l.length ? `<p class="hint">${q ? L('Aa hesaralli album illa', 'No album with that name') : L('Innu albums illa. "Hosa album" ottiri.', 'No albums yet. Press "New album".')}</p>` : ''}</div>`;
    const s = $('#hq'); s.oninput = () => { q = s.value; const at = s.selectionStart; draw(); const n = $('#hq'); n.focus(); n.setSelectionRange(at, at); };
    const f = box().querySelector('form'); if (f) { f.onsubmit = e => { e.preventDefault(); make(f.name.value.trim(), f.size.value); }; f.elements.name.focus(); }
    const r = box().querySelector('.hren'); if (r) { r.focus(); r.select(); let done = false; const ok = async save => { if (done) return; done = true; const id = renaming, n = r.value.trim(); renaming = null; if (save && n) await Project.renameOf(id, n); load(); }; r.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') ok(true); if (e.key === 'Escape') ok(false); }; r.onblur = () => ok(true); }
    covers(l, my);
  }
  /* the first sheet of every album as its picture */
  async function covers(l, my) {
    for (const p of l) {
      const el = box().querySelector(`.hcard[data-id="${p.id}"] .hpic`), sp = p.spreads.find(s => s.items.some(i => i.kind === 'photo' && i.photo != null)); if (!el || !sp) { if (el) el.textContent = L('Khaali album', 'Empty album'); continue; }
      const pics = []; for (const id of new Set(sp.items.filter(i => i.kind === 'photo' && i.photo != null).map(i => i.photo))) { const r = await DB.get('photos', p.id + '/' + id).catch(() => null); if (r && r.thumb && p.photos[id]) { const u = URL.createObjectURL(r.thumb); urls.push(u); pics[id] = { ...p.photos[id], thumb: u }; } }
      if (my !== turn || !on) return;
      const was = [S.photos, S.size]; try { S.photos = pics; S.size = p.size; el.innerHTML = Render.svgSpread({ ...sp, sid: 'home-' + p.id, grade: undefined }, p.size.W, p.size.H); } catch (e) { console.error(e); } finally { [S.photos, S.size] = was; }
    }
  }
  async function make(name, size = '12x36') { await Project.create(name || today(), size); hide(); toast(L('Hosa album ready: photos upload maadi. Ella change thanaagi save aagutte', 'New album ready: add photos. Every change is saved by itself'), 5000); }
  async function open(id) { if (id !== Project.id) { toast(L('Open aagta ide…', 'Opening…'), 20000); await Project.open(id); toast(L('Album open aaythu', 'Album is open'), 1800); } hide(); }
  /* gone from the list at once; really deleted only when nobody pressed Undo */
  function del(id) {
    const p = list.find(x => x.id === id); if (!p) return; const end = () => { if (!gone.has(id)) return; clearTimeout(gone.get(id)); gone.delete(id); Project.remove(id).catch(e => console.error(e)); };
    gone.set(id, setTimeout(end, 9000)); load(); toast(L(`"${p.name}" delete aaythu`, `"${p.name}" deleted`), 8500, () => { clearTimeout(gone.get(id)); gone.delete(id); load(); });
  }
  function init() {
    $('#projBtn').onclick = show;
    box().onclick = e => {
      const b = e.target.closest('[data-h]'); if (!b || b.tagName === 'FORM') return; const id = b.closest('.hcard')?.dataset.id, k = b.dataset.h;
      if (k === 'new') { making = true; draw(); } else if (k === 'stop') { making = false; draw(); } else if (k === 'back') hide();
      else if (k === 'open') open(id); else if (k === 'name') { renaming = id; draw(); } else if (k === 'del') del(id);
    };
    document.querySelector('.langs').addEventListener('click', () => { if (on) draw(); });
  }
  return { init, show, hide, make, get on() { return on; } };
})();
