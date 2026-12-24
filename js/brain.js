/* The understanding part of the assistant. A language model reads the message and answers with actions (js/actions.js).
   Two choices: Google Gemini with the user's own key, or Ollama on this computer. Without either, the built-in word rules are used.
   Only the message and a short description of the album are sent, never a photo. The key stays in this browser. */
const Brain = (() => {
  const KEY = 'lokk-ai' + Gate.suffix, OLL = 'http://127.0.0.1:11434';
  let cfg = {}; try { cfg = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { /* first run */ }
  const keep = () => localStorage.setItem(KEY, JSON.stringify(cfg));
  let talk = [];   // the last few messages, so "make it bigger" knows what "it" is
  const on = () => cfg.use === 'gemini' ? !!cfg.key : cfg.use === 'local' ? !!cfg.model : false;
  const label = () => cfg.use === 'gemini' && cfg.key ? 'Gemini' : cfg.use === 'local' && cfg.model ? cfg.model : L('Basic', 'Basic');

  /* ---------- what the model is told ---------- */
  function rules() {
    return `You are the design assistant inside "LOKK Album Maker", a tool for wedding and family photo albums. Work only on the album. Politely refuse anything else in one sentence.
Users write Kannada in English letters (Kanglish), Kannada script, or English, with many spelling mistakes. Work out what they mean and do it, like an experienced album designer sitting beside them.
Answer ONLY with JSON: {"reply": "<one short sentence>", "actions": [ ... ]}. Write "reply" in ${S.lang === 'en' ? 'simple English' : 'simple Kanglish (Kannada in English letters, the way the user writes)'}.
Use several actions when the message asks for several things, in order. If it is only a question, answer from ALBUM and give no actions. Ask a short question only when you really cannot tell what is wanted. Never say something is done unless there is an action for it.

NUMBERS: "place" = photo position on a sheet, counted from the left. "photo"/"photos" = number in the photo library. "sheet" = sheet number, "all", "last"; leave it out for the current sheet. "ee photo" / "this photo" = the selected one: leave out place and photo.

ACTIONS (give only the fields you need):
{"do":"choices","count":7,"designs":5,"highlight":2,"side":"left"} make a NEW sheet with that many photos: shows several designs to pick from. With "sheet":n or "sheet":"current" it shows other designs for that existing sheet. "photos":[3,4,9] or "selected" to name photos.
{"do":"album","sheets":10} or {"do":"album","per_sheet":6}: put photos into a whole album. Options: "count", "shuffle":true (only if asked to mix the order), "photos":"all|selected|unused|people", "keep":true keeps existing sheets.
{"do":"design","sheet":3,"which":"next|prev|random|premium|4x6"} (4x6 = premium sheet: one page with four 4x6 inch photo boxes, the other filled with the rest, no photo cut) or "name":"Sheet 12" or a basic design name (${Object.values(DESIGNS).filter(d => (d.basic || d.premium) && !d.hidden).map(d => d.name).join(', ')}): change the design of a sheet at once.
{"do":"highlight","place":2,"side":"left"} make one photo big.
{"do":"people","op":"apply|add|on|off"} highlight chosen people on all sheets; "add" learns the faces in the selected photos.
{"do":"star","photos":[5]} always give these photos the big place.
{"do":"select","photos":[1,2,3]} (or "all","none","unused","people"), "count":n
{"do":"add_photo","count":1,"into":"layout"} puts the next unused photo into the layout (decorated frame) or the sheet; name one with "photos":[12]. {"do":"remove_photo","place":3}, {"do":"replace_photo","place":2,"photo":15}, {"do":"swap_photos","places":[1,3]}, {"do":"swap_sides"}
{"do":"page","side":"left|right","count":3,"style":"box|grid|round|circle|arch|row|polaroid|panel|fit"} lay photos on one page of the sheet.
{"do":"photo_style","place":2 or "all","bw":true,"border":true,"border_color":"gold","shadow":true,"shape":"${Object.keys(Render.SHAPES).join('|')}","opacity":0.5,"fade":true,"blur":true,"zoom":"in|out","rotate":10,"resize":"bigger|smaller"}
{"do":"add_text","text":"Our Wedding","style":"${Object.keys(TEXT_PRESETS).join('|')}","position":"top|bottom|center with left|right","color":"gold","size":60}
{"do":"edit_text","text":"new words","color":"red","size":"bigger|smaller|60","style":"gold","font":"...","position":"top left","find":"old words"}, {"do":"remove_text","all":true}
{"do":"backdrop","style":"watercolour|leaves|boho|torn|shadow|marble|gold|pattern|dark|paper|photo","side":"left|right|full","strength":"very light|light|full","remove":true} a soft picture behind the whole sheet or one page (fits any album size).
{"do":"add_element","kind":"leaf|line"} a leaf / flower spray or a divider line, a new one each time; or {"do":"add_element","name":"${[...S.assets.values()].filter(a => a.builtin).map(a => a.name).join('|')}","position":"top right corner","color":"gold","size":"big|small"}
{"do":"add_layout","count":2} decorated photo frame group. {"do":"box_set","name":"${Frames.SETS.map(s => s[1]).join('|')}","side":"left|right|full"} a named set of photo boxes; or {"do":"box_set","count":"2|3|4|5|6|9","side":"left|right|full","style":"tall|wide|small|big|row|column","stroke":"#111111 or empty","space":true} plain photo boxes filling one page. {"do":"design","which":"premium"} a rich decorated design. {"do":"frame_size","width":"bigger|smaller|12","height":"bigger|smaller|10"} width or height of the selected layout / photo box alone (numbers = inches); {"do":"frame_size","fit":true} box takes the photo shape so nothing is cut. {"do":"background","color":"cream"}, {"do":"accent","color":"purple"}, {"do":"remove_background_photo"}
{"do":"item","op":"left|right|up|down|center|bigger|smaller|rotate|front|back|delete|duplicate|color","by":1,"color":"red"} for the selected item.
{"do":"new_sheet"}, {"do":"duplicate_sheet","sheet":2}, {"do":"delete_sheet","sheet":[3,4]}, {"do":"move_sheet","sheet":5,"to":1}, {"do":"go","sheet":4}
{"do":"size","value":"12x36"}, {"do":"quality","dpi":"300|400|600|auto"}, {"do":"export","format":"jpg|psd","sheet":"all"}, {"do":"save"}, {"do":"rename","name":"..."}
{"do":"undo","times":1}, {"do":"redo"}, {"do":"tab","name":"photos|designs|elements|text"}, {"do":"language","value":"english|kanglish"}
Colours: names or #rrggbb.

KANGLISH HELP: madu=do/make, haku=put, tegi/beda=remove, beku=want, torsu=show, doddu/dodda=big, chikka/sanna=small, bere=other/different, ella/yalla=all, ondu=1 eradu=2 mooru=3 naalku=4 aidu=5 aaru=6 elu=7 entu=8 ombattu=9 hattu=10, hesaru=name, mele=top/above, kelage=below, pakka/side=beside, hinde=behind/back, banna=colour, "N pic ero sheet"=a sheet holding N photos, "2 ne"=2nd, sheet-na/sheet ge=the sheet, mix madi=use all together, vaapas=undo.

EXAMPLES
"nange 7 pic ero sheet ondu ready madi kodu 5 different design torsu" -> {"reply":"7 photo-ge 5 designs torsta idini.","actions":[{"do":"choices","count":7,"designs":5}]}
"100 pic adhve yalla mix madi 10 sheets madu" -> {"reply":"Ella photos-inda 10 sheets maadta idini.","actions":[{"do":"album","sheets":10,"photos":"all"}]}
"2 ne sheet alli ramesh weds priya anta gold alli mele haku mate background cream madu" -> {"reply":"Text mattu background haakta idini.","actions":[{"do":"add_text","text":"Ramesh weds Priya","color":"gold","position":"top","sheet":2},{"do":"background","color":"cream","sheet":2}]}
"layout ge ondu pic add madu" -> {"reply":"Layout-ge ondu photo haakta idini.","actions":[{"do":"add_photo","count":1,"into":"layout"}]}
"ella sheets alli photos ge white border haku" -> {"reply":"Ella sheets-alli border haakta idini.","actions":[{"do":"photo_style","sheet":"all","place":"all","border":true,"border_color":"white"}]}
"ella photos black and white madu, ee photo bitu" -> style all photos, then set bw false on the selected one.`;
  }
  function album() {
    const sp = curSp(), it = selItem(), W = S.size.W, H = S.size.H, dn = d => { const t = S.templates.find(t => 'tpl:' + t.id === d); return t ? t.name : (DESIGNS[d] || {}).name || d; }, used = usedCounts();
    const o = { size: `${H}x${W} inch`, photos_in_library: livePhotos().length, unused_photos: livePhotos().filter(p => !used.has(p.id)).length, selected_photos: [...S.pick].map(Act.numOf).slice(0, 60), people_to_highlight: S.people.length, sheets: S.spreads.length,
      sheet_list: S.spreads.slice(0, 60).map((s, i) => `${i + 1}: ${dn(s.design)}, ${s.ids.length} photos`) };
    if (sp) o.current_sheet = { number: S.spreads.indexOf(sp) + 1, background: sp.bg, photos_left_to_right: Act.placed(sp).slice(0, 30).map((i, k) => `place ${k + 1}: ${i.photo == null ? 'empty' : 'photo ' + Act.numOf(i.photo)}, ${i.x + i.w / 2 < W / 2 ? 'left' : 'right'} page, ${Math.round(i.w * i.h / W / H * 100)}% of sheet${i.bw ? ', b&w' : ''}`), texts: sp.items.filter(i => i.kind === 'text').map(i => i.text.slice(0, 60)), elements: sp.items.filter(i => i.kind === 'art' && i.user).map(i => (S.assets.get(i.asset) || {}).name) };
    o.selected_item = it ? it.kind === 'photo' ? `photo at place ${sp ? Act.placed(sp).indexOf(it) + 1 : '?'}` : it.kind === 'text' ? `text "${it.text.slice(0, 60)}"` : it.kind : 'nothing';
    return JSON.stringify(o);
  }
  const parse = s => { s = String(s || '').replace(/<think>[\s\S]*?<\/think>/g, '').replace(/```(?:json)?/g, ''); const a = s.indexOf('{'), b = s.lastIndexOf('}'); if (a < 0) throw new Error('no JSON'); const o = JSON.parse(s.slice(a, b + 1)); return { reply: String(o.reply || '').slice(0, 400), actions: Array.isArray(o.actions) ? o.actions : o.actions ? [o.actions] : o.do ? [o] : [] }; };

  /* ---------- the two services ---------- */
  const G = 'https://generativelanguage.googleapis.com/v1beta/';
  async function gget(path, body, key = cfg.key) {
    const r = await fetch(G + path, { method: body ? 'POST' : 'GET', headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(45000) }), j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error((j.error && j.error.message) || 'HTTP ' + r.status), { status: r.status }); return j;
  }
  /* newest plain Flash model first, then Flash-Lite for when the first one is busy */
  async function gmodels(key) {
    const j = await gget('models?pageSize=200', null, key), m = (j.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent')).map(m => m.name.replace('models/', '')), v = n => parseFloat((n.match(/gemini-(\d+(?:\.\d+)?)/) || [])[1]) || 0, best = re => m.filter(n => re.test(n)).sort((a, b) => v(b) - v(a) || a.length - b.length)[0];
    const l = [best(/^gemini-[\d.]+-flash$/), best(/^gemini-[\d.]+-flash-lite$/), best(/^gemini-.*flash/)].filter(Boolean); if (!l.length) throw new Error(L('Ee key-ge model sigalilla', 'No model available for this key')); return [...new Set(l)];
  }
  async function gemini(sys, msgs) {
    if (!cfg.models || !cfg.models.length) { cfg.models = await gmodels(); keep(); }
    let err; for (const m of cfg.models) {
      try { const j = await gget(`models/${m}:generateContent`, { systemInstruction: { parts: [{ text: sys }] }, contents: msgs.map(x => ({ role: x.role === 'assistant' ? 'model' : 'user', parts: [{ text: x.content }] })), generationConfig: { temperature: .2, responseMimeType: 'application/json' } }); return (((j.candidates || [])[0] || {}).content || { parts: [] }).parts.filter(p => !p.thought).map(p => p.text || '').join(''); }
      catch (e) { err = e; if (e.status === 404) { cfg.models = null; keep(); } if (![404, 429, 500, 503].includes(e.status)) throw e; }
    }
    throw err;
  }
  async function local(sys, msgs) {
    const r = await fetch(OLL + '/api/chat', { method: 'POST', body: JSON.stringify({ model: cfg.model, stream: false, think: false, format: 'json', keep_alive: '30m', options: { temperature: .1, num_ctx: 8192 }, messages: [{ role: 'system', content: sys }, ...msgs] }), signal: AbortSignal.timeout(180000) });
    const j = await r.json(); if (!r.ok) throw new Error(j.error || 'HTTP ' + r.status); return j.message.content;
  }
  const localModels = async () => (await (await fetch(OLL + '/api/tags', { signal: AbortSignal.timeout(4000) })).json()).models.map(m => m.name).filter(n => !/embed/i.test(n));

  async function ask(text) {
    const msgs = [...talk, { role: 'user', content: `ALBUM ${album()}\n\nMESSAGE: ${text}` }], raw = await (cfg.use === 'gemini' ? gemini : local)(rules(), msgs), a = parse(raw);
    if (/(^|\s)(ella|yalla|yella|all|every)\s+(the\s+)?(sheet|page)|ಎಲ್ಲಾ?\s*ಶೀಟ್/i.test(text)) a.actions.forEach(x => { if (x.sheet == null && ['photo_style', 'add_text', 'edit_text', 'remove_text', 'add_element', 'background', 'accent', 'design'].includes(x.do)) x.sheet = 'all'; });
    talk = [...talk, { role: 'user', content: 'MESSAGE: ' + text }, { role: 'assistant', content: JSON.stringify(a) }].slice(-8); return a;
  }
  /* after the actions ran: remember what really happened */
  const note = s => { if (talk.length) talk[talk.length - 1].content += '\nRESULT: ' + s.slice(0, 300); };

  /* ---------- settings window ---------- */
  function settings() {
    const m = $('#modal'); let use = cfg.use || 'none';
    const draw = (msg = '') => {
      m.innerHTML = `<div class="box"><div class="head"><b>${L('Assistant settings', 'Assistant settings')}</b><span class="sp"></span><button data-s="close">✕</button></div>
        <p class="hint">${L('AI connect maadidre assistant nimma message-na poorti artha maaDkoLLutte. Photos yellu hogalla, message mattu sheet vivara matra hogutte.', 'With an AI connected, the assistant understands free messages. Photos are never sent, only your message and a short description of the sheets.')}</p>
        <div class="aiopts">
        <label class="aiopt${use === 'gemini' ? ' on' : ''}"><input type="radio" name="ai" value="gemini"${use === 'gemini' ? ' checked' : ''}> <span><b>Google Gemini</b> — ${L('best, website-alli kooda kelsa maadutte', 'best, also works on the website')}<br><span class="muted">${L('Nimma Google account-inda free key togondu illi haaki (dina limit ide).', 'Needs your own key from Google. The free level has daily limits, and Google may use free-level messages to improve its products.')} <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">${L('Key togoLLi', 'Get a key')}</a></span></span></label>
        ${use === 'gemini' ? `<div class="btnrow"><input type="password" id="aiKey" placeholder="${cfg.key ? L('Key save aagide (badalisokke hosa key haaki)', 'Key saved (paste a new one to change it)') : 'API key'}" autocomplete="off" style="flex:1">${cfg.key ? `<button data-s="forget" class="danger">${L('Key tegi', 'Remove key')}</button>` : ''}</div>` : ''}
        <label class="aiopt${use === 'local' ? ' on' : ''}"><input type="radio" name="ai" value="local"${use === 'local' ? ' checked' : ''}> <span><b>${L('Ee computer-alli iro AI (Ollama)', 'AI on this computer (Ollama)')}</b><br><span class="muted">${L('Free, internet beda. Nidhaana, artha maaDkoLLodu swalpa kammi.', 'Free and offline. Slower, and understands a little less.')}</span></span></label>
        ${use === 'local' ? '<div class="btnrow"><select id="aiModel" style="flex:1"><option>…</option></select></div>' : ''}
        <label class="aiopt${use === 'none' ? ' on' : ''}"><input type="radio" name="ai" value="none"${use === 'none' ? ' checked' : ''}> <span><b>Basic</b> — ${L('AI illade, gottiro padagaLu matra', 'no AI, only known words')}</span></label></div>
        <div class="btnrow ifoot"><span id="aiMsg" class="muted">${msg}</span><span class="sp"></span>${use === 'none' ? '<button class="primary" data-s="off">OK</button>' : `<button class="primary" data-s="ok">${L('Connect maadi', 'Connect')}</button>`}</div></div>`;
      m.querySelectorAll('[name=ai]').forEach(r => r.onchange = () => { use = r.value; draw(); });
      if (use === 'local') localModels().then(l => { const s = $('#aiModel'); if (s) s.innerHTML = l.map(n => `<option${n === cfg.model ? ' selected' : ''}>${n}</option>`).join(''); }).catch(() => { const e = $('#aiMsg'); if (e) e.textContent = L('Ollama sigalilla. Adanna start maadi.', 'Ollama was not found. Start it first.'); });
    };
    draw(); m.hidden = false; m.ondblclick = null;
    m.onclick = async e => {
      const b = e.target.closest('[data-s]'); if (!b) { if (e.target === m) m.hidden = true; return; }
      const s = b.dataset.s, say = t => { const x = $('#aiMsg'); if (x) x.textContent = t; };
      if (s === 'close') m.hidden = true;
      else if (s === 'off') { cfg.use = 'none'; keep(); m.hidden = true; badge(); }
      else if (s === 'forget') { delete cfg.key; delete cfg.models; if (cfg.use === 'gemini') cfg.use = 'none'; keep(); draw(L('Key tegede', 'Key removed')); badge(); }
      else if (s === 'ok') {
        b.disabled = true; say(L('Test aagta ide…', 'Testing…'));
        try {
          if (use === 'gemini') { const k = $('#aiKey').value.trim() || cfg.key; if (!k) throw new Error(L('Key haaki', 'Paste the key')); const ms = await gmodels(k); cfg = { ...cfg, use, key: k, models: ms }; }
          else { const n = $('#aiModel').value; if (!n || n === '…') throw new Error(L('Model sigalilla', 'No model found')); cfg = { ...cfg, use, model: n }; }
          keep(); talk = []; m.hidden = true; badge(); toast(L(`Assistant ready: ${label()}`, `Assistant ready: ${label()}`), 4000);
        } catch (err) { b.disabled = false; say(L('Aaglilla: ', 'Did not work: ') + err.message); }
      }
    };
  }
  function badge() { const b = $('#aiBtn'); b.textContent = 'AI: ' + label(); b.classList.toggle('live', on()); }
  return { on, ask, note, settings, badge, label, parse, use: c => { cfg = c; talk = []; }, reset: () => { talk = []; } };
})();
