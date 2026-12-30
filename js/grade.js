/* Colour grading, like Photoshop Camera Raw: white balance, tone, presence, curves, colour mixer (HSL),
   colour grading (split toning) and ready looks. A sheet keeps its grade in sp.grade; scope 'photos' grades
   only the photos, 'all' grades the whole sheet. All settings become one 3D colour table (LUT), so the
   preview, the screen, JPG and PSD give the same colours. */
const Grade = (() => {
  const HUES = [['red', 0, '#e5484d'], ['orange', 30, '#f08a24'], ['yellow', 60, '#e5c62f'], ['green', 120, '#46a758'],
    ['aqua', 180, '#2bb3c0'], ['blue', 225, '#3e63dd'], ['purple', 275, '#8e4ec6'], ['magenta', 320, '#d6409f']];
  const blank = () => ({ temp: 0, tint: 0, exposure: 0, contrast: 0, highlights: 0, shadows: 0, whites: 0, blacks: 0, vibrance: 0, saturation: 0, fade: 0, skin: 0, noise: 0,
    hsl: {}, curve: { rgb: null, r: null, g: null, b: null }, split: { sh: 220, ss: 0, hh: 40, hs: 0, bal: 0 }, scope: 'photos', look: '' });
  const keyOf = g => JSON.stringify([g.temp, g.tint, g.exposure, g.contrast, g.highlights, g.shadows, g.whites, g.blacks, g.vibrance, g.saturation, g.fade, g.skin || 0, g.noise || 0,
    HUES.map(([h]) => g.hsl[h] || 0), ['rgb', 'r', 'g', 'b'].map(c => g.curve[c]), g.split.ss ? [g.split.sh, g.split.ss] : 0, g.split.hs ? [g.split.hh, g.split.hs] : 0, g.split.bal]);
  const NEUTRAL = keyOf(blank());
  const fill = g => { const b = blank(); return g ? { ...b, ...g, hsl: { ...g.hsl }, curve: { ...b.curve, ...g.curve }, split: { ...b.split, ...g.split } } : b; };
  const on = g => !!g && keyOf(fill(g)) !== NEUTRAL;

  /* ---------- maths ---------- */
  const cl = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const lum = (r, g, b) => .2126 * r + .7152 * g + .0722 * b;
  function hsl2rgb(h, s, l) {
    const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
    return [f(0), f(8), f(4)];
  }
  function rgb2hsl(r, g, b) {
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    if (!d) return [0, 0, l];
    const s = d / (1 - Math.abs(2 * l - 1) || 1);
    let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h *= 60; if (h < 0) h += 360; return [h, Math.min(1, s), l];
  }
  /* smooth curve through points (Fritsch–Carlson), as a 256 table */
  function curveTable(pts) {
    if (!pts || pts.length < 2) return null;
    const p = [...pts].sort((a, b) => a[0] - b[0]), n = p.length, x = p.map(q => q[0]), y = p.map(q => q[1]), d = [], m = [];
    for (let i = 0; i < n - 1; i++) d.push((y[i + 1] - y[i]) / ((x[i + 1] - x[i]) || 1));
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
    for (let i = 0; i < n - 1; i++) { if (!d[i]) { m[i] = m[i + 1] = 0; continue; } const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b; if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; } }
    const T = new Float32Array(256);
    for (let v = 0; v < 256; v++) {
      if (v <= x[0]) { T[v] = y[0] / 255; continue; } if (v >= x[n - 1]) { T[v] = y[n - 1] / 255; continue; }
      let i = 0; while (v > x[i + 1]) i++;
      const h = x[i + 1] - x[i], t = (v - x[i]) / h, t2 = t * t, t3 = t2 * t;
      T[v] = cl(((2 * t3 - 3 * t2 + 1) * y[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * y[i + 1] + (t3 - t2) * h * m[i + 1]) / 255);
    }
    return T;
  }
  const isLine = pts => !pts || pts.every(([a, b]) => Math.abs(a - b) < 1);

  function fnOf(G) {
    const g = fill(G), t = g.temp / 100, ti = g.tint / 100, ex = Math.pow(2, g.exposure || 0), c = g.contrast / 100, hl = g.highlights / 100, sh = g.shadows / 100,
      wh = g.whites / 100, bl = g.blacks / 100, vib = g.vibrance / 100, sat = g.saturation / 100, fa = (g.fade || 0) / 100 * .16;
    const wr = (1 + .2 * t + .05 * ti) * ex, wg = (1 - .14 * ti) * ex, wb = (1 - .2 * t + .05 * ti) * ex;
    const hs = HUES.map(([h, deg]) => [deg, g.hsl[h] || [0, 0, 0]]), anyHsl = hs.some(([, v]) => v[0] || v[1] || v[2]);
    const sp = g.split, sc = sp.ss ? hsl2rgb(sp.sh, 1, .5) : null, hc = sp.hs ? hsl2rgb(sp.hh, 1, .5) : null, bal = sp.bal / 100;
    const cv = { m: isLine(g.curve.rgb) ? null : curveTable(g.curve.rgb), r: isLine(g.curve.r) ? null : curveTable(g.curve.r), g: isLine(g.curve.g) ? null : curveTable(g.curve.g), b: isLine(g.curve.b) ? null : curveTable(g.curve.b) };
    const tone = x => {
      x += sh * .3 * 6.75 * x * (1 - x) * (1 - x); x += hl * .3 * 6.75 * x * x * (1 - x);
      x += wh * .22 * x * x * x; x += bl * .22 * (1 - x) * (1 - x) * (1 - x);
      x = cl(x); x += c * .75 * (x - .5) * (1 - (2 * x - 1) * (2 * x - 1)); return cl(x);
    };
    const toneOn = sh || hl || wh || bl || c;
    return (r, gg, b) => {
      r *= wr; gg *= wg; b *= wb;
      if (toneOn) {
        const L = lum(r, gg, b), Lc = Math.min(L, 1), L2 = tone(Lc) + (L - Lc);
        if (L > 1e-5) { const k = L2 / L; r *= k; gg *= k; b *= k; } else r = gg = b = L2;
      }
      r = cl(r); gg = cl(gg); b = cl(b);
      if (sat || vib) {
        const L = lum(r, gg, b), m = Math.max(r, gg, b) - Math.min(r, gg, b), k = (1 + sat) * (1 + vib * (1 - Math.min(1, m * 1.6)));
        r = cl(L + (r - L) * k); gg = cl(L + (gg - L) * k); b = cl(L + (b - L) * k);
      }
      if (anyHsl) {
        let [h, s, l] = rgb2hsl(r, gg, b);
        if (s > .001) {
          let i = hs.length - 1; for (let j = 0; j < hs.length; j++) if (h >= hs[j][0]) i = j;
          const a = hs[i], n = hs[(i + 1) % hs.length], span = ((n[0] - a[0]) + 360) % 360 || 360, f = (((h - a[0]) + 360) % 360) / span;
          const v = [0, 1, 2].map(q => a[1][q] * (1 - f) + n[1][q] * f);
          h = (h + v[0] * .3 + 360) % 360; s = cl(s * (1 + v[1] / 100)); l = cl(l + v[2] / 100 * .3 * s);
          [r, gg, b] = hsl2rgb(h, s, l);
        }
      }
      if (sc || hc) {
        const y = lum(r, gg, b), ws = Math.pow(1 - y, 2) * (1 - bal), wh2 = y * y * (1 + bal);
        if (sc) { const m = lum(...sc), k = sp.ss / 100 * .28 * ws; r += (sc[0] - m) * k; gg += (sc[1] - m) * k; b += (sc[2] - m) * k; }
        if (hc) { const m = lum(...hc), k = sp.hs / 100 * .28 * wh2; r += (hc[0] - m) * k; gg += (hc[1] - m) * k; b += (hc[2] - m) * k; }
        r = cl(r); gg = cl(gg); b = cl(b);
      }
      if (fa) { r = fa + r * (1 - fa); gg = fa + gg * (1 - fa); b = fa + b * (1 - fa); }
      if (cv.m) { r = cv.m[Math.round(r * 255)]; gg = cv.m[Math.round(gg * 255)]; b = cv.m[Math.round(b * 255)]; }
      if (cv.r) r = cv.r[Math.round(cl(r) * 255)]; if (cv.g) gg = cv.g[Math.round(cl(gg) * 255)]; if (cv.b) b = cv.b[Math.round(cl(b) * 255)];
      return [cl(r), cl(gg), cl(b)];
    };
  }

  /* 33×33×33 colour table */
  const N = 33, M = N - 1, luts = new Map();
  function lutOf(G) {
    const k = keyOf(fill(G)); if (luts.has(k)) return luts.get(k);
    const f = fnOf(G), T = new Float32Array(N * N * N * 3); let o = 0;
    for (let b = 0; b < N; b++) for (let g = 0; g < N; g++) for (let r = 0; r < N; r++) { const v = f(r / M, g / M, b / M); T[o++] = v[0] * 255; T[o++] = v[1] * 255; T[o++] = v[2] * 255; }
    if (luts.size > 40) luts.clear(); luts.set(k, T); return T;
  }
  function applyData(d, T) {
    const s = M / 255, N2 = N * N;
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue;
      const r = d[i] * s, g = d[i + 1] * s, b = d[i + 2] * s;
      let r0 = r | 0, g0 = g | 0, b0 = b | 0; if (r0 >= M) r0 = M - 1; if (g0 >= M) g0 = M - 1; if (b0 >= M) b0 = M - 1;
      const fr = r - r0, fg = g - g0, fb = b - b0, a = (b0 * N2 + g0 * N + r0) * 3, dr = 3, dg = N * 3, db = N2 * 3;
      for (let c = 0; c < 3; c++) {
        const p = a + c;
        const c00 = T[p] + (T[p + dr] - T[p]) * fr, c10 = T[p + dg] + (T[p + dg + dr] - T[p + dg]) * fr;
        const c01 = T[p + db] + (T[p + db + dr] - T[p + db]) * fr, c11 = T[p + db + dg] + (T[p + db + dg + dr] - T[p + db + dg]) * fr;
        const c0 = c00 + (c10 - c00) * fg, c1 = c01 + (c11 - c01) * fg;
        d[i + c] = c0 + (c1 - c0) * fb;
      }
    }
  }
  /* grade a canvas in strips, so a 300 DPI sheet does not need one huge buffer */
  function run(cv, T) {
    const x = cv.getContext('2d', { willReadFrequently: true }), H = cv.height, W = cv.width, step = Math.max(1, Math.floor(4e6 / Math.max(1, W)));
    for (let y = 0; y < H; y += step) { const h = Math.min(step, H - y), im = x.getImageData(0, y, W, h); applyData(im.data, T); x.putImageData(im, 0, y); }
  }
  /* retouch on a photo canvas: noise remove, then skin soft. Both are edge-keeping blurs (like Surface Blur):
     flat areas get smooth, edges (eyes, hair, outlines) stay sharp. Skin soft works only on skin colours. */
  const hasFix = g => !!g && ((g.skin || 0) > 0 || (g.noise || 0) > 0);
  function retouch(cv, g, k) {
    if (!hasFix(g)) return;
    const W = cv.width, H = cv.height, x = cv.getContext('2d', { willReadFrequently: true });
    const pass = (rad, amt, sig, skinOnly) => {
      const im = x.getImageData(0, 0, W, H), d = im.data, b = Render.canvas(W, H), bx = b.getContext('2d', { willReadFrequently: true });
      bx.filter = `blur(${rad.toFixed(2)}px)`; bx.drawImage(cv, 0, 0); const bd = bx.getImageData(0, 0, W, H).data; b.width = b.height = 0;
      const s2 = 2 * sig * sig;
      for (let i = 0; i < d.length; i += 4) {
        const dr = bd[i] - d[i], dg = bd[i + 1] - d[i + 1], db = bd[i + 2] - d[i + 2], df = (Math.abs(dr) + Math.abs(dg) + Math.abs(db)) / 3;
        let w = amt * Math.exp(-df * df / s2);
        if (skinOnly) {
          const r = d[i], gg = d[i + 1], bb = d[i + 2], cb = 128 - .168736 * r - .331264 * gg + .5 * bb, cr = 128 + .5 * r - .418688 * gg - .081312 * bb;
          const e = Math.max(0, Math.abs(cb - 102) - 22) + Math.max(0, Math.abs(cr - 153) - 18); w *= Math.max(0, 1 - e / 14);
        }
        if (w > .002) { d[i] += dr * w; d[i + 1] += dg * w; d[i + 2] += db * w; }
      }
      x.putImageData(im, 0, 0);
    };
    const n = (g.noise || 0) / 100, s = (g.skin || 0) / 100;
    if (n) pass(Math.max(.6, k * .006 * (.5 + n)), Math.min(1, n * 1.1), 10 + n * 16, false);
    if (s) pass(Math.max(.8, k * .028 * (.4 + s)), Math.min(.95, s * 1.05), 22 + s * 26, true);
  }
  const lutFor = (sp, scope) => sp && on(sp.grade) && (sp.grade.scope || 'photos') === scope ? lutOf(sp.grade) : null;

  /* ---------- screen: graded photo thumbs, and a close SVG filter for the rest in 'all' mode ---------- */
  const thumbs = new Map(), redraw = new Set(); let rt = 0;
  function thumb(sp, id) {
    if (!sp || !on(sp.grade) || id == null) return null;
    const p = S.photos[id]; if (!p || !p.thumbBlob) return null;
    const k = id + '|' + keyOf(fill(sp.grade)), v = thumbs.get(k);
    if (v && v !== 1) return v;
    if (!v) {
      thumbs.set(k, 1); const T = lutOf(sp.grade);
      createImageBitmap(p.thumbBlob).then(bm => { const c = Render.canvas(bm.width, bm.height); c.getContext('2d').drawImage(bm, 0, 0); bm.close(); run(c, T); return new Promise(r => c.toBlob(r, 'image/jpeg', .92)); })
        .then(b => { if (thumbs.size > 600) { for (const [kk, u] of thumbs) { if (u !== 1) URL.revokeObjectURL(u); thumbs.delete(kk); if (thumbs.size < 400) break; } } thumbs.set(k, URL.createObjectURL(b)); redraw.add(sp.sid); clearTimeout(rt); rt = setTimeout(flush, 80); })
        .catch(() => thumbs.delete(k));
    }
    return p.thumb;
  }
  function flush() { for (const sid of redraw) { const sp = S.spreads.find(s => s.sid === sid); if (sp && typeof drawSheet === 'function') drawSheet(sp); } redraw.clear(); }
  const svgOn = sp => !!lutFor(sp, 'all');
  function svgDef(sp, id) {
    if (!svgOn(sp)) return '';
    const f = fnOf(sp.grade), pts = [0, .1, .2, .3, .4, .5, .6, .7, .8, .9, 1].map(v => f(v, v, v)), g = fill(sp.grade);
    const s = Math.max(0, Math.min(3, (1 + g.saturation / 100) * (1 + g.vibrance / 200)));
    const tb = c => pts.map(p => p[c].toFixed(3)).join(' ');
    return `<filter id="${id}" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="${s.toFixed(3)}"/><feComponentTransfer><feFuncR type="table" tableValues="${tb(0)}"/><feFuncG type="table" tableValues="${tb(1)}"/><feFuncB type="table" tableValues="${tb(2)}"/></feComponentTransfer></filter>`;
  }

  /* ---------- ready looks ---------- */
  const H = (o) => o, LOOKS = [
    ['Original', {}],
    ['Warm Wedding', { temp: 18, exposure: .1, contrast: 10, highlights: -20, shadows: 15, vibrance: 20, split: { sh: 30, ss: 10, hh: 40, hs: 8, bal: 0 } }],
    ['Golden Hour', { temp: 30, tint: 5, contrast: 12, highlights: -25, shadows: 20, vibrance: 15, hsl: { orange: [0, 10, 5] }, split: { sh: 25, ss: 8, hh: 42, hs: 20, bal: 10 } }],
    ['Bright & Airy', { exposure: .35, contrast: -15, highlights: -30, shadows: 35, whites: 10, saturation: -10, vibrance: 10, temp: 5, fade: 10 }],
    ['Skin Glow', { skin: 35, temp: 6, highlights: -15, shadows: 10, hsl: { orange: [0, -6, 18], red: [4, -4, 6] }, vibrance: 8 }],
    ['Matte Film', { contrast: -10, fade: 35, saturation: -15, split: { sh: 210, ss: 15, hh: 35, hs: 12, bal: 0 }, curve: { rgb: [[0, 22], [70, 64], [190, 200], [255, 245]] } }],
    ['Teal & Orange', { contrast: 15, hsl: { orange: [0, 15, 5], aqua: [-15, 10, 0], blue: [-20, 10, -5], green: [30, -20, 0] }, split: { sh: 195, ss: 30, hh: 30, hs: 25, bal: 0 } }],
    ['Moody', { exposure: -.25, contrast: 25, highlights: -35, shadows: -10, blacks: -15, saturation: -20, temp: -5, fade: 10, split: { sh: 220, ss: 15, hh: 40, hs: 6, bal: 0 } }],
    ['Vivid', { contrast: 20, vibrance: 40, saturation: 10, whites: 10, blacks: -10 }],
    ['Cool Clean', { temp: -15, tint: -3, contrast: 8, vibrance: 10, highlights: -10 }],
    ['Vintage', { temp: 15, fade: 25, saturation: -25, contrast: -5, hsl: { green: [15, -20, 0] }, split: { sh: 40, ss: 15, hh: 50, hs: 15, bal: 0 } }],
    ['Soft Pastel', { exposure: .2, contrast: -25, saturation: -10, fade: 15, highlights: -20, hsl: { red: [0, -10, 10], blue: [0, -10, 10] } }],
    ['Rich Royal', { contrast: 18, vibrance: 25, temp: 8, blacks: -10, hsl: { red: [0, 15, -5], yellow: [-5, 10, 0] } }],
    ['Pink Blush', { tint: 10, temp: 6, exposure: .1, fade: 8, hsl: { red: [10, 0, 5], magenta: [0, 10, 0] } }],
    ['Green Nature', { temp: 4, contrast: 10, hsl: { green: [-10, 20, -5], yellow: [-10, 5, 0] } }],
    ['Cinematic', { contrast: 22, highlights: -30, shadows: 10, saturation: -10, split: { sh: 200, ss: 25, hh: 35, hs: 20, bal: -10 }, curve: { rgb: [[0, 12], [64, 56], [192, 200], [255, 250]] } }],
    ['Black & White', { saturation: -100, contrast: 20 }],
    ['B&W Film', { saturation: -100, contrast: 30, fade: 15, blacks: -10 }],
  ].map(([n, o]) => [n, H(o)]);

  /* ---------- the Colour page ---------- */
  const BASIC = () => [['temp', L('Temperature', 'Temperature'), -100, 100, 1, 'linear-gradient(90deg,#3d6fd9,#ddd,#e8b440)'], ['tint', 'Tint', -100, 100, 1, 'linear-gradient(90deg,#3c9b45,#ddd,#c44dc4)'],
    ['exposure', 'Exposure', -3, 3, .05], ['contrast', 'Contrast', -100, 100, 1], ['highlights', 'Highlights', -100, 100, 1], ['shadows', 'Shadows', -100, 100, 1],
    ['whites', 'Whites', -100, 100, 1], ['blacks', 'Blacks', -100, 100, 1]];
  const PRES = () => [['vibrance', 'Vibrance', -100, 100, 1], ['saturation', 'Saturation', -100, 100, 1], ['fade', L('Fade (matte)', 'Fade (matte)'), 0, 100, 1]];
  let V = null;   // the open page
  const slider = (k, name, min, max, st, val, bg) => `<div class="gr-s"><label data-gz="${k}" title="${L('Double click = 0', 'Double click = reset')}">${name}</label><input type="number" data-gn="${k}" value="${+(+val).toFixed(2)}" step="${st}">
    <input type="range" data-gk="${k}" min="${min}" max="${max}" step="${st}" value="${val}"${bg ? ` style="--trk:${bg}"` : ''}></div>`;
  const hueBg = (h) => `linear-gradient(90deg,hsl(${h - 30},80%,55%),hsl(${h},80%,55%),hsl(${h + 30},80%,55%))`;

  async function open(i) {
    if (!S.spreads.length) return toast(L('Modalu sheet maadi', 'Make a sheet first'));
    i = Math.max(0, Math.min(S.spreads.length - 1, i ?? S.spreads.findIndex(s => s.sid === S.cur)));
    close(false);
    const el = document.createElement('div'); el.id = 'gradeView'; el.className = 'gradeview'; document.body.append(el);
    V = { i, el, g: fill(S.spreads[i].grade), before: false, ch: 'rgb', mix: 'hue', base: null, mask: null, cvs: null, keys: null };
    V.keys = e => { if (e.key === 'Escape') { e.preventDefault(); close(false); } else if (e.key === '\\') { V.before = e.type === 'keydown'; paint(); } if (!/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) || e.key === 'Escape') e.stopImmediatePropagation(); };
    window.addEventListener('keydown', V.keys, true); window.addEventListener('keyup', V.keys, true);
    layout(); await load();
  }
  function close(save, all) {
    if (!V) return;
    const v = V; V = null; window.removeEventListener('keydown', v.keys, true); window.removeEventListener('keyup', v.keys, true); v.el.remove();
    if (!save) return;
    snap(true); const g = on(v.g) ? JSON.parse(JSON.stringify(v.g)) : null;
    (all ? S.spreads : [S.spreads[v.i]]).forEach(sp => { sp.grade = g ? JSON.parse(JSON.stringify(g)) : null; });
    renderAll(); toast(g ? (all ? L('Colour ella sheets-ge haakide', 'Colour applied to all sheets') : L(`Colour sheet ${v.i + 1}-ge haakide`, `Colour applied to sheet ${v.i + 1}`)) : L('Colour tegedide', 'Colour removed'), 2600, true);
  }
  function layout() {
    const g = V.g, n = S.spreads.length;
    V.el.innerHTML = `<div class="gr-top"><b>🎨 ${L('Colour grading', 'Colour grading')}</b>
      <button data-gx="prev" ${V.i ? '' : 'disabled'}>◀</button><span>${L('Sheet', 'Sheet')} ${V.i + 1} / ${n}</span><button data-gx="next" ${V.i < n - 1 ? '' : 'disabled'}>▶</button>
      <span class="sp"></span><button data-gx="before" title="${L('Ottidaaga munchina photo (\\\\ key)', 'Hold to see before (\\\\ key)')}">◐ Before</button>
      <button data-gx="reset">${L('Reset', 'Reset')}</button><button data-gx="cancel">${L('Cancel', 'Cancel')}</button>
      <button data-gx="all" title="${L('Ee colour ella sheets-ge', 'Use this colour on every sheet')}">${L('Ella sheets-ge save', 'Save to all sheets')}</button><button data-gx="save" class="primary">✓ ${L('Save', 'Save')}</button></div>
      <div class="gr-body"><div class="gr-view"><canvas class="gr-cv"></canvas><p class="gr-wait">${L('Sheet ready aagta ide…', 'Preparing the sheet…')}</p></div>
      <div class="gr-side"><canvas class="gr-hist" width="300" height="110"></canvas>
        <div class="seg gr-scope"><button data-gscope="photos" class="${g.scope !== 'all' ? 'on' : ''}">${L('Photos maatra', 'Photos only')}</button><button data-gscope="all" class="${g.scope === 'all' ? 'on' : ''}">${L('Poorti sheet', 'Whole sheet')}</button></div>
        <details open><summary>${L('Looks (ready)', 'Looks')}</summary><div class="gr-looks">${LOOKS.map(([nm], k) => `<button data-glook="${k}" class="${g.look === nm ? 'on' : ''}">${nm}</button>`).join('')}</div></details>
        <details open><summary>${L('Basic (light mattu white balance)', 'Basic')}</summary>${BASIC().map(([k, nm, a, b, st, bg]) => slider(k, nm, a, b, st, g[k], bg)).join('')}</details>
        <details open><summary>${L('Retouch (photo)', 'Retouch (photos)')}</summary>${slider('skin', L('Skin soft', 'Skin soften'), 0, 100, 1, g.skin || 0)}${slider('noise', L('Noise remove', 'Noise reduction'), 0, 100, 1, g.noise || 0)}
          <p class="hint">${L('Photos-alli maatra. Preview-alli swalpa kammi kaanutte; print (JPG/PSD)-alli full.', 'Photos only. Shows lighter in the preview; full effect in JPG/PSD.')}</p></details>
        <details open><summary>Presence</summary>${PRES().map(([k, nm, a, b, st]) => slider(k, nm, a, b, st, g[k])).join('')}</details>
        <details open><summary>${L('Curves', 'Curves')}</summary><div class="seg gr-ch">${[['rgb', 'RGB'], ['r', 'Red'], ['g', 'Green'], ['b', 'Blue']].map(([c, nm]) => `<button data-gch="${c}" class="${V.ch === c ? 'on' : ''}">${nm}</button>`).join('')}</div>
          <canvas class="gr-curve" width="260" height="260"></canvas><p class="hint">${L('Click = point; drag = badalisi; double click = tegi.', 'Click to add a point, drag to move, double click to remove.')}</p></details>
        <details><summary>${L('Colour mixer (HSL)', 'Colour mixer (HSL)')}</summary><div class="seg gr-mix">${[['hue', 'Hue'], ['sat', 'Saturation'], ['lum', 'Luminance']].map(([m, nm]) => `<button data-gmix="${m}" class="${V.mix === m ? 'on' : ''}">${nm}</button>`).join('')}</div><div class="gr-hsl"></div></details>
        <details><summary>${L('Colour grading (shadow / highlight)', 'Colour grading')}</summary>
          ${slider('split.sh', L('Shadows colour', 'Shadows hue'), 0, 360, 1, g.split.sh, 'linear-gradient(90deg,red,yellow,lime,cyan,blue,magenta,red)')}${slider('split.ss', L('Shadows jaasti', 'Shadows amount'), 0, 100, 1, g.split.ss)}
          ${slider('split.hh', L('Highlights colour', 'Highlights hue'), 0, 360, 1, g.split.hh, 'linear-gradient(90deg,red,yellow,lime,cyan,blue,magenta,red)')}${slider('split.hs', L('Highlights jaasti', 'Highlights amount'), 0, 100, 1, g.split.hs)}
          ${slider('split.bal', 'Balance', -100, 100, 1, g.split.bal)}</details>
      </div></div>`;
    mixer(); bind(); drawCurve();
    if (V.base) { const cv = V.el.querySelector('.gr-cv'); cv.width = V.base.width; cv.height = V.base.height; V.el.querySelector('.gr-wait').hidden = true; fitView(); paint(); }
  }
  function mixer() {
    const q = { hue: 0, sat: 1, lum: 2 }[V.mix], box = V.el.querySelector('.gr-hsl');
    box.innerHTML = HUES.map(([h, deg, c]) => slider(`hsl.${h}.${q}`, `<i style="background:${c}"></i>${h[0].toUpperCase() + h.slice(1)}`, -100, 100, 1, (V.g.hsl[h] || [0, 0, 0])[q],
      q === 0 ? hueBg(deg) : q === 1 ? `linear-gradient(90deg,#888,${c})` : `linear-gradient(90deg,#000,${c},#fff)`)).join('');
  }
  const getV = k => k.split('.').reduce((o, p) => o == null ? 0 : o[p], V.g) || 0;
  function setV(k, v) {
    const ps = k.split('.');
    if (ps[0] === 'hsl') { const a = V.g.hsl[ps[1]] || [0, 0, 0]; a[+ps[2]] = v; V.g.hsl[ps[1]] = a; }
    else if (ps[0] === 'split') V.g.split[ps[1]] = v; else V.g[k] = v;
    V.g.look = '';
  }
  function bind() {
    const el = V.el;
    el.querySelectorAll('[data-gk]').forEach(r => r.oninput = () => { setV(r.dataset.gk, +r.value); const n = el.querySelector(`[data-gn="${r.dataset.gk}"]`); if (n) n.value = +(+r.value).toFixed(2); lookOff(); if (FIX.has(r.dataset.gk)) refix(); else schedule(); });
    el.querySelectorAll('[data-gn]').forEach(n => n.onchange = () => { const r = el.querySelector(`[data-gk="${n.dataset.gn}"]`); const v = Math.max(+r.min, Math.min(+r.max, +n.value || 0)); r.value = v; n.value = v; setV(n.dataset.gn, v); lookOff(); if (FIX.has(n.dataset.gn)) refix(); else schedule(); });
    el.querySelectorAll('[data-gz]').forEach(l => l.ondblclick = () => { const k = l.dataset.gz, d = k === 'split.sh' ? 220 : k === 'split.hh' ? 40 : 0; setV(k, d); el.querySelector(`[data-gk="${k}"]`).value = d; el.querySelector(`[data-gn="${k}"]`).value = d; schedule(); });
    el.querySelectorAll('[data-gscope]').forEach(b => b.onclick = () => { V.g.scope = b.dataset.gscope; el.querySelectorAll('[data-gscope]').forEach(x => x.classList.toggle('on', x === b)); schedule(); });
    el.querySelectorAll('[data-glook]').forEach(b => b.onclick = () => { const [nm, o] = LOOKS[+b.dataset.glook], sc = V.g.scope; V.g = fill(JSON.parse(JSON.stringify(o))); V.g.scope = sc; V.g.look = nm; layout(); });
    el.querySelectorAll('[data-gch]').forEach(b => b.onclick = () => { V.ch = b.dataset.gch; el.querySelectorAll('[data-gch]').forEach(x => x.classList.toggle('on', x === b)); drawCurve(); });
    el.querySelectorAll('[data-gmix]').forEach(b => b.onclick = () => { V.mix = b.dataset.gmix; el.querySelectorAll('[data-gmix]').forEach(x => x.classList.toggle('on', x === b)); mixer(); bind(); });
    const bf = el.querySelector('[data-gx="before"]'); bf.onpointerdown = () => { V.before = true; paint(); }; bf.onpointerup = bf.onpointerleave = () => { if (V && V.before) { V.before = false; paint(); } };
    el.querySelectorAll('[data-gx]').forEach(b => { const a = b.dataset.gx; if (a === 'before') return; b.onclick = async () => {
      if (a === 'cancel') return close(false); if (a === 'save') return close(true); if (a === 'all') return close(true, true);
      if (a === 'reset') { const sc = V.g.scope; V.g = blank(); V.g.scope = sc; return layout(); }
      if (a === 'prev' || a === 'next') { const keep = V.g; V.i += a === 'next' ? 1 : -1; V.g = keep; V.base = null; layout(); await load(); }
    }; });
    curveBind();
  }
  const FIX = new Set(['skin', 'noise']); let ft = 0; const refix = () => { clearTimeout(ft); ft = setTimeout(() => V && load(true), 250); };
  const lookOff = () => V.el.querySelectorAll('[data-glook]').forEach(b => b.classList.remove('on'));
  let raf = 0; const schedule = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { paint(); drawCurve(); }); };

  /* preview: the sheet once, plus a mask of where photos show */
  const bms = new Map();
  async function load(again) {
    const sp = S.spreads[V.i], { W, H: SH } = S.size, view = V.el.querySelector('.gr-view'), v = V;
    const pw = Math.min(2000, Math.round(Math.max(800, view.clientWidth - 30) * Math.min(2, devicePixelRatio || 1))), k = pw / W, ph = Math.round(SH * k);
    if (again && !V.base) return;
    const res = { fix: V.g, photo: id => { if (!bms.has(id)) bms.set(id, Disk.file(S.photos[id]).then(f => createImageBitmap(f, { resizeWidth: 1400, resizeQuality: 'medium' })).catch(() => createImageBitmap(S.photos[id].thumbBlob))); return bms.get(id); }, raw: true };
    await Promise.all(sp.items.filter(i => i.kind === 'text').map(i => document.fonts.load(`${i.italic ? 'italic ' : ''}${i.weight} 40px "${i.font}"`, i.text).catch(() => 0)));
    const base = Render.canvas(pw, ph), bx = base.getContext('2d', { willReadFrequently: true });
    bx.fillStyle = Render.col(sp.bg, sp); bx.fillRect(0, 0, pw, ph);
    for (const it of sp.items) await Render.drawItem(bx, sp, it, k, res);
    const mk = Render.canvas(pw, ph), mx = mk.getContext('2d', { willReadFrequently: true }); mx.fillStyle = '#000'; mx.fillRect(0, 0, pw, ph);
    for (const it of sp.items) { mx.save(); if (it.kind !== 'photo') mx.filter = 'brightness(0)'; await Render.drawItem(mx, sp, it, k, { ...res, mask: true }); mx.restore(); }
    if (V !== v) return;
    V.base = bx.getImageData(0, 0, pw, ph); V.mask = mx.getImageData(0, 0, pw, ph).data; base.width = mk.width = 0;
    const cv = V.el.querySelector('.gr-cv'); cv.width = pw; cv.height = ph; V.cvs = cv;
    V.el.querySelector('.gr-wait').hidden = true; fitView(); paint();
  }
  function fitView() { const cv = V.el.querySelector('.gr-cv'), view = V.el.querySelector('.gr-view'); if (!cv.width) return; const s = Math.min((view.clientWidth - 30) / cv.width, (view.clientHeight - 30) / cv.height); cv.style.width = cv.width * s + 'px'; cv.style.height = cv.height * s + 'px'; }
  function paint() {
    if (!V || !V.base) return;
    const cv = V.el.querySelector('.gr-cv'), x = cv.getContext('2d'), src = V.base.data, out = new ImageData(new Uint8ClampedArray(src), V.base.width, V.base.height);
    if (!V.before && on(V.g)) {
      applyData(out.data, lutOf(V.g));
      if (V.g.scope !== 'all') { const m = V.mask, d = out.data; for (let i = 0; i < d.length; i += 4) { const a = m[i] / 255; if (a < 1) { d[i] = src[i] + (d[i] - src[i]) * a; d[i + 1] = src[i + 1] + (d[i + 1] - src[i + 1]) * a; d[i + 2] = src[i + 2] + (d[i + 2] - src[i + 2]) * a; } } }
    }
    x.putImageData(out, 0, 0); hist(out.data);
  }
  function hist(d) {
    const c = V.el.querySelector('.gr-hist'), x = c.getContext('2d'), h = [new Uint32Array(256), new Uint32Array(256), new Uint32Array(256)];
    const only = V.g.scope !== 'all' ? V.mask : null;
    for (let i = 0; i < d.length; i += 16) { if (only && only[i] < 128) continue; h[0][d[i]]++; h[1][d[i + 1]]++; h[2][d[i + 2]]++; }
    let mx = 1; h.forEach(a => { for (let i = 2; i < 254; i++) mx = Math.max(mx, a[i]); });
    x.fillStyle = '#151515'; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'lighter';
    ['rgba(230,60,60,.75)', 'rgba(60,200,80,.75)', 'rgba(70,110,240,.8)'].forEach((col, ci) => {
      x.fillStyle = col; x.beginPath(); x.moveTo(0, c.height);
      for (let i = 0; i < 256; i++) x.lineTo(i / 255 * c.width, c.height - Math.min(1, h[ci][i] / mx) * (c.height - 4));
      x.lineTo(c.width, c.height); x.fill();
    });
    x.globalCompositeOperation = 'source-over';
  }

  /* curve editor */
  const pts = () => V.g.curve[V.ch] || [[0, 0], [255, 255]];
  function drawCurve() {
    const c = V && V.el.querySelector('.gr-curve'); if (!c) return;
    const x = c.getContext('2d'), S2 = c.width, p = pts(), T = curveTable(p), col = { rgb: '#eee', r: '#ff5a5a', g: '#4fd16a', b: '#5b8cff' }[V.ch];
    x.fillStyle = '#151515'; x.fillRect(0, 0, S2, S2); x.strokeStyle = '#333'; x.lineWidth = 1;
    for (let i = 1; i < 4; i++) { x.beginPath(); x.moveTo(i * S2 / 4, 0); x.lineTo(i * S2 / 4, S2); x.moveTo(0, i * S2 / 4); x.lineTo(S2, i * S2 / 4); x.stroke(); }
    x.strokeStyle = '#555'; x.beginPath(); x.moveTo(0, S2); x.lineTo(S2, 0); x.stroke();
    x.strokeStyle = col; x.lineWidth = 2; x.beginPath(); for (let v = 0; v < 256; v++) { const px = v / 255 * S2, py = S2 - T[v] * S2; v ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke();
    x.fillStyle = col; p.forEach(([a, b]) => { x.beginPath(); x.arc(a / 255 * S2, S2 - b / 255 * S2, 5, 0, 7); x.fill(); });
  }
  function curveBind() {
    const c = V.el.querySelector('.gr-curve'); let drag = -1;
    const at = e => { const r = c.getBoundingClientRect(); return [Math.max(0, Math.min(255, (e.clientX - r.left) / r.width * 255)), Math.max(0, Math.min(255, 255 - (e.clientY - r.top) / r.height * 255))]; };
    const near = (p, q) => p.findIndex(([a, b]) => Math.hypot(a - q[0], b - q[1]) < 12);
    c.onpointerdown = e => { const q = at(e), p = pts().map(a => [...a]); let i = near(p, q); if (i < 0) { p.push(q.map(Math.round)); p.sort((a, b) => a[0] - b[0]); i = p.findIndex(a => a[0] === Math.round(q[0]) && a[1] === Math.round(q[1])); } V.g.curve[V.ch] = p; drag = i; c.setPointerCapture(e.pointerId); lookOff(); schedule(); };
    c.onpointermove = e => { if (drag < 0) return; const p = V.g.curve[V.ch], q = at(e), lo = drag ? p[drag - 1][0] + 2 : 0, hi = drag < p.length - 1 ? p[drag + 1][0] - 2 : 255; p[drag] = [Math.round(drag === 0 ? Math.min(q[0], hi) : drag === p.length - 1 ? Math.max(q[0], lo) : Math.max(lo, Math.min(hi, q[0]))), Math.round(q[1])]; schedule(); };
    c.onpointerup = () => { drag = -1; };
    c.ondblclick = e => { const p = pts().map(a => [...a]), i = near(p, at(e)); if (i > 0 && i < p.length - 1) { p.splice(i, 1); V.g.curve[V.ch] = p; schedule(); } };
  }
  window.addEventListener('resize', () => { if (V && V.base) fitView(); });

  return { open, close, run, retouch, hasFix, lutFor, thumb, svgOn, svgDef, on, LOOKS, fnOf, get view() { return V; } };
})();
