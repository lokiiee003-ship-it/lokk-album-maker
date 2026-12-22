/* Colours, text styles and the sheet designs. */
let UID = 1;
const uid = () => 'i' + (UID++).toString(36);

/* ---------- colour helpers ---------- */
const Color = (() => {
  function hexToRgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h.replace(/./g, c => c + c); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
    if (mx === mn) return [0, 0, l];
    const d = mx - mn, s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn);
    let h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h * 60, s, l];
  }
  function hslToHex(h, s, l) {
    const f = n => { const k = (n + h / 30) % 12, a = s * Math.min(l, 1 - l); return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); };
    return '#' + [f(0), f(8), f(4)].map(v => v.toString(16).padStart(2, '0')).join('');
  }
  const hexToHsl = h => rgbToHsl(...hexToRgb(h));
  /* accent = the colour used for blocks, light/dark = tints for panels and titles */
  function palette(accent) {
    const [h, s] = hexToHsl(accent);
    return { accent, light: hslToHex(h, Math.min(s, .45), .9), dark: hslToHex(h, Math.min(s, .5), .27) };
  }
  /* Hue histogram of a small image: where the strong colours of a photo are. */
  function histogram(imgData) {
    const bins = Array.from({ length: 24 }, () => ({ w: 0, r: 0, g: 0, b: 0 }));
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      const [h, s, l] = rgbToHsl(d[i], d[i + 1], d[i + 2]);
      if (l < .18 || l > .93 || s < .22) continue;
      let w = s * (1 - Math.abs(l - .55));
      if (h >= 8 && h <= 45 && s < .65) w *= .25;          // skin tones are not decor colours
      const bin = bins[Math.floor(h / 15) % 24];
      bin.w += w; bin.r += d[i] * w; bin.g += d[i + 1] * w; bin.b += d[i + 2] * w;
    }
    const total = d.length / 4;
    return bins.map(b => ({ w: b.w / total, r: b.r, g: b.g, b: b.b, raw: b.w }));
  }
  /* The colours that stand out across a set of photos, best first, as ready-to-use accents. */
  function swatches(hists, n = 5) {
    const sum = Array.from({ length: 24 }, () => ({ w: 0, r: 0, g: 0, b: 0, raw: 0 }));
    for (const hs of hists) if (hs) hs.forEach((b, i) => { sum[i].w += b.w; sum[i].r += b.r; sum[i].g += b.g; sum[i].b += b.b; sum[i].raw += b.raw; });
    const picks = sum.map((b, i) => ({ ...b, i })).filter(b => b.raw > 0).sort((a, b) => b.w - a.w);
    const out = [];
    for (const b of picks) {
      if (out.length >= n) break;
      if (out.some(o => Math.min(Math.abs(o.i - b.i), 24 - Math.abs(o.i - b.i)) < 2)) continue;
      const [h, s] = rgbToHsl(b.r / b.raw, b.g / b.raw, b.b / b.raw);
      out.push({ i: b.i, hex: hslToHex(h, Math.min(.6, Math.max(.35, s)), .62) });
    }
    return out.map(o => o.hex);
  }
  return { hexToHsl, hslToHex, palette, histogram, swatches };
})();

/* ---------- text styles ---------- */
const TEXT_PRESETS = {
  script:   { label: 'Script title', font: 'Great Vibes', size: .075, color: '@dark', text: 'Our Moments' },
  gold:     { label: 'Gold script', font: 'Pinyon Script', size: .07, color: '#b8893b', text: 'Forever' },
  caps:     { label: 'Elegant caps', font: 'Cinzel', weight: 700, size: .03, spacing: .25, color: '#333333', upper: true, text: 'Celebration' },
  serif:    { label: 'Serif italic', font: 'Playfair Display', italic: true, size: .045, color: '#2b2b2b', text: 'Sweet Memories' },
  modern:   { label: 'Modern spaced', font: 'Montserrat', weight: 300, size: .024, spacing: .4, upper: true, color: '#333333', text: 'The Big Day' },
  bold:     { label: 'Big bold', font: 'Bebas Neue', size: .12, spacing: .05, color: '@accent', text: 'FAMILY' },
  outline:  { label: 'Outline', font: 'Bodoni Moda', weight: 700, size: .12, color: '#ffffff', fillOpacity: 0, stroke: .035, strokeColor: '@accent', text: 'LOVE' },
  white:    { label: 'White on photo', font: 'Parisienne', size: .08, color: '#ffffff', shadow: true, text: 'Beautiful' },
  sign:     { label: 'Signature', font: 'Mrs Saint Delafield', size: .09, color: '#222222', text: 'With love' },
  allura:   { label: 'Allura', font: 'Allura', size: .08, color: '#b8893b', text: 'Happy Moments' },
  tang:     { label: 'Tangerine', font: 'Tangerine', weight: 700, size: .1, color: '@dark', text: 'Blessed' },
  classic:  { label: 'Classic caps', font: 'Marcellus', size: .04, spacing: .12, upper: true, color: '#333333', text: 'Wedding Day' },
  deco:     { label: 'Decorative', font: 'Cinzel Decorative', weight: 700, size: .05, color: '#b8893b', text: 'Grand Celebration' },
  kn:       { label: 'ಕನ್ನಡ ಶೀರ್ಷಿಕೆ', font: 'Baloo Tamma 2', weight: 700, size: .06, color: '@dark', text: 'ನಮ್ಮ ಸಂಭ್ರಮ' },
  kn2:      { label: 'ಕನ್ನಡ ಅಲಂಕಾರ', font: 'Akaya Kanadaka', size: .065, color: '#b8893b', text: 'ಶುಭ ಸಮಾರಂಭ' },
  kn3:      { label: 'ಕನ್ನಡ ಸರಳ', font: 'Noto Serif Kannada', weight: 700, size: .045, color: '#333333', text: 'ಸವಿ ನೆನಪುಗಳು' },
  para:     { label: 'Paragraph', font: 'Cormorant Garamond', size: .024, lh: 1.4, color: '#444444', text: 'Write your story here.\nA few lines about this day.' },
};
const FONTS = ['Great Vibes', 'Allura', 'Parisienne', 'Pinyon Script', 'Alex Brush', 'Sacramento', 'Tangerine', 'Dancing Script', 'Italianno',
  'Monsieur La Doulaise', 'Rouge Script', 'Mrs Saint Delafield', 'Herr Von Muellerhoff', 'Playfair Display', 'Cinzel', 'Cinzel Decorative',
  'Cormorant Garamond', 'Marcellus', 'Bodoni Moda', 'Prata', 'Libre Baskerville', 'Montserrat', 'Poppins', 'Josefin Sans', 'Raleway',
  'Bebas Neue', 'Oswald', 'Noto Sans Kannada', 'Noto Serif Kannada', 'Baloo Tamma 2', 'Akaya Kanadaka'];

const measureCtx = document.createElement('canvas').getContext('2d');
function fitText(it) {
  const lines = textLines(it);
  measureCtx.font = `${it.italic ? 'italic ' : ''}${it.weight} 100px "${it.font}"`;
  measureCtx.letterSpacing = (it.spacing * 100) + 'px';
  const mw = Math.max(1, ...lines.map(l => measureCtx.measureText(l).width));
  const cx = it.x + it.w / 2;
  it.w = mw / 100 * it.size + it.size * .3;
  it.h = lines.length * it.size * it.lh;
  return cx;
}
function textLines(it) { const t = it.upper ? (it.text || '').toUpperCase() : (it.text || ''); return t.split('\n'); }
function makeText(key, cx, y, H, text) {
  const p = TEXT_PRESETS[key];
  const it = { id: uid(), kind: 'text', text: text ?? p.text, font: p.font, size: p.size * H, color: p.color, weight: p.weight || 400,
    italic: !!p.italic, align: 'center', spacing: p.spacing || 0, lh: p.lh || 1.15, upper: !!p.upper, shadow: !!p.shadow,
    stroke: p.stroke || 0, strokeColor: p.strokeColor || '#000000', fillOpacity: p.fillOpacity ?? 1, opacity: 1, rot: 0, x: 0, y, w: 0, h: 0 };
  fitText(it);
  it.x = cx - it.w / 2;
  return it;
}

/* ---------- designs ---------- */
const DESIGNS = (() => {
  const P = (c, o = {}) => ({ id: uid(), kind: 'photo', x: c.x, y: c.y, w: c.w, h: c.h, rot: 0, photo: c.id, px: .5, py: .4, zoom: 1,
    shape: 'rect', border: 0, borderColor: '#ffffff', shadow: 0, bw: false, fade: 0, blur: 0, opacity: 1, ...o });
  const B = (x, y, w, h, color, o = {}) => ({ id: uid(), kind: 'block', x, y, w, h, rot: 0, color, shape: 'rect', opacity: 1, ...o });
  const pages = (W, H, m) => ({ L: { x: m, y: m, w: W / 2 - 2 * m, h: H - 2 * m }, R: { x: W / 2 + m, y: m, w: W / 2 - 2 * m, h: H - 2 * m }, F: { x: m, y: m, w: W - 2 * m, h: H - 2 * m } });
  // a photo framed at a given height, kept inside maxW
  const framed = (p, hh, maxW) => { let h = hh, w = h * p.ar; if (w > maxW) { w = maxW; h = w / p.ar; } return { w, h }; };

  const D = {};
  D.block = { name: 'Colour blocks', build({ list, W, H, v, idx }) {
    const pw = W / 2, items = [];
    if (idx % 2 === 0) {
      items.push(B(pw * .25, 0, pw * .45, H * .11, '@accent'), B(pw * .25, H * .89, pw * .45, H * .11, '@accent'),
        B(pw * 1.5, 0, pw * .5, H * .11, '@accent'), B(W - pw * .07, 0, pw * .07, H, '@accent'));
    } else {
      items.push(B(0, H * .55, pw * .5, H * .45, '@light'), B(pw * .62, 0, pw * .38, H * .3, '@accent'),
        B(pw * 1.08, H * .72, pw * .42, H * .28, '@accent'), B(W - pw * .42, 0, pw * .42, H * .4, '@light'));
    }
    const L = { x: pw * .09, y: H * .07, w: pw * .82, h: H * .86 }, R = { x: pw * 1.06, y: H * .07, w: pw * .8, h: H * .86 };
    Engine.split(list, L, R, { x: L.x, y: L.y, w: W - pw * .2, h: L.h }, H * .012, v).forEach(c => items.push(P(c)));
    return { bg: '#ffffff', items };
  } };

  D.clean = { name: 'Clean grid', build({ list, W, H, v }) {
    const p = pages(W, H, H * .03);
    return { bg: '#ffffff', items: Engine.split(list, p.L, p.R, p.F, H * .0125, v).map(c => P(c)) };
  } };

  D.tight = { name: 'Full bleed', build({ list, W, H, v }) {
    const g = H * .004, L = { x: 0, y: 0, w: W / 2 - g / 2, h: H }, R = { x: W / 2 + g / 2, y: 0, w: W / 2 - g / 2, h: H };
    return { bg: '#ffffff', items: Engine.split(list, L, R, { x: 0, y: 0, w: W, h: H }, g, v, false).map(c => P(c)) };
  } };

  D.mosaic = { name: 'Panel mosaic', build({ list, W, H, v }) {
    const pw = W / 2, items = [B(0, 0, pw, H, '@dark'), B(0, 0, pw * .35, H * .25, '@accent'), B(pw * 1.55, H * .6, pw * .45, H * .4, '@light')];
    const L = { x: pw * .09, y: H * .08, w: pw * .82, h: H * .84 }, R = { x: pw * 1.07, y: H * .08, w: pw * .8, h: H * .84 };
    Engine.split(list, L, R, null, H * .006, v).forEach(c => items.push(P(c)));
    return { bg: '#ffffff', items };
  } };

  D.hero = { name: 'Big photo + frames', build({ list, W, H, v }) {
    const hi = list.reduce((b, p, i) => p.ar > list[b].ar ? i : b, 0), hero = list[hi], rest = list.filter((_, i) => i !== hi);
    const items = [], fb = H * .018, sh = H * .012, flip = v % 2 === 1;
    if (rest.length <= 3) {
      items.push(P({ x: 0, y: 0, w: W, h: H, id: hero.id }, { lock: true }));
      const spots = [{ hh: H * .62, y: .5, x: .06 }, { hh: H * .42, y: .1, x: .94 }, { hh: H * .34, y: .9, x: .94 }];
      rest.forEach((p, k) => {
        const s = spots[k], { w, h } = framed(p, s.hh, W * .26);
        let x = s.x < .5 ? W * s.x : W * s.x - w; if (flip) x = W - x - w;
        const y = s.y === .5 ? (H - h) / 2 : s.y < .5 ? H * s.y : H * s.y - h;
        items.push(P({ x, y, w, h, id: p.id }, { border: fb, shadow: sh }));
      });
    } else {
      const hx = flip ? W / 2 : 0, ox = flip ? 0 : W / 2;
      items.push(P({ x: hx, y: 0, w: W / 2, h: H, id: hero.id }, { lock: true }));
      const f = rest[0], { w, h } = framed(f, H * .45, W * .2);
      items.push(P({ x: flip ? W - W * .04 - w : W * .04, y: H * .92 - h, w, h, id: f.id }, { border: fb, shadow: sh }));
      Engine.box(rest.slice(1), { x: ox + W * .03, y: H * .06, w: W / 2 - W * .06, h: H * .88 }, H * .014, v >> 1).forEach(c => items.push(P(c)));
    }
    return { bg: '#ffffff', items };
  } };

  D.fade = { name: 'B&W fade + colour', build({ list, W, H, v }) {
    const base = list[0], rest = list.slice(1), sh = H * .012, flip = v % 2 === 1;
    const items = [P({ x: 0, y: 0, w: W, h: H, id: base.id }, { lock: true, bw: true, fade: .5 })];
    const { w, h } = framed(base, H * .74, W * .3);
    const cx = rest.length ? (flip ? W * .75 : W * .25) : W * .5;
    items.push(P({ x: cx - w / 2, y: (H - h) / 2, w, h, id: base.id }, { border: H * .016, shadow: sh }));
    if (rest.length) Engine.box(rest, { x: (flip ? 0 : W / 2) + W * .04, y: H * .1, w: W / 2 - W * .08, h: H * .8 }, H * .018, v >> 1)
      .forEach(c => items.push(P(c, { border: H * .008, shadow: sh * .6 })));
    return { bg: '#ffffff', items };
  } };

  D.polaroid = { name: 'White frames on blur', build({ list, W, H, v }) {
    const items = [P({ x: 0, y: 0, w: W, h: H, id: list[0].id }, { lock: true, blur: H * .015, fade: .15 })];
    const p = pages(W, H, H * .1);
    Engine.split(list, p.L, p.R, p.F, H * .045, v).forEach(c => items.push(P(c, { border: H * .014, shadow: H * .012 })));
    return { bg: '#ffffff', items };
  } };

  D.arch = { name: 'Arch & round', build({ list, W, H, v }) {
    const items = [B(W / 2 - W * .12, 0, W * .24, H, '@light')];
    const p = pages(W, H, H * .07), cells = Engine.split(list, p.L, p.R, p.F, H * .03, v);
    const big = cells.reduce((b, c) => c.w * c.h > b.w * b.h ? c : b, cells[0]);
    cells.forEach(c => {
      const r = c.w / c.h;
      let shape = r < .85 ? 'arch' : r > 1.3 ? 'round' : 'capsule';
      if (c === big && cells.length > 1) shape = c.x + c.w / 2 < W / 2 ? 'dR' : 'dL';
      items.push(P(c, { shape }));
    });
    return { bg: '#f6f2ec', items };
  } };

  D.diagonal = { name: 'Diagonal cut', build(ctx) {
    const { list, W, H, v } = ctx;
    if (list.length === 1) return D.hero.build(ctx);
    const first = list[0], left = v % 2 === 0, bw = W * .56, items = [];
    items.push(P({ x: left ? 0 : W - bw, y: 0, w: bw, h: H, id: first.id }, { shape: left ? 'diagR' : 'diagL', lock: true }));
    Engine.box(list.slice(1), { x: left ? W * .585 : W * .03, y: H * .06, w: W * .385, h: H * .88 }, H * .014, v >> 1).forEach(c => items.push(P(c)));
    return { bg: '#ffffff', items };
  } };

  D.story = { name: 'Title page', build({ list, W, H, v, idx }) {
    const right = (idx + v) % 2 === 0, pw = W / 2, hero = list[0], rest = list.slice(1);
    const ox = right ? 0 : pw, items = [P({ x: right ? pw : 0, y: 0, w: pw, h: H, id: hero.id })];
    items.push(B(ox + pw * .07, H * .06, pw * .86, H * .88, '@light', { opacity: .6 }));
    items.push(makeText('script', ox + pw / 2, H * .1, H));
    items.push(makeText('modern', ox + pw / 2, H * .22, H));
    Engine.box(rest, { x: ox + pw * .14, y: H * .32, w: pw * .72, h: H * .56 }, H * .02, v >> 1)
      .forEach(c => items.push(P(c, { border: H * .01, shadow: H * .008 })));
    return { bg: '#f8f4ef', items };
  } };

  D.blank = { name: 'Blank sheet', build() { return { bg: '#ffffff', items: [] }; } };

  return D;
})();

function pickDesign(n, idx) {
  if (S.smart && n) return 'smart';
  if (n > 18) return 'collage2';   // the older designs hold 18 at most
  const by = n <= 1 ? ['story', 'hero', 'fade'] : n <= 3 ? ['hero', 'arch', 'fade', 'polaroid', 'diagonal', 'block', 'story']
    : n <= 6 ? ['block', 'clean', 'arch', 'tight', 'polaroid', 'mosaic', 'hero'] : ['mosaic', 'block', 'tight', 'clean'];
  return by[idx % by.length];
}
