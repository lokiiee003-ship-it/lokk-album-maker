/* Design assistant: the message box. Understands requests for ready sheets, several design choices, a highlighted photo
   and a whole album in N sheets. Everything runs in this browser, no AI service. What it does not know goes to runCommand. */
const Assist = (() => {
  let st = null;   // choices on show: { ids, hero, side, list, at, n, sid, on }
  const NUM = { ondu: 1, one: 1, eradu: 2, two: 2, mooru: 3, muru: 3, three: 3, naalku: 4, nalku: 4, four: 4, aidu: 5, five: 5, aaru: 6, aru: 6, six: 6, elu: 7, yelu: 7, seven: 7, entu: 8, eight: 8,
    ombattu: 9, nine: 9, hattu: 10, ten: 10, hanneradu: 12, hadinaidu: 15, ippattu: 20, twenty: 20, aivattu: 50, fifty: 50, nooru: 100, nuru: 100, hundred: 100,
    'ಒಂದು': 1, 'ಎರಡು': 2, 'ಮೂರು': 3, 'ನಾಲ್ಕು': 4, 'ಐದು': 5, 'ಆರು': 6, 'ಏಳು': 7, 'ಎಂಟು': 8, 'ಒಂಬತ್ತು': 9, 'ಹತ್ತು': 10, 'ನೂರು': 100 };
  const PIC = '(?:photos?|fotos?|pics?|images?|img|ಫೋಟೋ\\S*|ಚಿತ್ರ\\S*)', SHEET = '(?:sheets?|sheat|pages?|spreads?|ಶೀಟ್\\S*)', ANY = '(?:diff?e?rent|bere|designs?|desings?|options?|layouts?|ಡಿಸೈನ್\\S*)';

  /* words -> what is wanted */
  function parse(raw) {
    let t = ' ' + raw.toLowerCase().replace(/[“”"'‘’,.!?()]/g, ' ').replace(/\s+/g, ' ') + ' ';
    t = t.replace(/(\d)(?=[a-z\u0C80-\u0CFF])/g, '$1 ');
    const after = new RegExp(`^(${PIC}|${SHEET}|${ANY}|to|ne|neya)$`);
    t = t.split(' ').map((w, i, a) => NUM[w] && after.test(a[i + 1] || '') ? NUM[w] : w).join(' ');
    const has = re => re.test(t), num = re => { const m = t.match(re); return m ? +m[1] : null; };
    const rng = t.match(new RegExp(`(\\d+) ?(?:to|-|–|rinda|athava|or) ?(\\d+) (?:${SHEET} )?(?:${ANY}|${SHEET})`));
    const r = { pics: num(new RegExp(`(\\d+) ${PIC}`)),
      sheets: num(new RegExp(`(\\d+) (?:hosa |new |album |bere |different |diffrent |empty )?${SHEET}`)),
      ord: num(/(\d+) (?:ne|neya|nd|rd|st|th|ನೇ) /),
      choices: rng ? +rng[2] : num(new RegExp(`(\\d+) (?:${SHEET} )?${ANY}`)),
      side: has(/\bleft\b|edag|edak|ಎಡ/) ? 'L' : has(/\bright\b|balag|balak|ಬಲ/) ? 'R' : null,
      hl: has(/high ?l(?:ight|aight)|hilight|hilite|dodda|dod+u|\bbig|focus|mukhya|main (?:photo|pic)|ಹೈಲೈಟ್|ದೊಡ್ಡ/),
      other: has(/diff?e?rent|bere bere|(?:bere|innondu|other|more|matte) (?:\S+ )?(?:designs?|desings?|sheets?|options?)|options?|torsu|torisu|thorsu|ತೋರಿಸು/),
      sheetw: has(new RegExp(` ${SHEET} |designs? |desings? |layouts? `)), make: has(/ready|ma+d[iu]|create|make|beku|bekku|kodu|haku|ಮಾಡು|ಬೇಕು|ಕೊಡು/),
      all: has(/ [ye]*lla |\bella\b|\byalla\b|\ball\b|total|poora|pura album|\balbum\b|ಎಲ್ಲ/), mix: has(/\bmix|shuffle|kalasi/), shuffle: has(/shuffle|kalasi/),
      per: has(/prati|per sheet|each|ond?ondu sheet|ಪ್ರತಿ/), cur: has(/\bee sheet|this sheet|current|ಈ ಶೀಟ್/) };
    r.old = has(/background|\bbg\b|hinde|swap|exchange|colou?r|banna|ಬಣ್ಣ|\btext\b|title|hesaru|polaroid|circle|round|arch|\bline\b|\brow\b|panel|\bgrid\b|\bbox\b|no cut/) ||
      (has(/remove|tegi|tegedu|delete|clear|khaali|khali|empty/) && !r.hl);
    return r;
  }

  const unused = () => { const u = usedCounts(); return sortedIds(albumPhotos().filter(p => !u.has(p.id)).map(p => p.id)); };
  /* photos a request works on: ✓ chosen, else not used yet, else this sheet's, else from the start of the album */
  function source(n) {
    const pick = [...S.pick].filter(id => !S.photos[id].removed);
    if (pick.length && (!n || n <= pick.length)) return { ids: n ? pick.slice(0, n) : pick, from: '✓ maadida photos' };
    const sp = curSp(), un = unused(), seen = new Set(), out = [];
    const take = l => l.forEach(id => { if (out.length < n && !seen.has(id)) { seen.add(id); out.push(id); } });
    const from = pick.length ? `✓ maadida ${pick.length} + bere photos` : un.length >= n ? 'innu use aagada photos' : 'album photos';
    take(pick); take(un); if (sp) take(freeIds(sp));
    take(sortedIds(albumPhotos().map(p => p.id))); take(sortedIds(livePhotos().map(p => p.id)));
    return { ids: out, from };
  }

  /* ---------- the choices strip ---------- */
  function choices(ids, o = {}) {
    const list = Sheets.cands(ids, { hero: o.hero, side: o.side }).map(c => ({ label: (c.t.pack ? '📖 ' : 'PSD: ') + c.t.name + (c.adapt ? ' · edit' : ''), fill: sp => { Sheets.set(sp, c.t, c.adapt); build(sp); } }));
    if (o.hero != null && ids.length > 1) {   // plain sheets: the big photo alone on one page, the rest on the other
      const rest = ids.filter(x => x !== o.hero);
      const page = side => ({ label: `${side === 'L' ? 'Left' : 'Right'} page dodda photo`, fill: sp => { sp.pages = {}; sp.design = 'pages'; placePage(sp, side, [o.hero], 'box'); placePage(sp, side === 'L' ? 'R' : 'L', rest, 'grid'); } });
      list.splice(Math.min(list.length, o.side ? 3 : 4), 0, ...(o.side ? [o.side] : ['L', 'R']).map(page));
    }
    return list;
  }
  const blank = (ids, hero) => ({ sid: uid(), ids: [...ids], design: 'blank', v: 0, accent: autoAccent(ids), bg: '#ffffff', items: [], ...(hero != null ? { hero } : {}) });
  function show(ids, o) {
    const list = choices(ids, o); if (!list.length) { hide(); return false; }
    st = { ids, hero: o.hero, list, at: 0, n: Math.max(2, Math.min(8, o.n || 5)), sid: o.sid || null, on: -1 };
    draw(); return true;
  }
  function hide() { st = null; const el = $('#choices'); el.hidden = true; el.innerHTML = ''; }
  function draw() {
    const el = $('#choices'), L = st.list;
    el.innerHTML = L.slice(st.at, st.at + st.n).map((c, k) => {
      const sp = blank(st.ids, st.hero); sp.sid = 'as' + k + '_' + sp.sid; c.fill(sp);
      return `<button type="button" class="cho${st.on === st.at + k ? ' on' : ''}" data-cho="${st.at + k}"><span class="ipv" style="aspect-ratio:${S.size.W}/${S.size.H}">${Render.svgSpread(sp, S.size.W, S.size.H)}</span><span>${st.at + k + 1}. ${c.label}</span></button>`;
    }).join('') + `<span class="chob">${L.length > st.n ? `<button type="button" data-chom="1">Bere ${st.n} ▶</button>` : ''}<button type="button" data-chox="1">✕ Close</button></span>`;
    el.hidden = false;
  }
  const say = html => { $('#cmdOut').innerHTML = html; };
  /* first click makes the sheet, the next clicks change the design of that same sheet */
  function choose(k) {
    const c = st.list[k]; let sp = st.sid && spBySid(st.sid); snap(true);
    if (!sp) {
      sp = blank(st.ids, st.hero); const cur = curSp();
      S.spreads.splice(cur ? S.spreads.indexOf(cur) + 1 : 0, 0, sp); st.sid = sp.sid; S.pick.clear();
    }
    if (st.hero != null) sp.hero = st.hero; else delete sp.hero;
    const mine = sp.items.filter(i => i.user && i.kind === 'photo' && i.photo != null).map(i => i.photo);   // photos in layouts you added stay
    sp.ids = [...new Set([...st.ids, ...mine])]; sp.v = 0; delete sp.pages;
    c.fill(sp); st.on = k; S.cur = sp.sid; S.sel = null; S.multi = []; S.crop = false;
    renderAll(); draw();
    const el = main.querySelector(`.sheet[data-sid="${sp.sid}"]`); if (el) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    const no = S.spreads.indexOf(sp) + 1;
    say(`Sheet ${no}-alli "${c.label}" haakide. Bere design click maadidre ade sheet badalagutte.`);
    toast(`Sheet ${no} ready`, 4500, true);
  }

  /* ---------- requests ---------- */
  function designs(q) {
    let ids, from, sid = null; const sp = curSp();
    if ((q.cur || (!q.pics && !S.pick.size)) && sp && freeIds(sp).length) { ids = freeIds(sp); from = `sheet ${S.spreads.indexOf(sp) + 1}-na photos`; sid = sp.sid; }
    else if (q.pics || S.pick.size) ({ ids, from } = source(q.pics));
    else return 'Yeshtu photos? Udaharane "7 pic sheet ready madu", athava photos ✓ maadi.';
    if (!ids.length) return 'Modalu photos upload maadi.';
    const hero = q.hl ? (q.ord ? ids[q.ord - 1] ?? ids[0] : ids[0]) : undefined, n = q.choices || (q.other && q.sheets > 1 ? q.sheets : 5);
    if (!show(ids, { hero, side: q.side, n, sid })) return `${ids.length} photo-ge design sigalilla.`;
    const few = q.pics && !sid && ids.length < q.pics ? ` (${q.pics} keLidri, ${ids.length} photo matra ide)` : '';
    return `${ids.length} photo-ge ${Math.min(st.n, st.list.length)} designs keLage ide — bekaadudanna click maadi.${few} <span class="muted">Photos: ${from}${hero != null ? ` · dodda photo: ${S.photos[hero].name.replace(/</g, '&lt;')}` : ''}</span>`;
  }
  function highlight(id, side, n) {
    const sp = curSp(); if (!sp) return 'Modalu photos upload maadi.';
    const ids = freeIds(sp);
    if (!ids.includes(id)) return 'Ee photo layout olage ide — corner eLedu doddadu maadi.';
    if (ids.length < 2) return 'Ee sheet-alli onde photo ide. Innu photos add maadidre ondanna dodda maadbahudu.';
    show(ids, { hero: id, side, n: n || 5, sid: sp.sid }); choose(0);
    return `Photo dodda maadide${side ? ` (${side === 'L' ? 'left' : 'right'} side)` : ''}. Innu ${Math.min(st.n, st.list.length) - 1} designs keLage ide, bekaadudanna click maadi.`;
  }
  function doHighlight(q) {
    const sp = curSp(), it = selItem(); if (!sp) return S.pick.size > 1 ? designs(q) : 'Modalu photos upload maadi.';
    const ids = freeIds(sp), pick = [...S.pick], on = it && it.kind === 'photo' && it.photo != null ? it.photo : null;
    if (pick.length > 1 && on == null) return designs(q);
    const id = q.ord ? ids[q.ord - 1] : on != null ? on : pick.length === 1 && ids.includes(pick[0]) ? pick[0] : null;
    if (id != null) return highlight(id, q.side, q.choices);
    S.hlWait = { side: q.side, n: q.choices };
    return '👆 Yaava photo dodda aagbeku? Sheet mele aa photo-na click maadi.';
  }
  /* a photo was clicked on a sheet while the assistant was asking for it */
  function picked(id) { const w = S.hlWait; S.hlWait = null; say(highlight(id, w.side, w.n)); }
  function album(q) {
    const pick = [...S.pick].filter(id => !S.photos[id].removed);
    let ids = sortedIds(pick.length ? pick : albumPhotos().map(p => p.id)); if (!ids.length) return 'Modalu photos upload maadi.';
    const have = ids.length; if (!q.per && q.pics && q.pics < have) ids = ids.slice(0, q.pics);
    const N = q.per && q.pics ? Math.ceil(ids.length / q.pics) : q.sheets || Math.ceil(ids.length / 6);
    if (q.shuffle) for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
    hide();
    S.pick.clear(); const made = makeAlbumN(N, { ids, add: pick.length > 0 });
    return `${ids.length} photos → ${made} sheets ready, nimma designs-inda.${!q.per && q.pics > have ? ` (${q.pics} keLidri, ${have} photo ide)` : ''} Bekaadudanna change maadi, aamele Elements / Text haaki.`;
  }
  /* what kind of request it is; null = the older commands handle it */
  function kind(raw) {
    const q = parse(raw), choicey = q.other || q.choices > 1;
    if (q.old || /["“].+["”]/.test(raw)) return [null, q];
    if (q.hl && !(q.pics > 1 && q.sheetw)) return ['hl', q];
    if ((q.sheets > 1 && (!choicey || q.pics > 12 || q.all || q.mix)) || (q.per && q.pics && q.sheetw) || (q.mix && (q.all || q.pics > 12)) || (q.pics > 14 && q.sheetw)) return ['album', q];
    if (q.side && !q.hl) return [null, q];
    if ((q.pics > 1 && (q.sheetw || q.other)) || (choicey && !q.pics) || (S.pick.size && q.sheetw && q.make)) return ['designs', q];
    return [null, q];
  }
  function run(raw) {
    S.hlWait = null;
    const [k, q] = kind(raw);
    return k === 'hl' ? doHighlight(q) : k === 'album' ? album(q) : k === 'designs' ? designs(q) : null;
  }
  function init() {
    $('#choices').onclick = e => {
      const b = e.target.closest('button'); if (!b || !st) return;
      if (b.dataset.cho != null) choose(+b.dataset.cho);
      else if (b.dataset.chom) { st.at = st.at + st.n >= st.list.length ? 0 : st.at + st.n; draw(); $('#choices').scrollLeft = 0; }
      else hide();
    };
  }
  return { run, kind, picked, hide, init };
})();
