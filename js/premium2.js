/* Premium sheets, set two (70): soft light backdrops, leaf and flower elements, one page with four boxes in the
   4 x 6 shape, the other filled with the rest of the photos (no borders, small gaps). Everything stays editable. */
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
  const photo = (c, id) => ({ id: uid(), kind: 'photo', x: c.x, y: c.y, w: c.w, h: c.h, rot: 0, photo: id, px: .5, py: .5, zoom: 1, shape: 'rect', border: 0, borderColor: '#ffffff', shadow: 0, bw: false, fade: 0, blur: 0, opacity: 1 });

  /* ---------- the page with four boxes in the 4 x 6 shape, as big as the page allows ---------- */
  function four(p, H) {
    const g = .2, k = Math.min(p.w * .93 / (12 + g), H * .91 / (8 + g)), w = 6 * k, h = 4 * k, gg = g * k, x0 = p.x + (p.w - 2 * w - gg) / 2, y0 = (H - 2 * h - gg) / 2;
    return [0, 1, 2, 3].map(i => R(x0 + (i % 2) * (w + gg), y0 + (i >> 1) * (h + gg), w, h));
  }

  /* ---------- looks: backdrop, ink, elements, words (light colours only) ---------- */
  const ink = { green: '#4c5b41', beige: '#6b4e1e', pink: '#8c4a4a', blue: '#3d6582', gold: '#7a5a10', peach: '#8a4a2a', lilac: '#5d4688', grey: '#55524d' };
  // [name, backdrop (number = drawn backdrop, 'pb_NN' = photo backdrop), colour, corner elements, line under the title, number (kept: it is part of the saved design names)]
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
  /* the saved names of these designs end in the old hero shape; albums already made keep working */
  const OLD = ['arch', 'classic', 'round', 'oval', 'soft', 'capsule', 'heart'];

  window.PM2_LOOKS = LOOKS;  window.PM2_INK = ink;   // used by the smart design too
  /* One page with four 4 x 6 shaped photos, the other page filled with the rest (js/smart.js): no shaped hero photo, no
     empty page, no photo cut. With fewer than four wide photos, the whole sheet is filled.
     Layout ▶: 4 x 6 on the right, on the left, then the whole sheet filled; then the next arrangements. */
  const EMPTY = [1.5, 1.5, 1.5, 1.5, .667, 1.5, 1.5, 1.5];
  LOOKS.forEach(([look, , , , , wi], li) => {
    const st = OLD[li % 7] === 'heart' && wi < 11 && ![2, 10, 13].includes(wi) ? 'oval' : OLD[li % 7], key = 'pm2_' + (look + st).toLowerCase().replace(/\W+/g, '');
    DESIGNS[key] = { name: look, basic: 8, premium: true, exact: true, build({ list, W, H, v = 0, hero = null, sp = null }) {
      const q = Math.abs(v), n = q % 3, vv = Math.floor(q / 3), l = list.map((p, i) => ({ id: i, ar: p.id == null ? EMPTY[i % 8] : p.ar })), h = hero == null ? -1 : list.findIndex(p => p.id === hero);
      const mine = sp && sp.items.some(i => i.user && i.kind === 'photo'), free = l.filter(p => p.id !== h), wide = free.filter(p => p.ar >= 1.2), cs = four(R(n === 1 ? 0 : W / 2, 0, W / 2, H), H), full = cs[0].w * cs[0].h * 4 / (W / 2 * H) >= .6;
      const kind = n < 2 && !mine && h < 0 && (l.length === 5 || l.length > 6) && wide.length > 3 && full;
      const four4 = kind ? wide.slice(0, 4) : [], left = n === 1, rest = l.filter(p => !four4.includes(p));
      const out = Smart.build({ list: rest, W, H, v: vv, hero: h < 0 ? null : h, sp, skin: li, only: kind ? (left ? 'R' : 'L') : '' });
      if (kind) cs.forEach((c, i) => {   // the frame takes the photo's own shape inside its 4 x 6 place
        const ar = four4[i].ar, w = Math.min(c.w, c.h * ar), hh = w / ar, f = photo(R(c.x + (c.w - w) / 2, c.y + (c.h - hh) / 2, w, hh), four4[i].id); f.shadow = H * .003; f.cell = { ...c }; out.items.push(f);
      });
      out.items.forEach(i => { if (i.kind === 'photo') i.photo = list[i.photo].id; });
      return out;
    } };
  });
})();
