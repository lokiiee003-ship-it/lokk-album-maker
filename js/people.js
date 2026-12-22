/* Highlight people: give one or more photos of a person / family, and their photos get the big place on every sheet.
   Faces are compared inside this browser (faces/ = face-api, MIT licence). No photo leaves the computer. */
const People = (() => {
  const NEAR = .45;   // how alike two faces must be (smaller = stricter)
  let lib = null, ver = 1;
  const script = src => new Promise((ok, bad) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => bad(new Error(src)); document.head.append(s); });
  function ready() {
    if (!lib) lib = (async () => {
      await script('faces/face-api.js'); await script('faces/models.js');
      const files = window.FACE_MODELS;
      try { await faceapi.tf.setBackend('webgl'); } catch (e) { await faceapi.tf.setBackend('cpu'); } await faceapi.tf.ready();
      for (const [n, f] of [['ssdMobilenetv1', 'ssd_mobilenetv1_model'], ['faceLandmark68Net', 'face_landmark_68_model'], ['faceRecognitionNet', 'face_recognition_model']]) {
        const b = atob(files[f + '.bin']), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
        faceapi.nets[n].loadFromWeightMap(faceapi.tf.io.decodeWeights(a.buffer, JSON.parse(files[f + '-weights_manifest.json']).flatMap(g => g.weights)));
      }
      window.FACE_MODELS = null;
    })().catch(e => { lib = null; throw e; });
    return lib;
  }
  async function faces(img) {
    const r = await faceapi.detectAllFaces(img, new faceapi.SsdMobilenetv1Options({ minConfidence: .5, maxResults: 40 })).withFaceLandmarks().withFaceDescriptors(), W = img.naturalWidth || img.width, H = img.naturalHeight || img.height;
    return r.map(f => { const b = f.detection.box; return { b: [b.x / W, b.y / H, b.width / W, b.height / H].map(v => Math.round(v * 1e4) / 1e4), d: f.descriptor }; });
  }
  const dist = (a, b) => { let s = 0; for (let i = 0; i < 128; i++) { const d = a[i] - b[i]; s += d * d; } return Math.sqrt(s); };
  /* look for faces in photos that were not looked at yet */
  async function scan(ids) {
    const todo = ids.filter(id => S.photos[id] && !S.photos[id].removed && !S.photos[id].faces); if (!todo.length) return;
    $('#status').textContent = L('Mukha huDukta ide…', 'Looking for faces…'); await ready(); let n = 0;
    for (const id of todo) {
      $('#status').textContent = L(`Mukha huDukta ide ${++n} / ${todo.length}…`, `Looking for faces ${n} / ${todo.length}…`);
      try { S.photos[id].faces = await faces(await Render.loadImage(S.photos[id].thumb)); } catch (e) { console.error(e); S.photos[id].faces = []; }
    }
    ver++; Project.dirty(); status();
  }
  /* quick look: only where the faces are and how big (for choosing the big photo), not who they are */
  async function look(ids) {
    const todo = ids.filter(id => S.photos[id] && !S.photos[id].removed && !S.photos[id].faces && !S.photos[id].fb); if (!todo.length) return;
    $('#status').textContent = L('Photos nodta ide…', 'Looking at the photos…'); await ready(); let n = 0;
    for (const id of todo) {
      if (++n % 5 === 1) { $('#status').textContent = L(`Photos nodta ide ${n} / ${todo.length}…`, `Looking at the photos ${n} / ${todo.length}…`); await new Promise(r => setTimeout(r)); }
      const p = S.photos[id];
      try { const im = await createImageBitmap(p.thumbBlob, { resizeWidth: p.ar > 1 ? 512 : Math.round(512 * p.ar) }), c = Render.canvas(im.width, im.height); c.getContext('2d').drawImage(im, 0, 0); im.close();
        p.fb = (await faceapi.detectAllFaces(c, new faceapi.SsdMobilenetv1Options({ minConfidence: .4, maxResults: 30 }))).map(d => ({ b: [d.box.x / c.width, d.box.y / c.height, d.box.width / c.width, d.box.height / c.height].map(v => Math.round(v * 1e3) / 1e3) }));
      } catch (e) { console.error(e); p.fb = []; }
    }
    Project.dirty(); status();
  }
  const active = () => S.peopleOn !== false;
  const any = () => S.people.length > 0 || livePhotos().some(p => p.star);
  /* people of the list that are in this photo, with their face boxes */
  function found(p) {
    if (!p.faces || !S.people.length) return [];
    if (p._pv !== ver) { p._pp = []; S.people.forEach((q, k) => { let best = null; for (const f of p.faces) { const d = dist(f.d, q.d); if (d < NEAR && (!best || d < best.d)) best = { d, b: f.b, k }; } if (best) p._pp.push(best); }); p._pv = ver; }
    return p._pp;
  }
  /* 0 = nothing special; more wanted people, and bigger faces, give a higher score */
  const score = p => !p ? 0 : (p.star ? 100 : 0) + (active() ? found(p).reduce((s, f) => s + 1 + Math.min(.9, f.b[2] * f.b[3] * 8), 0) : 0);
  /* the photo of this group that should be the big one, or null */
  function hero(ids) { if (!active()) return null; let best = null, b = 0; for (const id of ids) { const s = score(S.photos[id]); if (s > b) { b = s; best = id; } } return best; }
  /* keep faces inside the frame instead of cutting them */
  function crop(it) {
    const p = S.photos[it.photo]; if (!p || !p.faces || !p.faces.length) return;
    const w = found(p), bs = w.length ? w.map(f => f.b) : p.faces.map(f => f.b), x0 = Math.min(...bs.map(b => b[0])), x1 = Math.max(...bs.map(b => b[0] + b[2])), y0 = Math.min(...bs.map(b => b[1])), y1 = Math.max(...bs.map(b => b[1] + b[3]));
    const r = Render.cover(p.ar, it.w, it.h, 0, 0, it.zoom || 1), ox = r.w - it.w, oy = r.h - it.h;
    if (ox > .01) it.px = clamp(((x0 + x1) / 2 * r.w - it.w / 2) / ox, 0, 1);
    if (oy > .01) it.py = clamp(((y0 + y1) / 2 * r.h - it.h * .42) / oy, 0, 1);
  }

  /* ---------- choosing the people ---------- */
  async function learn(images) {   // every clear face in these pictures becomes a wanted person
    await ready(); let add = 0, none = 0;
    for (const im of images) {
      const fs = (await faces(im.img)).sort((a, b) => b.b[2] * b.b[3] - a.b[2] * a.b[3]).slice(0, 12); if (!fs.length) none++;
      for (const f of fs) {
        if (S.people.some(q => dist(q.d, f.d) < .42)) continue;
        const W = im.img.naturalWidth || im.img.width, H = im.img.naturalHeight || im.img.height, s = Math.max(f.b[2] * W, f.b[3] * H) * 1.35, cx = (f.b[0] + f.b[2] / 2) * W, cy = (f.b[1] + f.b[3] / 2) * H, c = Render.canvas(88, 88);
        c.getContext('2d').drawImage(im.img, cx - s / 2, cy - s / 2, s, s, 0, 0, 88, 88); S.people.push({ id: uid(), d: f.d, pic: c.toDataURL('image/jpeg', .8) }); add++;
      }
    }
    S.peopleOn = true; ver++; await scan(livePhotos().map(p => p.id)); Project.dirty();
    const n = livePhotos().filter(p => found(p).length).length;
    if (!S.people.length) throw Object.assign(new Error(L('Aa photo-alli mukha kaaNalilla. Mukha clear iro photo haaki.', 'No face found in that photo. Use one where the face is clear.')), { soft: true });
    const ch = S.spreads.length ? applySheets() : 0;
    return L(`${S.people.length} jana · ${n} photos-alli sikkidaare` + (ch ? ` · ${ch} sheets-alli dodda maadide` : ''), `${S.people.length} people · found in ${n} photos` + (ch ? ` · highlighted on ${ch} sheets` : ''));
  }
  async function fromPhotos(ids) { const im = []; for (const id of ids) im.push({ img: await Render.loadImage(S.photos[id].thumb) }); return learn(im); }
  async function fromFiles(files) { const im = []; for (const f of files) { const b = await createImageBitmap(f), k = Math.min(1, 1200 / Math.max(b.width, b.height)), c = Render.canvas(b.width * k, b.height * k); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); b.close(); im.push({ img: c }); } return learn(im); }
  /* sheets that are already made: the wanted photo moves to the big clear place; a sheet without one gets another design */
  function applySheets() {
    let n = 0; snap(true);
    for (const sp of S.spreads) {
      if (DESIGNS[sp.design] && DESIGNS[sp.design].exact) { build(sp); n++; continue; }
      const ps = sp.items.filter(i => i.kind === 'photo' && i.photo != null), h = hero(ps.map(i => i.photo)); if (h == null || sp.hero != null || ps.length < 2) { if (h != null && ps.length === 1) { crop(ps[0]); } continue; }
      const { W, H } = S.size, norm = sp.items.map(i => ({ kind: i.kind, opacity: i.opacity, nx: i.x / W, ny: i.y / H, nw: i.w / W, nh: i.h / H })), hp = Sheets.heroPlace(norm), big = hp && sp.items[norm.indexOf(hp.i)], next = Math.max(...ps.filter(i => i !== big).map(i => i.w * i.h));
      if (big && big.w * big.h > next * 1.35 && big.photo != null) {
        const from = ps.find(i => i.photo === h); if (from !== big) { from.photo = big.photo; big.photo = h; for (const i of [from, big]) { i.px = .5; i.py = .4; i.zoom = 1; crop(i); } } else crop(big);
      } else if (sp.design !== 'pages' && freeIds(sp).length > 1) { Sheets.auto(sp, freeIds(sp), S.spreads.indexOf(sp)); build(sp); }
      n++;
    }
    return n;
  }
  const touch = () => { ver++; Project.dirty(); };
  function enable(on) { S.peopleOn = on; touch(); }

  /* ---------- box in the Photos tab ---------- */
  function panel() {
    const n = livePhotos().filter(p => score(p) > 0).length;
    return `<details class="card" id="peopleBox"${S.people.length || S.pick.size || panel.open ? ' open' : ''}><summary><b>${L('Highlight people', 'Highlight people')}</b>${S.people.length ? ` <span class="tag">${S.people.length}</span>` : ''}</summary>
      <p class="hint">${L('Obbara photo athava family photo kodi — ella sheets-alli avara photo dodda jaaga-ge barutte.', 'Give a photo of one person or the family. Their photos get the big place on every sheet.')}</p>
      ${S.people.length ? `<div class="facerow">${S.people.map(q => `<span class="face" style="background-image:url(${q.pic})"><button data-face="${q.id}" title="${L('Tegi', 'Remove')}">×</button></span>`).join('')}</div>` : ''}
      <div class="btnrow"><button id="ppAdd">+ ${L('Photo haaki', 'Add photo')}</button>${S.pick.size ? `<button id="ppPick">${L(`✓ ${S.pick.size} photos-inda`, `From ✓ ${S.pick.size} photos`)}</button>` : ''}${S.people.length ? `<button id="ppOn">${active() ? L('Off maadi', 'Turn off') : L('On maadi', 'Turn on')}</button>` : ''}</div>
      ${n ? `<div class="btnrow"><span class="muted">${L(`${n} photos sikkide`, `${n} photos found`)}</span><button class="small" id="ppSel">${L('Avanna select maadi', 'Select them')}</button>${S.spreads.length ? `<button class="small" id="ppGo">${L('Ella sheets-ge haaki', 'Apply to all sheets')}</button>` : ''}</div>` : ''}</details>`;
  }
  async function busy(f) { try { toast(await f(), 5000, S.spreads.length > 0); } catch (e) { if (!e.soft) console.error(e); toast(e.soft ? e.message : L('Mukha huDukokke aaglilla: ', 'Could not look for faces: ') + e.message, 6000); } renderAll(); }
  function bind(body) {
    const b = q => body.querySelector(q); if (!b('#peopleBox')) return;
    b('#peopleBox').ontoggle = e => { panel.open = e.target.open; };
    b('#ppAdd').onclick = () => $('#filePeople').click();
    if (b('#ppPick')) b('#ppPick').onclick = () => { const ids = [...S.pick]; S.pick.clear(); busy(() => fromPhotos(ids)); };
    if (b('#ppOn')) b('#ppOn').onclick = () => { enable(!active()); renderAll(); };
    if (b('#ppSel')) b('#ppSel').onclick = () => { S.pick = new Set(livePhotos().filter(p => score(p) > 0).map(p => p.id)); renderTab(); renderProps(); };
    if (b('#ppGo')) b('#ppGo').onclick = () => { const n = applySheets(); renderAll(); toast(L(`${n} sheets-alli highlight aaythu`, `Highlighted on ${n} sheets`), 5000, true); };
    body.querySelectorAll('[data-face]').forEach(x => x.onclick = () => { S.people = S.people.filter(q => q.id !== x.dataset.face); touch(); renderAll(); });
  }
  function init() { $('#filePeople').onchange = e => { const f = [...e.target.files]; e.target.value = ''; if (f.length) busy(() => fromFiles(f)); }; }
  return { scan, look, score, hero, crop, found, any, active, enable, touch, fromPhotos, fromFiles, applySheets, panel, bind, init, get ver() { return ver; } };
})();
