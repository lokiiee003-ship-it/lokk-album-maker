/* Premium sheets, set two (70): soft light backdrops, leaf and flower elements, a "creation" page with one hero photo
   and a title, and the other page with four 4 x 6 inch photo boxes (no borders, small gaps).
   Layout ▶ changes how the four boxes sit and which side they are on. Everything stays editable. */
/* a thin line in the shape of a photo, any size (used around hero photos) */
const outlineArt = it => {
  const k = it.w / it.h, key = it.ol.shape + '|' + it.ol.c + '|' + k.toFixed(2); outlineArt.c = outlineArt.c || new Map(); if (outlineArt.c.has(key)) return outlineArt.c.get(key);
  const h = 1000, w = Math.round(h * k), m = 8, d = Render.shapePath(it.ol.shape, w - 2 * m, h - 2 * m);
  const o = { id: 'ol', name: 'Line', w, h, url: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><path transform="translate(${m} ${m})" d="${d}" fill="none" stroke="${it.ol.c}" stroke-width="5"/></svg>`) };
  outlineArt.c.set(key, o); return o;
};
(() => {
  const R = (x, y, w, h) => ({ x, y, w, h }), grow = (b, d) => R(b.x - d, b.y - d, b.w + 2 * d, b.h + 2 * d);
  const deco = o => ({ id: uid(), kind: 'art', rot: 0, opacity: 1, tint: null, flip: false, fix: true, ...o });
  const block = (c, color, o = {}) => ({ id: uid(), kind: 'block', x: c.x, y: c.y, w: c.w, h: c.h, rot: 0, color, shape: 'rect', opacity: 1, fix: true, ...o });
  const photo = (c, id, o = {}) => ({ id: uid(), kind: 'photo', x: c.x, y: c.y, w: c.w, h: c.h, rot: 0, photo: id ?? null, px: .5, py: .4, zoom: 1, shape: c.shape || 'rect', border: 0, borderColor: '#ffffff', shadow: 0, bw: false, fade: 0, blur: 0, opacity: 1, ...o });
  /* the photo that suits a place best (or an empty place when none are left) */
  const take = (l, c) => { if (!l.length) return null; let b = 0, d = 1e9; l.forEach((p, j) => { const e = Math.abs(Math.log(c.w / c.h / p.ar)) + j * .01; if (e < d) { d = e; b = j; } }); return l.splice(b, 1)[0].id; };
  const grid = (n, b, g) => { const c = Math.ceil(Math.sqrt(n * b.w / b.h)), r = Math.ceil(n / c), w = (b.w - g * (c - 1)) / c, h = (b.h - g * (r - 1)) / r; return Array.from({ length: n }, (_, i) => R(b.x + (i % c) * (w + g), b.y + Math.floor(i / c) * (h + g), w, h)); };

  /* ---------- the page with four 4 x 6 boxes (inches; smaller only when the page is too small) ---------- */
  const FOUR = ['grid', 'row'];   // 2 x 2 like the reference first; Layout ▶ gives four upright in a line
  function four(kind, p, H) {
    const g = .2, sz = { grid: [6, 4, 2, 2], row: [4, 6, 4, 1], stagger: [4, 6, 4, 1], tower: [4, 6, 2, 2] }[kind], [bw, bh, c, r] = sz;
    const needW = c * bw + (c - 1) * g, needH = r * bh + (r - 1) * g + (kind === 'stagger' ? 1.2 : 0), k = Math.min(1, p.w * .9 / needW, H * .84 / needH);
    const w = bw * k, h = bh * k, gg = g * k, x0 = p.x + (p.w - (c * w + (c - 1) * gg)) / 2, y0 = (H - needH * k) / 2 + (kind === 'row' ? -H * .04 : 0);
    return Array.from({ length: 4 }, (_, i) => R(x0 + (i % c) * (w + gg), y0 + Math.floor(i / c) * (h + gg) + (kind === 'stagger' && i % 2 ? 1.2 * k : 0), w, h));
  }

  /* ---------- the creation page: one hero photo in a shape, a title, a line ---------- */
  const STYLES = {
    arch:    (p, H) => { const w = Math.min(p.w * .56, H * .6), h = Math.min(H * .72, w * 1.42); return { hero: { ...R(p.x + (p.w - w) / 2, H * .07, w, h), shape: 'arch' }, title: [p.x + p.w / 2, H * .07 + h + H * .035], halo: 1 }; },
    circle:  (p, H) => { const d = Math.min(p.w * .62, H * .64); return { hero: { ...R(p.x + (p.w - d) / 2, H * .07, d, d), shape: 'circle' }, title: [p.x + p.w / 2, H * .07 + d + H * .04], halo: 1 }; },
    oval:    (p, H) => { const w = Math.min(p.w * .5, H * .5), h = Math.min(H * .72, w * 1.42); return { hero: { ...R(p.x + (p.w - w) / 2, H * .07, w, h), shape: 'circle' }, title: [p.x + p.w / 2, H * .07 + h + H * .035], halo: 1 }; },
    window:  (p, H) => { const w = Math.min(p.w * .54, H * .58), h = Math.min(H * .72, w * 1.4); return { hero: { ...R(p.x + (p.w - w) / 2, H * .07, w, h), shape: 'round' }, title: [p.x + p.w / 2, H * .07 + h + H * .035] }; },
    capsule: (p, H) => { const w = Math.min(p.w * .4, H * .42), h = H * .72; return { hero: { ...R(p.x + (p.w - w) / 2, H * .07, w, h), shape: 'capsule' }, title: [p.x + p.w / 2, H * .07 + h + H * .035], halo: 1 }; },
    tall:    (p, H) => { const w = Math.min(p.w * .46, H * .58), h = H * .8, x = p.x + p.w * .07; return { hero: R(x, H * .1, w, h), title: [(x + w + p.x + p.w) / 2, H * .38], side: 1 }; },
    full:    (p, H) => ({ hero: R(p.x, 0, p.w, H), title: [p.x + p.w / 2, H * .8], band: R(p.x + p.w * .12, H * .74, p.w * .76, H * .19) }),
    heart:   (p, H) => { const d = Math.min(p.w * .6, H * .62); return { hero: { ...R(p.x + (p.w - d) / 2, H * .08, d, d * .92), shape: 'heart' }, title: [p.x + p.w / 2, H * .08 + d * .92 + H * .045] }; },
  };

  /* ---------- looks: backdrop, ink, elements, words (light colours only) ---------- */
  const ink = { green: '#4c5b41', beige: '#6b4e1e', pink: '#8c4a4a', blue: '#3d6582', gold: '#7a5a10', peach: '#8a4a2a', lilac: '#5d4688', grey: '#55524d' };
  const W_ = [['Forever', 'Our wedding story'], ['Together', 'In the garden'], ['With Love', 'Two hearts, one story'], ['Just Us', 'Moments we keep'], ['Happily Ever After', 'Our wedding'],
    ['Our Story', 'Love, laughter and forever'], ['Sweet Memories', 'Our little moments'], ['Pre Wedding', 'Before forever'], ['Engaged', 'She said yes'], ['Blessed', 'A new beginning'],
    ['Love Story', 'Chapter one'], ['Little Star', 'Happy birthday'], ['Baby Love', 'Our little one'], ['Happy Birthday', 'Make a wish'], ['Dreamy Days', 'Our little moments']];
  // [name, backdrop (number = drawn backdrop, 'pb_NN' = photo backdrop), colour, corner elements, line under the title, words]
  const LOOKS = [
    ['Sage Mist', 'pb_37', 'green', ['pk_el55a', 'pk_el55b'], 'pk_el41', 1], ['Ivory Garden', 'pb_00', 'green', [], 'pk_el29', 0], ['Palm Light', 'pb_43', 'beige', ['pk_el50'], 'pk_el23', 3],
    ['Golden Leaf', 'pb_44', 'beige', ['pk_el19', 'pk_el05'], 'pk_el24', 4], ['Window Shadow', 'pb_16', 'beige', ['pk_el35'], 'pk_el29', 5], ['Soft Stone', 'pb_11', 'beige', ['pk_el27'], 'pk_el29', 0],
    ['Beige Wash', 'pb_15', 'beige', ['pk_el60'], 'pk_el14', 6], ['Green Wash', 'pb_08', 'green', ['pk_el53'], 'pk_el41', 1], ['Hibiscus', 'pb_10', 'pink', [], 'pk_el17', 2],
    ['Ginkgo', 'pb_22', 'green', [], 'pk_el23', 3], ['Peach Leaves', 'pb_30', 'peach', ['pk_el25'], 'pk_el17', 10], ['Gold Marble', 'pb_25', 'grey', ['pk_el57', 'pk_el04'], 'pk_el24', 4],
    ['Leaf Frame', 'pb_27', 'green', ['pk_el04'], 'pk_el41', 8], ['Green Corners', 'pb_28', 'green', [], 'pk_el29', 1], ['Autumn Bloom', 'pb_29', 'peach', [], 'pk_el14', 6],
    ['Peach Petals', 'pb_32', 'peach', ['pk_el45'], 'pk_el46', 2], ['Rose Wash', 'pb_42', 'pink', ['pk_el52'], 'pk_el21', 13], ['Lemon Wash', 'pb_38', 'gold', ['pk_el31'], 'pk_el24', 11],
    ['Paper Tear', 'pb_39', 'beige', ['pk_el54'], 'pk_el41', 7], ['Palm Corners', 'pb_17', 'green', [], 'pk_el23', 9], ['Grey Shadow', 'pb_19', 'grey', ['pk_el60'], 'pk_el20', 5],
    ['Warm Glow', 'pb_23', 'beige', ['pk_el18'], 'pk_el29', 0], ['Cream Cloud', 'pb_21', 'beige', ['pk_el01'], 'pk_el41', 14], ['Sand Wash', 'pb_35', 'beige', ['pk_el37'], 'pk_el24', 3],
    ['Misty Green', 'pb_40', 'green', ['pk_el39'], 'pk_el29', 1], ['Blush Mist', 2, 'pink', ['pk_el63a', 'pk_el63b'], 'pk_el17', 2], ['Sky Mist', 3, 'blue', ['pk_el01'], 'pk_el46', 12],
    ['Lilac Mist', 6, 'lilac', ['pk_el45', 'pk_el52'], 'pk_el21', 14], ['Mint Mist', 7, 'green', ['pk_el22'], 'pk_el41', 9], ['Peach Mist', 5, 'peach', ['pk_el26'], 'pk_el17', 13],
    ['Fern Garden', 15, 'green', ['pk_el47'], 'pk_el29', 8], ['Sand Shadow', 58, 'beige', ['pk_el50'], 'pk_el24', 7], ['Rose Shadow', 60, 'pink', ['pk_el52'], 'pk_el21', 10],
    ['Linen Paper', 94, 'beige', ['pk_el27', 'pk_el57'], 'pk_el23', 4], ['Soft Sage', 99, 'green', ['pk_el53', 'pk_el47'], 'pk_el41', 0],
  ];
  /* more looks from the drawn backdrops: each background used once only */
  if (typeof BACKDROPS !== 'undefined') {
    const used = new Set(LOOKS.map(l => l[1])), shade = (h, k) => { const [a, sat, l] = Color.hexToHsl(h); return Color.hslToHex(a, Math.min(1, sat * 1.1), Math.max(0, Math.min(1, l * k))); };
    const lum = h => { const n = parseInt(h.slice(1), 16); return ((n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11) / 255; };
    const CORN = { green: [['pk_el55a', 'pk_el55b'], ['pk_el53'], ['pk_el47'], ['pk_el04'], ['pk_el39']], warm: [['pk_el50'], ['pk_el19', 'pk_el05'], ['pk_el60'], ['pk_el27'], ['pk_el35']], pink: [['pk_el52'], ['pk_el45'], ['pk_el63a', 'pk_el63b'], ['pk_el25']], cool: [['pk_el01'], ['pk_el02'], ['pk_el26']] };
    const LINES = ['pk_el41', 'pk_el29', 'pk_el23', 'pk_el24', 'pk_el17', 'pk_el21', 'pk_el14', 'pk_el46', 'pk_el20'];
    const NAMES = { wash: 'Watercolour', leaf: 'Leaf', shadow: 'Shadow', paper: 'Paper', luxe: 'Marble', torn: 'Torn Paper', boho: 'Boho', pattern: 'Pattern', gold: 'Gold Frame' }, cnt = {};
    const pool = BACKDROPS.list.map((b, i) => [b, i]).filter(([b, i]) => NAMES[b.kind] && !used.has(i) && lum(b.pal[0]) > .8 && lum(b.pal[1] || b.pal[0]) > .45);
    const byKind = {}; pool.forEach(x => (byKind[x[0].kind] = byKind[x[0].kind] || []).push(x));
    const order = []; for (let r = 0; order.length < pool.length; r++) for (const k of ['wash', 'leaf', 'shadow', 'paper', 'luxe', 'torn', 'boho', 'pattern', 'gold']) if (byKind[k] && byKind[k][r]) order.push(byKind[k][r]);
    order.slice(0, 70 - LOOKS.length).forEach(([b, i], n) => {
      const [hh] = Color.hexToHsl(b.pal[1]), fam = hh > 60 && hh < 170 ? 'green' : hh >= 170 && hh < 290 ? 'cool' : hh >= 290 || hh < 15 ? 'pink' : 'warm';
      const tone = '#' + shade(b.pal[4] || b.pal[1], .55).slice(1); cnt[b.kind] = (cnt[b.kind] || 0) + 1;
      LOOKS.push([`${NAMES[b.kind]} ${['Dream', 'Bloom', 'Grace', 'Muse', 'Charm', 'Glow', 'Story', 'Petal', 'Whisper', 'Breeze', 'Pearl', 'Velvet', 'Silk', 'Dawn', 'Mist'][(cnt[b.kind] - 1) % 15]}`, i, tone, b.kind === 'leaf' ? [] : CORN[fam][n % CORN[fam].length], LINES[n % LINES.length], n % 15]);
    });
  }
  const ORDER = ['arch', 'tall', 'circle', 'oval', 'window', 'capsule', 'heart'];
  const NAME = { arch: 'Arch', tall: 'Classic', circle: 'Round', full: 'Full Page', oval: 'Oval', window: 'Soft', capsule: 'Capsule', heart: 'Heart' };

  window.PM2_LOOKS = LOOKS; window.PM2_INK = ink;   // used by the smart design too
  LOOKS.forEach(([look, bd, tone, corner, line, wi], li) => [0].forEach(j => {   // one sheet per background
    const st = ORDER[li % ORDER.length] === 'heart' && wi < 11 && ![2, 10, 13].includes(wi) ? 'oval' : ORDER[li % ORDER.length];
    const key = 'pm2_' + (look + ' ' + NAME[st]).toLowerCase().replace(/\W+/g, '');
    DESIGNS[key] = { name: `${look} ${NAME[st]}`, basic: 5, premium: true, build({ list, W, H, v }) {
      const q = Math.abs(v), flip = q % 2 === 1, l = [...list], c = ink[tone] || tone;
      const half = W / 2, cre = R(flip ? half : 0, 0, half, H), box = R(flip ? 0 : half, 0, half, H);
      const under = [], items = [], top = [];
      /* backdrop: drawn ones fit the whole sheet; photo backdrops cover each page (the right page mirrored) */
      if (typeof bd === 'number') under.push(deco({ asset: null, bd, bdesign: true, ...R(0, 0, W, H) }));
      else under.push(deco({ asset: bd, cover: true, bdesign: true, ...R(0, 0, half, H) }), deco({ asset: bd, cover: true, bdesign: true, flip: true, ...R(half, 0, half, H) }));
      /* four 4 x 6 boxes */
      const fk = FOUR[(q >> 1) % FOUR.length], cells = four(fk, box, H);
      const ids = cells.map(cl => take(l, cl));
      /* creation page */
      const s = STYLES[st](cre, H); let hero = s.hero; const heroId = take(l, hero);
      const extra = l.splice(0);
      if (extra.length) {   // more photos than places: they go beside the hero, the hero gets narrower
        const k = Math.min(1, cre.w * .5 / hero.w); hero = { ...hero, x: cre.x + cre.w * .06, w: hero.w * k, h: st === 'full' ? H : hero.h };
        if (st === 'full') hero = { ...hero, w: cre.w * .55, x: cre.x };
        grid(extra.length, R(hero.x + hero.w + H * .03, H * .1, cre.x + cre.w - hero.x - hero.w - H * .08, H * .6), H * .02).forEach((g, i) => items.push(photo(g, extra[i].id, { shadow: H * .004 })));
        s.title = [cre.x + cre.w * .72, H * .78]; delete s.band;
      }
      if (s.halo) under.push(deco({ asset: null, ol: { shape: hero.shape, c }, ...grow(hero, H * .02), opacity: .7 }));   // a thin line around the hero
      items.push(photo(hero, heroId, { shadow: st === 'full' ? 0 : H * .006 }));
      cells.forEach((cl, i) => items.push(photo(cl, ids[i], { shadow: H * .004 })));
      /* elements in the corners (under the photos) */
      const el = (id, x, y, sz, right, low) => { const a = S.assets.get(id); if (!a) return; const k = sz / Math.max(a.w, a.h), w = a.w * k, h = a.h * k; under.push(deco({ asset: id, x: right ? x - w : x, y: low ? y - h : y, w, h, flip: right })); };
      const big = H * .36;
      el(corner[0], flip ? W : 0, 0, big, flip, false);
      el(corner[1] || corner[0], flip ? 0 : W, H, big * .85, !flip, true);
      el(corner[0], flip ? half : half, H, big * .5, flip ? false : true, true);
      /* title */
      if (s.band) top.push(block(s.band, '#ffffff', { opacity: .78 }));
      const [cx, ty] = s.title, room = (s.side ? (cre.x + cre.w - cx) * 1.7 : cre.w * .8), ws = W_[wi % W_.length];
      const one = makeText('script', cx, ty, H, ws[0]); Object.assign(one, { color: c, size: H * .075 }); fitText(one); if (one.w > room) { one.size *= room / one.w; fitText(one); } one.x = cx - one.w / 2;
      const two = makeText('modern', cx, ty + one.h * .95, H, ws[1]); Object.assign(two, { color: c, size: H * .016, weight: 400, spacing: .25, upper: true }); fitText(two); if (two.w > room) { two.size *= room / two.w; fitText(two); } two.x = cx - two.w / 2;
      top.push(one, two);
      const la = S.assets.get(line); if (la) { const w = Math.min(room * .7, H * .34), h = w * la.h / la.w; top.push(deco({ asset: line, x: cx - w / 2, y: two.y + two.h + H * .012, w, h: Math.min(h, H * .06) })); }
      return { bg: '#ffffff', items: [...under, ...items, ...top] };
    } };
  }));
})();
