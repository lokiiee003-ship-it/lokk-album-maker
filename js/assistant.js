/* The message box. With an AI connected (js/brain.js) every message is understood by it; otherwise the word rules below are used.
   Either way the result is a list of actions that js/actions.js carries out. */
const Assist = (() => {
  let st = null;   // designs on show: { ids, hero, list, at, n, sid, on }
  const NUM = { ondu: 1, one: 1, ond: 1, ondh: 1, ondhu: 1, vondu: 1, innondu: 1, ennondu: 1, another: 1, a: 1, erad: 2, yeradu: 2, eradu: 2, two: 2, mooru: 3, muru: 3, three: 3, naalku: 4, nalku: 4, four: 4, aidu: 5, five: 5, aaru: 6, aru: 6, six: 6, elu: 7, yelu: 7, seven: 7, entu: 8, eight: 8,
    ombattu: 9, nine: 9, hattu: 10, ten: 10, hanneradu: 12, hadinaidu: 15, ippattu: 20, twenty: 20, aivattu: 50, fifty: 50, nooru: 100, nuru: 100, hundred: 100,
    'ಒಂದು': 1, 'ಎರಡು': 2, 'ಮೂರು': 3, 'ನಾಲ್ಕು': 4, 'ಐದು': 5, 'ಆರು': 6, 'ಏಳು': 7, 'ಎಂಟು': 8, 'ಒಂಬತ್ತು': 9, 'ಹತ್ತು': 10, 'ನೂರು': 100 };
  const PIC = '(?:photos?|fotos?|pics?|images?|img|ಫೋಟೋ\\S*|ಚಿತ್ರ\\S*)', SHEET = '(?:sheets?|sheat|pages?|spreads?|ಶೀಟ್\\S*)', ANY = '(?:diff?e?rent|bere|designs?|desings?|options?|layouts?|ಡಿಸೈನ್\\S*)';

  /* words -> what is wanted */
  const norm = raw => {
    const t = (' ' + raw.toLowerCase().replace(/[“”"'‘’,!?()]|\.(?!\d)/g, ' ').replace(/\s+/g, ' ') + ' ').replace(/(\d)(?=[a-wyz\u0C80-\u0CFF])/g, '$1 '), after = new RegExp(`^(${PIC}|${SHEET}|${ANY}|to|ne|neya|box|boxes)$`);
    return t.split(' ').map((w, i, a) => NUM[w] && after.test(a[i + 1] || '') ? NUM[w] : w).join(' ');
  };
  function parse(raw) {
    const t = norm(raw), has = re => re.test(t), num = re => { const m = t.match(re); return m ? +m[1] : null; };
    const rng = t.match(new RegExp(`(\\d+) ?(?:to|-|–|rinda|athava|or) ?(\\d+) (?:${SHEET} )?(?:${ANY}|${SHEET})`));
    const r = { pics: num(new RegExp(`(\\d+) ${PIC}`)),
      sheets: num(new RegExp(`(\\d+) (?:hosa |new |album |bere |different |diffrent |empty )?${SHEET}`)),
      ord: num(new RegExp(`(\\d+) (?:ne|neya|nd|rd|st|th|ನೇ) (?!${SHEET})`)),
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
  /* what kind of sheet request it is; null = something else */
  function kind(raw) {
    const q = parse(raw), choicey = q.other || q.choices > 1;
    if (q.old || /["“].+["”]/.test(raw)) return [null, q];
    if (q.hl && !(q.pics > 1 && q.sheetw)) return ['hl', q];
    if ((q.sheets > 1 && (!choicey || q.pics > 12 || q.all || q.mix)) || (q.per && q.pics && q.sheetw) || (q.mix && (q.all || q.pics > 12)) || (q.pics > 14 && q.sheetw)) return ['album', q];
    if (q.side && !q.hl) return [null, q];
    if ((q.pics > 1 && (q.sheetw || q.other)) || (choicey && !q.pics) || (S.pick.size && q.sheetw && q.make)) return ['designs', q];
    return [null, q];
  }
  /* one part of a message -> action, or null when the words are not known */
  function clause(raw) {
    const t = norm(raw), has = re => re.test(t), one = re => { const m = t.match(re); return m ? +m[1] : undefined; }, ORD = '(?:ne|neya|nd|rd|st|th|ನೇ)';
    const all = has(/\b(?:ella|yalla|yella|all|every)\b[^,]{0,12}\b(?:sheets?|pages?)\b|ಎಲ್ಲ/), sn = one(new RegExp(`(\\d+) ?${ORD} ${SHEET}`)) ?? one(new RegExp(`${SHEET} (?:number |no )?(\\d+)(?! ?(?:photo|pic))`)), sheet = all ? 'all' : sn;
    const pl = one(new RegExp(`(\\d+) ?${ORD} ${PIC}`)) ?? one(new RegExp(`${PIC} (?:number |no )?(\\d+)`)), place = has(new RegExp(`(?:ella|yalla|all) ${PIC}`)) ? 'all' : pl;
    const colour = (raw.match(/#[0-9a-f]{6}\b/i) || [])[0] || Object.keys(COLW).find(c => t.includes(` ${c} `)), del = has(/\b(?:tegi|tegedu|tegibidu|delete|remove|beda|bedaa|clear)\b|ತೆಗೆ|ಬೇಡ/), put = has(/\b(?:haku|haaku|haki|haaki|hakki|add|bari|baredu|put|write|place)\b|ಹಾಕು|ಬರೆ/);
    const pos = [has(/\b(?:top|mele|melgade)\b|ಮೇಲೆ/) ? 'top' : has(/\b(?:bottom|kelage|kelgade)\b|ಕೆಳ/) ? 'bottom' : has(/\b(?:center|centre|middle|madhya|madhye)\b/) ? 'center' : '', has(/\bleft\b|edag|ಎಡ/) ? 'left' : has(/\bright\b|balag|ಬಲ/) ? 'right' : ''].join(' ').trim() || undefined, side = has(/\bleft\b|edag|ಎಡ/) ? 'left' : has(/\bright\b|balag|ಬಲ/) ? 'right' : undefined;
    if (has(/\bundo\b|\bvaapas (?:maadu|madu|togo)/)) return { do: 'undo', times: one(/undo (\d+)/) ?? one(/(\d+) (?:times|sala)/) }; if (has(/\bredo\b/)) return { do: 'redo' };
    if (has(/\b(?:jpg|jpeg|psd|download|export|print)\b/)) return { do: 'export', format: has(/psd/) ? 'psd' : 'jpg', sheet: has(/\bee sheet|this sheet|current/) ? 'current' : sheet ?? 'all' };
    if (has(/^ save\b|\bsave ma+d[iu]/)) return { do: 'save' };
    if (has(/\benglish\b/)) return { do: 'language', value: 'english' }; if (has(/\b(?:kanglish|tanglish)\b/)) return { do: 'language', value: 'kanglish' };
    if (has(/\b4 ?[x×*] ?6\b/) && !has(/box|place|jaaga/)) return { do: 'design', which: '4x6', sheet };   // premium sheets with four 4 x 6 boxes
    if (has(/back ?drops?|texture|watercolou?r|leaf shadow|marble|torn paper/) || (has(/background/) && has(/design|style|leaf|ele|hoovu|flower|paper/))) {
      const style = ['watercolour', 'leaf shadow', 'leaves', 'boho', 'torn', 'marble', 'gold', 'pattern', 'dark', 'paper', 'photo'].find(w => t.includes(w)) || (has(/\b(?:ele|hoovu|flower)\b/) ? 'leaves' : has(/nanna|nimma|my /) ? 'photo' : '');
      const strength = has(/tumba light|very light|innu light|innoo light/) ? 'very light' : has(/\blight\b|kammi|less/) ? 'light' : has(/\bfull\b|dark|jasti|strong/) ? 'full' : undefined;
      return { do: 'backdrop', remove: del || undefined, style: style === 'leaf shadow' ? 'shadow' : style || undefined, strength: del ? undefined : strength, side: side || undefined, sheet };
    }
    if (put && !del && has(/\b(?:ele|leaf|leaves|hoovu|huvu|flowers?|divider|line design)\b/) && !has(/background|backdrop/)) return { do: 'add_element', kind: has(/divider|line design/) ? 'line' : 'leaf', position: pos, sheet };
    const sz = t.match(/(\d+(?:\.\d+)?) ?[x×*] ?(\d+(?:\.\d+)?)/); if (sz) return { do: 'size', value: `${sz[1]}x${sz[2]}` };
    const nm = raw.match(/album(?:\s+ge)?\s+(?:hesaru|name)\s*(?:is|:|=)?\s*["“]?(.+?)["”]?(?:\s+(?:anta|idu|haku|haki|madu|kodu).*)?$/i); if (nm) return { do: 'rename', name: nm[1] };
    if (del && has(new RegExp(`${SHEET}`)) && !has(new RegExp(PIC)) && !has(/text|title|background|element/)) return { do: 'delete_sheet', sheet: sheet ?? 'current' };
    if (has(/^ (?:hosa|new|ondu hosa|add|make)(?: a| ondu)?(?: new| hosa| khaali| empty| blank)? ?sheets? (?:madu |maadu |add madu |beku |kodu )?$/)) return { do: 'new_sheet' };
    if (has(/duplicate|\bcopy\b/) && has(new RegExp(SHEET))) return { do: 'duplicate_sheet', sheet };
    const fs = !del && Frames.findSet(t); if (fs >= 0 && fs !== false) return { do: 'box_set', name: Frames.SETS[fs][1], side: has(/full sheet|whole|eradu side/) ? 'full' : side, sheet };
    const bx = one(/(\d) (?:\S+ )?box(?:es)?\b/);
    if (bx > 1 && !del) return { do: 'box_set', count: bx, side: has(/full sheet|whole|eradu side/) ? 'full' : side, style: [has(/chikk|sanna|small/) && 'small', has(/vertical|virtical|uddha|\btall/) && 'tall', has(/width|wedth|agala|\bwide/) && 'wide', has(/\bline\b|\brow\b/) && 'row', has(/column|kelage/) && 'column', has(/dod+|\bbig/) && 'big'].filter(Boolean).join(' ') || undefined, stroke: has(/stro?c?k|border|outline/) ? (has(/(?:without|no) (?:stro?c?k|border|outline)|(?:stro?c?ke?|border|outline) (?:illa|illade|beda)/) ? '' : colour || '#111111') : undefined, space: has(/space|gap/) ? !has(/(?:without|no) (?:space|gap)|(?:space|gap) (?:illa|illade|beda)/) : undefined, sheet };
    if (has(/premium|rich design|grand design/) && has(/design|desing|sheet|madu|maadu|beku|haku/) && !/\d/.test(t)) return { do: 'design', which: 'premium', sheet };
    const dn = has(/designs?|desings?|layouts?|theme|style/) && Object.values(DESIGNS).filter(d => !d.hidden && t.includes(` ${d.name.toLowerCase()} `)).sort((a, b) => b.name.length - a.name.length)[0];
    if (dn) return { do: 'design', name: dn.name, sheet };
    const q = raw.match(/["“'‘](.+?)["”'’]/), tw = has(/\btext\b|\btitle\b|baravu|baraha|\bhesaru\b|\bname\b|ಹೆಸರು|ಬರಹ|\bbari\b|\bwrite\b/);
    if (tw && del) return { do: 'remove_text', all: has(/ella|yalla|all/) || !selItem(), sheet };
    if (tw && has(/\b(?:dodda|doddadu|dodd|bigger|chikka|chikkadu|sanna|smaller|change|badal|banna|colou?r)\S*/) && !q) return { do: 'edit_text', color: colour, size: has(/dodd|bigger/) ? 'bigger' : has(/chikk|sanna|smaller/) ? 'smaller' : undefined, position: pos, sheet };
    if (tw || (q && put)) {
      const text = q ? q[1] : raw.replace(new RegExp(`\\b(?:\\d+\\s*(?:ne|nd|rd|st|th)\\s*)?(?:ee|this)?\\s*sheets?(?:\\s*\\d+)?(?:\\s*(?:ge|alli|na|mele))?\\b`, 'gi'), ' ').replace(/\b(?:text|title|hesaru|name|baravu|baraha|bari|baredu|write|haku|haaku|haki|haaki|add|put|madu|maadu|madi|maadi|kodu|beku|anta|antha|ondu|ee|top|bottom|left|right|center|centre|middle|mele|kelage|side|alli|ge|colou?r|banna|on|the|ella|yalla|all|sheets?)\b/gi, ' ').replace(colour && !/#/.test(colour) ? new RegExp(`\\b${colour}\\b`, 'i') : /$^/, ' ').replace(/\s+/g, ' ').trim();
      return { do: 'add_text', text, color: colour, position: pos, sheet };
    }
    const el = [...S.assets.values()].filter(a => a.builtin || a.group === 'element').find(a => a.name.length > 2 && t.includes(` ${a.name.toLowerCase().replace(/\.\w+$/, '')}`)) || (has(/\b(?:flower|hoovu|huvu)\b/) && { name: 'Lotus' });
    if (el && !del) return { do: 'add_element', name: el.name, position: pos, color: colour, sheet };
    if (has(/background|\bbg\b|hinde|ಹಿನ್ನೆಲೆ/) && colour && !has(/panel|block/)) return { do: 'background', color: colour, sheet }; if (has(/background|\bbg\b|hinde/)) return null;
    if (has(/swap|exchange|adla ?badli/)) { const m = t.match(/(\d+)\D+(\d+)/); if (m) return { do: 'swap_photos', places: [+m[1], +m[2]], sheet: sn && !new RegExp(`\\b${sn}\\b`).test(m[0]) ? sn : undefined }; return side || has(/side|page/) ? { do: 'swap_sides', sheet } : { do: 'swap_photos', sheet }; }
    const ps = { do: 'photo_style', place, sheet }; let hit = false; const yes = !del, set = (k, v) => { ps[k] = v; hit = true; };
    if (has(/black ?(?:and|&|n|mattu)? ?white|\bb ?(?:&|and|n)? ?w\b|\bbw\b|kappu biLi|kappu bili/i)) set('bw', yes); else if (has(/\bcolou?r (?:photo|pic)|normal colou?r/)) set('bw', false);
    if (has(/\bborder|\bframe\b|anchu/)) { set('border', yes); if (colour && yes) ps.border_color = colour; } if (has(/shadow|neraLu|neralu/i)) set('shadow', yes); if (has(/\bblur/)) set('blur', yes); if (has(/\bfade|mabbu|\blight madu/)) set('fade', yes);
    const rot = one(/(?:rotate|tirugisu|tilt) ?(-?\d+)/) ?? (has(/rotate|tirugisu|\btilt\b/) ? 8 : undefined); if (rot != null) set('rotate', rot);
    if (!side && !one(/(\d+) (?:pic|photo)/)) { const sh = has(/circle|gol |vrutta/) ? 'circle' : has(/\barch\b|kamaan/) ? 'arch' : has(/\bround/) ? 'round' : has(/square|chouka/) ? 'rect' : null; if (sh && (place != null || selItem())) set('shape', sh); }
    if (hit) return ps;
    if (has(/\bselect\b/)) { const m = t.match(/(\d+) ?(?:to|-|rinda|inda) ?(\d+)/), n = t.match(/\d+/g); return { do: 'select', photos: m ? Array.from({ length: Math.min(500, Math.max(0, m[2] - m[1] + 1)) }, (_, i) => +m[1] + i) : has(/unused|use aagada/) ? 'unused' : del || has(/clear|cancel/) ? 'none' : n && !has(/\d+ (?:pic|photo)s?\b/) ? n.map(Number) : 'all', count: !m && n && has(/\d+ (?:pic|photo)s?\b/) ? +n[0] : undefined }; }
    const dim = has(/\bwid(?:th|e)\b|agala|ಅಗಲ/) ? 'width' : has(/\bhe?ig?h?t\b|ettara|yettara|uddha|ಎತ್ತರ/) ? 'height' : null, less = has(/chikk|sanna|kammi|kadime|small|less|reduce|decrease/), lots = has(/dod+|jast|jaasti|hech|bigger|more|increase|big/), inch = one(/(\d+(?:\.\d+)?) ?(?:in|inch|inches)\b/);
    if (dim && (less || lots || inch)) return { do: 'frame_size', [dim]: inch ?? (less ? 'smaller' : 'bigger'), place, sheet };
    if (has(/(?:cut|crop) (?:beda|aag|ag|illa)|no (?:cut|crop)|fit (?:to )?(?:photo|pic)/) && !side) return { do: 'frame_size', fit: true, place, sheet };
    if (put && has(new RegExp(PIC)) && !side && !del && !has(/hosa|\bnew\b|ready|diff?e?rent|\bbere\b|designs?|desings?|sheets|\bmix|high ?l|dodda|create|\bwith\b/)) {   // "layout ge ondu pic add madu"
      const n = one(new RegExp(`(\\d+) ${PIC}`)); return { do: 'add_photo', photos: typeof place === 'number' ? [place] : undefined, count: n, into: has(/layouts?|\bframe|\bbox/) ? 'layout' : undefined, sheet };
    }
    if (del && (place != null || has(new RegExp(PIC)))) return { do: 'remove_photo', place: place === 'all' ? undefined : place, sheet };
    if (del && selItem()) return { do: 'item', op: 'delete' };
    if (has(/people|family highlight|avara?na? highlight|highlight people/)) return { do: 'people', op: has(/\boff\b|beda/) ? 'off' : S.pick.size ? 'add' : 'apply' };
    const [k, r] = kind(raw), sd = r.side === 'L' ? 'left' : r.side === 'R' ? 'right' : undefined;
    if (k === 'hl') return S.pick.size > 1 && !(selItem() && selItem().photo != null) ? { do: 'choices', photos: 'selected', highlight: r.ord || true, side: sd } : { do: 'highlight', place: r.ord ?? (typeof place === 'number' ? place : undefined), side: sd, designs: r.choices || 5, sheet: sn };
    if (k === 'album') return { do: 'album', sheets: r.per ? undefined : r.sheets, per_sheet: r.per ? r.pics : undefined, count: r.per ? undefined : r.pics, shuffle: r.shuffle, photos: S.pick.size ? 'selected' : undefined };
    if (k === 'designs') return { do: 'choices', count: r.pics ?? undefined, designs: r.choices || (r.other && r.sheets > 1 ? r.sheets : 5), sheet: r.cur || (!r.pics && !S.pick.size) ? sn ?? 'current' : undefined, highlight: r.hl ? r.ord || true : undefined, side: sd };
    if (sn && has(/hogu|torsu|open|\bgo\b|show/)) return { do: 'go', sheet: sn };
    return null;
  }
  function words(raw) {
    const parts = raw.split(/\s*(?:[;\n]|,\s+|\b(?:mattu|mate|matthu|amele|aamele|nantara|then)\b)\s*/i).map(s => s.trim()).filter(Boolean);
    if (parts.length > 1 && !/["“]/.test(raw)) { const l = parts.map(clause); if (l.every(Boolean)) return l; }
    const a = clause(raw); return a ? [a] : null;
  }

  /* photos a request works on: ✓ chosen, else not used yet, else this sheet's, else from the start of the album */
  function source(n) {
    const pick = [...S.pick].filter(id => !S.photos[id].removed), sp = curSp(), used = usedCounts(), seen = new Set(), out = [], alb = sortedIds(albumPhotos().map(p => p.id));
    const take = l => l.forEach(id => { if (out.length < n && !seen.has(id)) { seen.add(id); out.push(id); } });
    take(pick); take(alb.filter(id => !used.has(id))); if (sp) take(freeIds(sp)); take(alb); take(sortedIds(livePhotos().map(p => p.id)));
    return { ids: out };
  }

  /* ---------- the designs strip ---------- */
  function choices(ids, o = {}) {
    const list = Sheets.cands(ids, { hero: o.hero, side: o.side }).map(c => ({ label: c.t.name + (c.adapt ? ' · edit' : ''), fill: sp => { Sheets.set(sp, c.t, c.adapt); build(sp); } }));
    if (!o.side) Basic.prem().filter(k => DESIGNS[k].exact).map(k => ({ k, r: Math.random() })).sort((a, b) => a.r - b.r).slice(0, 6).forEach(({ k }, i) => list.splice(Math.min(list.length, 1 + i * 2), 0, { label: '★ ' + DESIGNS[k].name, fill: sp => { sp.design = k; sp.v = 0; build(sp); } }));
    if (o.hero != null && ids.length > 1) {   // plain sheets: the big photo alone on one page, the rest on the other
      const rest = ids.filter(x => x !== o.hero);
      const page = side => ({ label: side === 'L' ? L('Left page dodda photo', 'Big photo on left page') : L('Right page dodda photo', 'Big photo on right page'), fill: sp => { sp.pages = {}; sp.design = 'pages'; placePage(sp, side, [o.hero], 'box'); placePage(sp, side === 'L' ? 'R' : 'L', rest, 'grid'); } });
      list.splice(Math.min(list.length, o.side ? 3 : 4), 0, ...(o.side ? [o.side] : ['L', 'R']).map(page));
    }
    return list;
  }
  const blank = (ids, hero) => ({ sid: uid(), ids: [...ids], design: 'blank', v: 0, accent: autoAccent(ids), bg: '#ffffff', items: [], ...(hero != null ? { hero } : {}) });
  function show(ids, o) {
    if (o.hero == null) { const h = People.hero(ids); if (h != null && ids.length > 1) o = { ...o, hero: h, soft: true }; }
    const list = choices(ids, o); if (!list.length) { hide(); return false; }
    st = { ids, hero: o.hero, list, at: 0, n: Math.max(2, Math.min(8, o.n || 5)), sid: o.sid || null, on: -1 };
    draw(); return true;
  }
  function hide() { st = null; const el = $('#choices'); el.hidden = true; el.innerHTML = ''; }
  function draw() {
    const el = $('#choices'), l = st.list;
    el.innerHTML = l.slice(st.at, st.at + st.n).map((c, k) => {
      const sp = blank(st.ids, st.hero); sp.sid = 'as' + k + '_' + sp.sid; c.fill(sp);
      return `<button type="button" class="cho${st.on === st.at + k ? ' on' : ''}" data-cho="${st.at + k}"><span class="ipv" style="aspect-ratio:${S.size.W}/${S.size.H}">${Render.svgSpread(sp, S.size.W, S.size.H)}</span><span>${st.at + k + 1}. ${c.label}</span></button>`;
    }).join('') + `<span class="chob">${l.length > st.n ? `<button type="button" data-chom="1">${L('Bere', 'More')} ▶</button>` : ''}<button type="button" data-chox="1">✕ ${L('Close', 'Close')}</button></span>`;
    el.hidden = false;
  }
  /* first click makes the sheet, the next clicks change the design of that same sheet */
  function choose(k, quiet) {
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
    if (!quiet) toast(L(`Sheet ${S.spreads.indexOf(sp) + 1} ready`, `Sheet ${S.spreads.indexOf(sp) + 1} ready`), 4500, true);
  }
  /* make one photo of the current sheet big; also shows the other designs that do it */
  function highlight(id, side, n) {
    const sp = curSp(), ids = freeIds(sp);
    if (!ids.includes(id)) throw Object.assign(new Error(L('Ee photo layout olage ide — corner eLedu doddadu maadi.', 'This photo is inside a layout — drag its corner to make it bigger.')), { soft: true });
    if (ids.length < 2) throw Object.assign(new Error(L('Ee sheet-alli onde photo ide.', 'There is only one photo on this sheet.')), { soft: true });
    show(ids, { hero: id, side, n, sid: sp.sid }); choose(0, true);
    return L('Aa photo dodda maadide. Bere designs keLage ide', 'Made that photo big. Other designs are below');
  }
  /* a photo was clicked on a sheet while the assistant was asking for it */
  function picked(id) { const w = S.hlWait; S.hlWait = null; try { say(highlight(id, w.side, w.n)); } catch (e) { say(e.message, 'bad'); } }

  /* ---------- conversation ---------- */
  const safe = s => String(s).replace(/&(?!lt;|amp;)/g, '&amp;').replace(/</g, '&lt;');
  function line(who, html, cls = '') { const o = $('#cmdOut'), d = document.createElement('div'); d.className = 'msg ' + who + (cls ? ' ' + cls : ''); d.innerHTML = html; o.append(d); while (o.children.length > 40) o.firstChild.remove(); o.scrollTop = o.scrollHeight; return d; }
  const say = (t, cls) => line('bot', safe(t), cls);
  const report = r => r.out.map(o => `<span class="${o.ok ? 'ok' : 'bad'}">${o.ok ? '✓' : '!'} ${safe(o.msg)}</span>`).join('');
  let busy = false;
  async function handle(raw) {
    if (busy) return; busy = true; S.hlWait = null; const f = $('#cmd'); f.classList.add('busy'); line('me', safe(raw));
    const w = line('bot', `<span class="dots">${Brain.on() ? L('Yochane maadta ide', 'Thinking') : '…'}</span>`); let r = null, reply = '', ai = false;
    try {
      const quick = /^\s*(undo|redo|save)\s*$/i.test(raw);
      if (Brain.on() && !quick) {
        try { const a = await Brain.ask(raw); ai = true; reply = a.reply; if (a.actions.length) { if (!a.actions.some(x => ['choices', 'highlight'].includes(x.do))) hide(); r = await Act.run(a.actions); Brain.note(r.out.map(o => (o.ok ? 'done: ' : 'failed: ') + o.msg).join('; '));
          const bad = r.out.filter(o => !o.ok); if (bad.length) { const b = await Brain.again(bad.map(o => o.msg).join('; ')).catch(() => null); if (b) { if (b.reply) reply = b.reply; if (b.actions.length) { const r2 = await Act.run(b.actions); r = { out: [...r.out.filter(o => o.ok), ...r2.out], changed: r.changed || r2.changed }; } } } } }
        catch (e) { console.warn('AI', e); toast(L('AI sigalilla, gottiro padagaLinda try maadta ide: ', 'AI did not answer, using the built-in rules: ') + e.message.slice(0, 120), 6000); }
      }
      if (!ai) {
        const l = words(raw);
        if (l) { if (!l.some(x => ['choices', 'highlight'].includes(x.do))) hide(); r = await Act.run(l); }
        else { hide(); reply = runCommand(raw); if (S.lang === 'en') reply = reply.split(' · ').map(Lang.tr).join(' · '); if (/^Artha aaglilla/.test(reply)) reply = L('Idu artha aaglilla. Udaharane: "7 pic sheet ready madu", "2 ne photo black and white madu", "sheet 3 ge text haku Our Wedding".', 'I did not understand that. Try: "make a sheet with 7 photos", "photo 2 black and white", "sheet 3 add text Our Wedding".') + (Brain.on() ? '' : L(' Gemini key haakidre yenu bekaadru heLabahudu.', ' With a Gemini key you can say it in any words.')); }
      }
      const good = r && r.out.some(o => o.ok); w.innerHTML = (reply && !(r && !good) ? safe(reply) : '') + (r ? `<span class="acts">${report(r)}</span>` : '') || L('Sari.', 'OK.');
      if (r && r.changed && good) { const b = document.createElement('button'); b.type = 'button'; b.className = 'small'; b.textContent = '↶ Undo'; b.onclick = () => { undoRedo(hist.undo, hist.redo); b.remove(); }; w.append(b); }
    } catch (e) { console.error(e); w.textContent = 'Error: ' + e.message; }
    busy = false; f.classList.remove('busy'); const o = $('#cmdOut'); o.scrollTop = o.scrollHeight;
  }
  /* the panel under the top bar: opens only when asked for */
  function open(on) { $('#cmd').hidden = !on; const b = $('#asBtn'); b.classList.toggle('on', on); b.setAttribute('aria-expanded', on); if (on) { Brain.box(!Brain.on()); $('#cmdIn').focus(); const o = $('#cmdOut'); o.scrollTop = o.scrollHeight; } else { S.hlWait = null; b.focus(); } }
  function init() {
    const f = $('#cmd'), inp = $('#cmdIn'), past = []; let at = 0;
    f.onsubmit = e => { e.preventDefault(); const v = inp.value.trim(); if (!v || busy) return; past.push(v); at = past.length; inp.value = ''; handle(v); };
    inp.onkeydown = e => { if (e.key === 'ArrowUp' && past.length) { at = Math.max(0, at - 1); inp.value = past[at]; e.preventDefault(); } if (e.key === 'ArrowDown' && past.length) { at = Math.min(past.length, at + 1); inp.value = past[at] || ''; } };
    $('#aiBtn').onclick = () => Brain.box($('#aiBox').hidden); Brain.badge();
    $('#asBtn').onclick = () => open($('#cmd').hidden); $('#asClose').onclick = () => open(false);
    f.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); open(false); } });
    $('#choices').onclick = e => {
      const b = e.target.closest('button'); if (!b || !st) return;
      if (b.dataset.cho != null) choose(+b.dataset.cho);
      else if (b.dataset.chom) { st.at = st.at + st.n >= st.list.length ? 0 : st.at + st.n; draw(); $('#choices').scrollLeft = 0; }
      else hide();
    };
  }
  return { handle, words, kind, picked, hide, show, source, highlight, init };
})();
