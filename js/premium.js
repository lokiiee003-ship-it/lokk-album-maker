/* Premium sheet designs: original artwork (papers, flowers, gold work) drawn here as SVG, combined with twelve photo arrangements.
   They take any number of photos and join the others in DESIGNS with `premium: true`.
   Decoration is marked `fix`: clicks go through it to the photos, until "Decoration edit" is pressed. */
const PREMIUM_ART = (() => {
  const out = []; let seed = 7;
  const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647); }, f = n => +n.toFixed(1);
  const add = (id, w, h, body, defs = '') => out.push({ id: 'pr_' + id, name: id, group: 'frame', w, h, url: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 2}" height="${h * 2}"><defs>${defs}</defs>${body}</svg>`) });
  const GOLD = `<linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8f6a26"/><stop offset=".3" stop-color="#e9cf8b"/><stop offset=".5" stop-color="#b8893b"/><stop offset=".72" stop-color="#f5e3ae"/><stop offset="1" stop-color="#94702c"/></linearGradient>`;

  /* ---- papers, 1200 x 400 ---- */
  const base = (c1, c2, c3 = c1) => [`<linearGradient id="p" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset=".5" stop-color="${c2}"/><stop offset="1" stop-color="${c3}"/></linearGradient>`, '<rect width="1200" height="400" fill="url(#p)"/>'];
  (() => {   // folds of silk
    const [d, b] = base('#fbf7ef', '#f3eadb', '#fbf6ec'); let s = '', defs = d;
    for (let i = 0; i < 9; i++) { const y = -60 + i * 58, a = rnd(30, 80), c = i % 2 ? '#ffffff' : '#e4d5bd'; defs += `<linearGradient id="s${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}" stop-opacity=".55"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient>`; s += `<path fill="url(#s${i})" d="M0 ${f(y + a)}C250 ${f(y - a)} 420 ${f(y + a * 1.6)} 640 ${f(y + 20)}S1010 ${f(y - a)} 1200 ${f(y + 40)}V${f(y + 150)}C980 ${f(y + 60)} 820 ${f(y + 190)} 600 ${f(y + 120)}S200 ${f(y + 60)} 0 ${f(y + 170)}Z"/>`; }
    add('silk', 1200, 400, b + s, defs);
  })();
  const wash = (id, paper, cols) => {   // water colour
    let defs = '', s = `<rect width="1200" height="400" fill="${paper}"/>`;
    cols.forEach((c, i) => { defs += `<radialGradient id="w${i}"><stop offset="0" stop-color="${c}" stop-opacity=".75"/><stop offset=".62" stop-color="${c}" stop-opacity=".4"/><stop offset=".85" stop-color="${c}" stop-opacity=".16"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`; });
    for (let i = 0; i < 20; i++) { const edge = i % 2, x = edge ? rnd(0, 1200) : rnd() < .5 ? rnd(-40, 200) : rnd(1000, 1240), y = edge ? (rnd() < .5 ? rnd(-30, 40) : rnd(360, 430)) : rnd(0, 400); s += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rnd(70, 190))}" ry="${f(rnd(50, 120))}" transform="rotate(${f(rnd(-40, 40))} ${f(x)} ${f(y)})" fill="url(#w${i % cols.length})"/>`; }
    add(id, 1200, 400, s, defs);
  };
  wash('blush', '#fdf6f4', ['#f3c9c6', '#f7ddd3', '#eab7b7']); wash('lilac', '#faf7fd', ['#d9c9ef', '#e9dcf6', '#c5b3e4']); wash('sky', '#f5fafd', ['#c6e0f2', '#dfeefa', '#f9e3e6']);
  (() => {   // marble
    const [d, b] = base('#ffffff', '#f4f3f1', '#ffffff'); let s = '';
    for (let i = 0; i < 13; i++) { let x = rnd(-100, 1150), y = -10, p = `M${f(x)} ${y}`; while (y < 410) { const nx = x + rnd(-10, 95), ny = y + rnd(30, 80); p += `Q${f(x + rnd(-40, 60))} ${f((y + ny) / 2)} ${f(nx)} ${f(ny)}`; x = nx; y = ny; } const gold = i % 4 === 0; s += `<path d="${p}" fill="none" stroke="#b9b6b2" stroke-opacity="${gold ? .12 : .22}" stroke-width="${f(rnd(7, 22))}" stroke-linecap="round"/><path d="${p}" fill="none" stroke="${gold ? 'url(#g)' : '#8f8c88'}" stroke-opacity="${gold ? .9 : .35}" stroke-width="${f(gold ? rnd(1.2, 2.4) : rnd(.5, 1.2))}"/>`; }
    add('marble', 1200, 400, b + s, d + GOLD);
  })();
  const deep = (id, c, mid, over) => add(id, 1200, 400, '<rect width="1200" height="400" fill="url(#v)"/>' + over, `<radialGradient id="v" cx=".5" cy=".45" r=".75"><stop offset="0" stop-color="${mid}"/><stop offset="1" stop-color="${c}"/></radialGradient>${GOLD}`);
  (() => {   // damask on velvet
    const m = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 -42C12 -26 24 -20 24 -4C24 10 12 14 0 30C-12 14 -24 10 -24 -4C-24 -20 -12 -26 0 -42Z"/><path d="M0 -26C7 -16 12 -12 12 -3C12 5 6 8 0 16C-6 8 -12 5 -12 -3C-12 -12 -7 -16 0 -26Z" fill="#000" fill-opacity=".25"/><path d="M28 10C42 4 46 -12 36 -22C50 -14 52 8 34 20C24 26 14 30 6 42C6 28 16 16 28 10Z"/><path d="M-28 10C-42 4 -46 -12 -36 -22C-50 -14 -52 8 -34 20C-24 26 -14 30 -6 42C-6 28 -16 16 -28 10Z"/></g>`;
    let s = ''; for (let r = 0; r < 6; r++) for (let c = 0; c < 14; c++) s += m(c * 92 + (r % 2 ? 46 : 0), r * 84 + 4, .72);
    deep('velvet', '#2c0710', '#5d1526', `<g fill="#f0c9a0" fill-opacity=".075">${s}</g>`);
  })();
  (() => {   // palm leaves in the dark
    let s = ''; const leaf = (x, y, a, k) => { let q = `<path d="M0 0Q60 -14 150 0" stroke="#7fb59b" stroke-width="1.6" fill="none"/>`; for (let i = 1; i < 14; i++) { const t = i / 14, px = t * 150, len = 62 * Math.sin(Math.PI * Math.min(1, t * .85 + .12)); for (const d of [-1, 1]) q += `<path d="M${f(px)} ${f(-14 * t * (1 - t) * 2)}q${f(len * .5)} ${f(d * len * .22)} ${f(len * .72)} ${f(d * len)}q${f(-len * .55)} ${f(-d * len * .35)} ${f(-len * .72)} ${f(-d * len)}Z"/>`; } return `<g transform="translate(${x} ${y}) rotate(${a}) scale(${k})">${q}</g>`; };
    for (const [x, y, a, k] of [[-20, 400, -50, 1.5], [-10, 260, -15, 1.1], [120, 420, -80, 1.2], [1220, 0, 130, 1.5], [1210, 150, 165, 1.1], [1080, -20, 100, 1.2], [-20, -10, 40, 1], [1220, 410, -140, 1]]) s += leaf(x, y, a, k);
    deep('palm', '#071f19', '#164638', `<g fill="#8fd0b2" fill-opacity=".13" stroke-opacity=".2">${s}</g>`);
  })();
  (() => {   // art deco fans
    let s = ''; for (let r = 0; r < 6; r++) for (let c = -1; c < 13; c++) { const x = c * 100 + (r % 2 ? 50 : 0), y = r * 80 + 60; for (const q of [50, 38, 26, 14]) s += `<path d="M${x - q + 50} ${y}A${q} ${q} 0 0 1 ${x + q + 50} ${y}"/>`; }
    deep('deco', '#081226', '#16294d', `<g fill="none" stroke="#e9cf8b" stroke-opacity=".13" stroke-width="1.3">${s}</g>`);
  })();
  (() => {   // golden lights
    let s = '', d = ''; ['#f6dc9a', '#d9a441', '#fff3cf'].forEach((c, i) => { d += `<radialGradient id="b${i}"><stop offset="0" stop-color="${c}" stop-opacity=".5"/><stop offset=".8" stop-color="${c}" stop-opacity=".28"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`; });
    for (let i = 0; i < 90; i++) { const x = rnd(0, 1200), e = Math.abs(x - 600) / 600, y = rnd() < .5 ? rnd(0, 150) * (1.2 - e * .4) : 400 - rnd(0, 150) * (1.2 - e * .4), r = rnd() < .6 ? rnd(2, 7) : rnd(12, 34); s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="url(#b${i % 3})" opacity="${f(rnd(.3, .95))}"/>`; }
    add('lights', 1200, 400, '<rect width="1200" height="400" fill="url(#v)"/>' + s, `<radialGradient id="v" cx=".5" cy=".5" r=".75"><stop offset="0" stop-color="#26221f"/><stop offset="1" stop-color="#0c0b0c"/></radialGradient>` + d);
  })();
  (() => {   // temple lattice
    const [d, b] = base('#fdf6e6', '#f8ecd2', '#fdf6e6'); let s = '';
    for (let r = 0; r < 9; r++) for (let c = 0; c < 25; c++) { const x = c * 50, y = r * 50; s += `<path d="M${x} ${y - 25}Q${x + 5} ${y - 5} ${x + 25} ${y}Q${x + 5} ${y + 5} ${x} ${y + 25}Q${x - 5} ${y + 5} ${x - 25} ${y}Q${x - 5} ${y - 5} ${x} ${y - 25}Z"/><circle cx="${x + 25}" cy="${y + 25}" r="3"/>`; }
    add('lattice', 1200, 400, b + `<g fill="none" stroke="#c08a35" stroke-opacity=".22">${s}</g>`, d);
  })();
  (() => {   // fine linen with a warm glow
    const [d, b] = base('#fffaf0', '#fdeec4', '#fff9ec'); let s = ''; for (let i = 0; i < 60; i++) s += `<path d="M${i * 20 + 10} 0V400" stroke="#e2a93a" stroke-opacity=".07"/>`;
    add('sun', 1200, 400, b + s, d);
  })();

  /* ---- flowers: a corner spray, thick at the top left, 400 x 400 ---- */
  const shade = (h, k) => { const [a, s, l] = Color.hexToHsl(h); return Color.hslToHex(a, s, Math.max(0, Math.min(1, l * k))); };
  function spray(id, cols, leafs, kind = 'rose') {
    let defs = '', s = '';
    [...cols, ...leafs].forEach((c, i) => { defs += `<radialGradient id="c${i}" cx=".5" cy=".85" r=".95"><stop offset="0" stop-color="${shade(c, .72)}"/><stop offset=".55" stop-color="${c}"/><stop offset="1" stop-color="${shade(c, 1.14)}"/></radialGradient>`; });
    const lf = (x, y, a, k, i) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(a)}) scale(${k})" opacity=".92"><path d="M0 0C16 -15 44 -17 66 0C44 15 16 13 0 0Z" fill="url(#c${cols.length + i % leafs.length})"/><path d="M2 0H60" stroke="#fff" stroke-opacity=".35" stroke-width="1"/></g>`;
    const sprig = (x, y, a, n, i) => { let q = `<path d="M0 0Q${n * 11} -16 ${n * 22} 0" fill="none" stroke="${shade(leafs[0], .8)}" stroke-width="1.8"/>`; for (let k = 1; k <= n; k++) for (const d of [-1, 1]) q += `<g transform="translate(${k * 20} ${f(-16 * 4 * (k / n / 1.1) * (1 - k / n / 1.1) * .5)}) rotate(${d * 48}) scale(${f(.5 - k * .022)})"><path d="M0 0C14 -16 40 -16 58 0C40 16 14 16 0 0Z" fill="url(#c${cols.length + (i + k) % leafs.length})"/></g>`; return `<g transform="translate(${x} ${y}) rotate(${a})" opacity=".9">${q}</g>`; };
    const rose = (x, y, r, i) => { let q = ''; const c = `url(#c${i % cols.length})`; [[1, 8, .62, .52], [.74, 7, .5, .44], [.48, 6, .38, .34], [.24, 4, .26, .26]].forEach(([d, n, w, h], k) => { for (let j = 0; j < n; j++) { const a = j * 360 / n + k * 25 + i * 17; q += `<ellipse cx="0" cy="${f(-r * d * .5)}" rx="${f(r * w * .62)}" ry="${f(r * h * .95)}" transform="rotate(${f(a)})" fill="${c}" stroke="${shade(cols[i % cols.length], .8)}" stroke-opacity=".35" stroke-width=".8"/>`; } }); return `<g transform="translate(${x} ${y})">${q}<circle r="${f(r * .1)}" fill="${shade(cols[i % cols.length], .55)}"/></g>`; };
    const mari = (x, y, r, i) => { let q = ''; for (let k = 0; k < 6; k++) { const n = 22 - k * 3, R = r * (1 - k * .16); for (let j = 0; j < n; j++) q += `<ellipse cy="${f(-R * .82)}" rx="${f(R * .16)}" ry="${f(R * .24)}" transform="rotate(${f(j * 360 / n + k * 8)})" fill="${shade(cols[i % cols.length], 1.12 - k * .08)}" stroke="${shade(cols[i % cols.length], .66)}" stroke-opacity=".45" stroke-width=".7"/>`; } return `<g transform="translate(${x} ${y})"><circle r="${f(r * .85)}" fill="${shade(cols[i % cols.length], .72)}"/>${q}</g>`; };
    const fl = kind === 'marigold' ? mari : rose;
    s += sprig(60, 60, 8, 13, 0) + sprig(60, 60, 82, 13, 1) + sprig(70, 70, 30, 9, 1) + sprig(70, 70, 60, 9, 0);
    for (const [x, y, a, k] of [[150, 40, 5, 1.2], [150, 70, 40, 1.1], [40, 150, 85, 1.2], [75, 150, 50, 1.1], [215, 30, -12, .9], [28, 220, 100, .9], [120, 120, 45, 1.2], [230, 60, 30, .8], [60, 235, 62, .8]]) s += lf(x, y, a, k, Math.round(x));
    if (kind !== 'leaf') [[232, 36, 24, 1], [38, 236, 24, 2], [172, 74, 30, 2], [78, 176, 30, 0], [130, 24, 38, 1], [24, 132, 38, 2], [104, 104, 46, 1], [52, 48, 64, 0]].forEach(([x, y, r, i]) => { s += fl(x, y, r, i); });
    else s += [[40, 40, 45, 1.9], [60, 20, 15, 1.6], [20, 60, 75, 1.6], [110, 60, 28, 1.3], [60, 110, 62, 1.3]].map(([x, y, a, k], i) => lf(x, y, a, k, i)).join('');
    for (let i = 0; i < 12; i++) { const t = rnd(0, 1.57), q = rnd(240, 350); s += `<circle cx="${f(Math.cos(t) * q)}" cy="${f(Math.sin(t) * q * .9)}" r="${f(rnd(1.5, 4))}" fill="url(#g)"/>`; }
    add(id, 400, 400, s, defs + GOLD);
  }
  spray('roseblush', ['#f2c3bf', '#f8ddd2', '#e39f9f'], ['#a9b79b', '#8da083']); spray('roseivory', ['#fbf3e4', '#f6e4c8', '#f2dcc6'], ['#a7b08c', '#8b9a74']);
  spray('rosewine', ['#8f1f35', '#b23a4c', '#e6b9a6'], ['#4f6a52', '#b9975b']); spray('lilacs', ['#c3aee6', '#dccdf3', '#9f86cf'], ['#9fb3a0', '#7f9a8c']);
  spray('marigold', ['#f39a13', '#f7bd2c', '#e8740c'], ['#5f8a3c', '#7da24b'], 'marigold'); spray('greens', ['#ffffff'], ['#93a88a', '#b5c4a7', '#758f73'], 'leaf');

  /* ---- gold work ---- */
  (() => {   // a quarter of a large mandala, centre at the top left
    let s = ''; const ring = (r, n, w, h, o = 0) => { for (let k = 0; k <= n; k++) s += `<path transform="rotate(${f(k * 90 / n + o)}) translate(${r} 0)" d="M0 0C${f(h * .25)} ${-w} ${f(h * .75)} ${-w} ${h} 0C${f(h * .75)} ${w} ${f(h * .25)} ${w} 0 0Z"/>`; };
    const arc = (r, w) => { s += `<circle r="${r}" stroke-width="${w}"/>`; }, dots = (r, n, q) => { for (let k = 0; k <= n; k++) { const a = k * Math.PI / 2 / n; s += `<circle cx="${f(r * Math.cos(a))}" cy="${f(r * Math.sin(a))}" r="${q}" fill="url(#g)" stroke="none"/>`; } };
    arc(50, 2); ring(52, 4, 12, 44); arc(100, 2.5); dots(112, 9, 3); arc(124, 1.2); ring(126, 8, 11, 52); ring(134, 8, 5, 30); arc(184, 2.5); arc(192, 1); dots(204, 18, 2.6); ring(214, 10, 16, 70); ring(226, 10, 8, 40); ring(214, 10, 7, 46, 4.5); arc(292, 1.4); dots(306, 20, 3.2); ring(318, 20, 8, 36); dots(364, 20, 2);
    add('mandala', 400, 400, `<g fill="none" stroke="url(#g)" stroke-width="1.8">${s}</g>`, GOLD.replace('id="g"', 'id="g" gradientUnits="userSpaceOnUse"').replace('x2="1" y2="1"', 'x2="300" y2="300"'));
  })();
  add('flourish', 400, 60, `<g fill="none" stroke="url(#g)" stroke-width="2.4" stroke-linecap="round"><path d="M200 30C160 4 130 8 120 26C114 40 134 46 138 34M200 30C240 4 270 8 280 26C286 40 266 46 262 34"/><path d="M118 30C80 14 50 40 8 30M282 30C320 14 350 40 392 30"/></g><path d="M200 16L210 30L200 44L190 30Z" fill="url(#g)"/><circle cx="8" cy="30" r="3.5" fill="url(#g)"/><circle cx="392" cy="30" r="3.5" fill="url(#g)"/>`, GOLD.replace('x2="1" y2="1"', 'x2="1" y2="0"'));
  (() => { let s = ''; for (let i = 0; i < 70; i++) { const c = ['#f3b8c4', '#f8d58c', '#a9d3ec', '#c9b6ea', '#b5dcc0'][i % 5], x = rnd(0, 400), y = rnd(0, 400) * (1 - x / 520); s += i % 3 ? `<circle cx="${f(x)}" cy="${f(y)}" r="${f(rnd(2, 6))}" fill="${c}"/>` : `<rect x="${f(x)}" y="${f(y)}" width="${f(rnd(6, 13))}" height="4" rx="2" transform="rotate(${f(rnd(0, 180))} ${f(x)} ${f(y)})" fill="${c}"/>`; } add('confetti', 400, 400, s); })();
  return out;
})();

(() => {
  const art = (id, x, y, w, h, o = {}) => ({ id: uid(), kind: 'art', asset: 'pr_' + id, x, y, w, h, rot: 0, opacity: 1, tint: null, flip: false, fix: true, ...o });
  const block = (c, color, o = {}) => ({ id: uid(), kind: 'block', x: c.x, y: c.y, w: c.w, h: c.h, rot: 0, color, shape: 'rect', opacity: 1, fix: true, ...o });
  const R = (x, y, w, h) => ({ x, y, w, h }), grow = (b, d) => R(b.x - d, b.y - d, b.w + 2 * d, b.h + 2 * d);
  const lines = (b, t, color) => [block(R(b.x, b.y, b.w, t), color), block(R(b.x, b.y + b.h - t, b.w, t), color), block(R(b.x, b.y, t, b.h), color), block(R(b.x + b.w - t, b.y, t, b.h), color)];
  /* photos in a box: by their own shapes when there are few, else an even grid */
  function even(list, b, g) {
    g *= .45; const n = list.length; let best = null;
    for (let c = 1; c <= n; c++) { const r = Math.ceil(n / c), w = (b.w - g * (c - 1)) / c, h = (b.h - g * (r - 1)) / r; if (w <= 0 || h <= 0) continue; const s = Math.abs(Math.log(w / h / 1.15)) + (c * r - n) * .12; if (!best || s < best.s) best = { s, c, r, h }; }
    const out = []; let i = 0; for (let r = 0; r < best.r; r++) { const c = Math.min(best.c, n - i), w = (b.w - g * (c - 1)) / c; for (let k = 0; k < c; k++, i++) out.push({ ...R(b.x + k * (w + g), b.y + r * (best.h + g), w, best.h), id: list[i].id }); }
    return out;
  }
  /* a tidy block: full rows (or columns) of photos in their own shapes, stretched a little (at most a quarter) to fill the box */
  function fill(list, b, g, v) {
    g *= .45; const n = list.length; if (!n) return []; if (n > 12) return even(list, b, g / .45);
    const opts = [], ars = list.map(p => p.ar);
    const cut = (arr, k) => {   // k runs with nearly equal sums, order kept
      const t = arr.reduce((s, x) => s + x, 0) / k, runs = []; let at = 0;
      for (let r = 0; r < k; r++) { const run = []; let s = 0; while (at < n && (run.length === 0 || (n - at > k - r - 1 && (r === k - 1 || Math.abs(s + arr[at] - t) <= Math.abs(s - t))))) { s += arr[at]; run.push(at++); } runs.push(run); }
      return at === n && runs.every(r => r.length) ? runs : null;
    };
    for (const row of [true, false]) for (let k = 1; k <= n; k++) {
      const inv = row ? ars : ars.map(x => 1 / x), runs = cut(inv, k); if (!runs) continue;
      const L = row ? b.w : b.h, M = row ? b.h : b.w, size = runs.map(r => (L - g * (r.length - 1)) / r.reduce((s, i) => s + inv[i], 0)), tot = size.reduce((s, x) => s + x, 0), room = M - g * (k - 1); if (room <= 0 || size.some(x => x <= 0)) continue;
      const f = room / tot;   // f > 1: room left over, f < 1: too tall for the box
      const along = f < 1 / 1.28 ? f * 1.28 : 1, across = Math.min(f, 1.28), cells = []; let m = (M - tot * across - g * (k - 1)) / 2;
      runs.forEach((r, ri) => { const th = size[ri] * across, w = r.map(i => size[ri] * inv[i] * along), full = w.reduce((s, x) => s + x, 0) + g * (r.length - 1); let l = (L - full) / 2; r.forEach((i, q) => { cells[i] = row ? R(b.x + l, b.y + m, w[q], th) : R(b.x + m, b.y + l, th, w[q]); cells[i].id = list[i].id; l += w[q] + g; }); m += th + g; });
      const area = cells.reduce((s, c) => s + c.w * c.h, 0) / (b.w * b.h), small = Math.min(...cells.map(c => c.w * c.h)) / (b.w * b.h / n); opts.push({ cells, s: 2 * area + .25 * Math.min(1, small) - Math.abs(Math.log(across / along)) * .3 });
    }
    if (!opts.length) return even(list, b, g / .45); opts.sort((x, y) => y.s - x.s); const ok = opts.filter(o => o.s > opts[0].s - .25); return ok[v % Math.min(3, ok.length)].cells;
  }
  /* takes the photo that suits this cell best out of the list */
  const take = (list, c) => { let b = 0, d = 1e9; list.forEach((p, j) => { const e = Math.abs(Math.log(c.w / c.h / p.ar)) + j * .01; if (e < d) { d = e; b = j; } }); return { ...c, id: list.splice(b, 1)[0].id }; };

  /* ---------- arrangements: where the photos, panels, lines, title and flowers go ---------- */
  const A = {
    side({ l, W, H, v }) {   // one photo fills the left page
      const big = take(l, R(0, 0, W / 2, H)), n = l.length, m = H * .065;
      return { full: [big], cells: fill(l, R(W / 2 + m, H * .22, W / 2 - 2 * m, H * .71), H * .025, v), frame: [R(W / 2 + H * .045, H * .045, W / 2 - H * .09, H * .91)], title: n ? [W * .75, H * .075, 1] : [W * .75, H * .36, 1.7], flowers: [[W, 0, 1], [W / 2, H, n ? .55 : .8, false]] };
    },
    centre(c) {   // one in the middle, the others to both sides
      const { l, W, H, v } = c; if (l.length === 2) return A.side(c);
      const w = l.length > 1 ? W * .3 : W * .46, big = take(l, R((W - w) / 2, H * .08, w, H * .74)), k = Math.ceil(l.length / 2), s = (W - w) / 2 - H * .17;
      return { cells: [...fill(l.slice(0, k), R(H * .075, H * .14, s, H * .7), H * .025, v), ...fill(l.slice(k), R(W - H * .075 - s, H * .14, s, H * .7), H * .025, v)], big: [big], ring: 1, title: [W / 2, H * .865, .85], flowers: [[0, 0, .8], [W, H, .8]] };
    },
    band({ l, W, H, v }) {   // a colour band behind everything
      const big = take(l, R(W * .055, H * .1, W * .38, H * .8)); if (!l.length) { big.x = W * .26; big.w = W * .48; big.h = H * .68; }
      return { panel: [R(0, H * .24, W, H * .5)], panelLines: 1, big: [big], ring: 1, cells: fill(l, R(W * .475, H * .13, W * .47, H * .62), H * .03, v), title: [l.length ? W * .71 : W / 2, H * .82, .95], flowers: [[W, 0, .62], [0, H, .62]] };
    },
    arch({ l, W, H, v }) {
      const w = Math.min(W * .34, H * .74), c = l.length ? W * .25 : W * .3; const big = { ...take(l, R(c - w / 2, H * .1, w, H * .82)), shape: 'arch' };
      return { big: [big], halo: 1, cells: fill(l, R(W * .5 + H * .06, H * .27, W / 2 - H * .18, H * .62), H * .03, v), title: l.length ? [W * .74, H * .08, 1] : [W * .7, H * .36, 1.7], flowers: [[0, H, .85], [W, 0, .7]] };
    },
    circle({ l, W, H, v }) {
      const d = Math.min(W * .4, H * .76), big = { ...take(l, R(W * .25 - d / 2, (H - d) / 2, d, d)), shape: 'circle' };
      return { big: [big], halo: 1, cells: fill(l, R(W * .5 + H * .06, H * .27, W / 2 - H * .18, H * .62), H * .03, v), title: l.length ? [W * .74, H * .08, 1] : [W * .72, H * .36, 1.7], flowers: [[0, 0, .8], [W, H, .7]] };
    },
    gallery(c) {   // matted prints in a row
      const { l, W, H, v } = c; if (l.length === 1) return A.centre(c);
      const t0 = l.reduce((s, p) => s + p.ar, 0), many = (W * .88 - H * .075 * (l.length - 1)) / t0 < H * .42, b = R(W * .06, H * (many ? .09 : .08), W * .88, H * .72);
      let cells; if (many) cells = fill(l, b, H * .05, v); else { const g = H * .03, t = l.reduce((s, p) => s + p.ar, 0), h = Math.min(b.h, (b.w - g * (l.length - 1)) / t); let x = W / 2 - (t * h + g * (l.length - 1)) / 2; cells = l.map(p => { const c = { ...R(x, b.y + (b.h - h) / 2, p.ar * h, h), id: p.id }; x += c.w + g; return c; }); }
      return { cells, mat: 1, frame: [R(H * .04, H * .04, W - H * .08, H * .92)], title: [W / 2, H * .835, .9], flowers: [[0, H, .6], [W, 0, .6]] };
    },
    overlap({ l, W, H, v }) {   // framed prints lying over a big photo
      const big = take(l, R(0, 0, W * .6, H)), n = l.length;
      return { full: [big], over: fill(l, n < 3 ? R(W * .52, H * .3, W * .42, H * .58) : R(W * .55, H * .28, W * .41, H * .63), H * .035, v), title: n ? [W * .8, H * .07, 1] : [W * .8, H * .36, 1.5], flowers: [[W, 0, .6], [W, H, .7]] };
    },
    cards({ l, W, H, v }) {
      const k = Math.ceil(l.length / 2), m = H * .06; if (l.length === 1) return A.gallery({ l, W, H, v }); if (l.length === 3) return A.pano({ l, W, H, v });
      return { over: [...fill(l.slice(0, k), R(m, H * .17, W / 2 - 2 * m, H * .77), H * .03, v), ...fill(l.slice(k), R(W / 2 + m, H * .17, W / 2 - 2 * m, H * .77), H * .03, v)], title: [W / 2, H * .035, .85], flowers: [[0, 0, .6], [W, H, .6], [W, 0, .5], [0, H, .5]] };
    },
    pano(c) {   // three big photos across the top, the others in a row below
      const { l, W, H, v } = c; if (l.length < 2) return A.centre(c); if (l.length === 2) return A.side(c);
      const g = H * .012, w = (W - 2 * g) / 3, h = H * .64, full = [0, 1, 2].map(i => take(l, R(i * (w + g), 0, w, h))), n = l.length;
      return { full, gaps: R(0, 0, W, h), rule: h, cells: fill(l, R(W * .31, H * .7, W * .64, H * .25), H * .025, v), title: n ? [W * .155, H * .74, 1] : [W / 2, H * .73, 1.2], flowers: [[0, H, .55], [W, H, .55]] };
    },
    strips(c) {   // tall strips, paper edge to paper edge
      const { l, W, H, v } = c; if (l.length === 1) return A.side(c); if (l.length < 4) return A.pano(c);
      const k = Math.min(3, l.length), g = H * .018, w = W * .18, x0 = W * .045, full = []; for (let i = 0; i < k; i++) full.push(take(l, R(x0 + i * (w + g), 0, w, H)));
      const x = x0 + k * (w + g) + H * .08, b = R(x, H * .27, W - x - H * .12, H * .6), cx = x + b.w / 2;
      return { full, gaps: R(x0 - g, 0, k * (w + g) + g, H), cells: fill(l, b, H * .025, v), title: l.length ? [cx, H * .085, 1] : [cx, H * .37, 1.6], flowers: [[W, 0, .75], [W, H, .75]] };
    },
    split({ l, W, H, v }) {   // quiet matted print on the left, an even wall of photos on the right
      const w = W / 2, big = take(l, R(w * .08, H * .06, w * .84, H * .7));
      return { big: [big], ring: 1, full: l.length ? even(l, R(w, 0, w, H), H * .006) : [], title: l.length ? [w / 2, H * .79, .9] : [W * .75, H * .36, 1.7], flowers: l.length ? [[0, 0, .5], [w, H, .45]] : [[0, 0, .5], [w, H, .45], [W, 0, 1]] };
    },
    capsules({ l, W, H, v }) {
      const k = Math.min(l.length, l.length > 5 ? 3 : 5), w = Math.min(W * .13, H * .42), g = H * .05, only = !l.length || k === l.length, x0 = only ? (W - k * w - (k - 1) * g) / 2 : W * .045, big = [];
      for (let i = 0; i < k; i++) big.push({ ...take(l, R(x0 + i * (w + g), H * (i % 2 ? .13 : .07), w, H * .72)), shape: 'capsule' });
      const x = x0 + k * (w + g) + H * .03; return { big, halo: .5, cells: l.length ? fill(l, R(x, H * .1, W - x - H * .1, H * .7), H * .03, v) : [], title: [W / 2, H * .865, .85], flowers: [[0, 0, .6], [W, H, .6]] };
    },
  };

  /* ---------- looks: paper, colours, flowers, words ---------- */
  const G = '#b8893b', T = {
    silk:    { bg: '#f7f0e4', paper: 'silk', gold: G, panel: '#eadcc4', ink: '#6b4e1e', flower: 'roseivory', mat: '#ffffff', words: ['Forever', 'Our wedding story'] },
    blush:   { bg: '#fdf6f4', paper: 'blush', gold: '#c08a6a', panel: '#f3d6d1', ink: '#8c4a4a', flower: 'roseblush', mat: '#ffffff', words: ['With Love', 'Two hearts, one story'] },
    velvet:  { bg: '#3d0e1a', paper: 'velvet', gold: '#d8b25c', panel: '#230509', ink: '#ecd08a', flower: 'mandala', mat: '#f3e3bd', words: ['Royal Vows', 'The wedding album'] },
    emerald: { bg: '#0f332a', paper: 'palm', gold: '#d8b25c', panel: '#071a15', ink: '#ecd9a0', flower: 'roseivory', mat: '#f6efdc', words: ['Evergreen', 'A day to remember'] },
    navy:    { bg: '#0e1b38', paper: 'deco', gold: '#d8b25c', panel: '#060d1d', ink: '#ecd08a', flower: 'mandala', mat: '#f4ead0', words: ['The Grand Day', 'Celebration'] },
    marble:  { bg: '#ffffff', paper: 'marble', gold: G, panel: '#e9e5df', ink: '#3a3a3a', flower: 'greens', mat: '#ffffff', words: ['Just Us', 'Moments we keep'] },
    haldi:   { bg: '#fff6dd', paper: 'sun', gold: '#cf8a17', panel: '#f9d675', ink: '#a2560b', flower: 'marigold', mat: '#ffffff', words: ['Haldi', 'Colours of joy'] },
    temple:  { bg: '#fbf1da', paper: 'lattice', gold: '#b8752a', panel: '#8c1c13', ink: '#8c1c13', flower: 'mandala', mat: '#fffaf0', words: ['Shubha Vivaha', 'Blessed beginnings'] },
    noir:    { bg: '#151314', paper: 'lights', gold: '#d8b25c', panel: '#000000', ink: '#f0dca8', flower: null, mat: '#ffffff', words: ['Golden Night', 'The reception'] },
    lilac:   { bg: '#faf7fd', paper: 'lilac', gold: '#9d83c7', panel: '#e0d3f2', ink: '#5d4688', flower: 'lilacs', mat: '#ffffff', words: ['Dreamy Days', 'Our little moments'] },
    sage:    { bg: '#f3f4ec', paper: null, gold: '#93a07d', panel: '#d7dec9', ink: '#4c5b41', flower: 'greens', mat: '#ffffff', words: ['Together', 'In the garden'] },
    baby:    { bg: '#f5fafd', paper: 'sky', gold: '#e0a3ad', panel: '#d5e7f4', ink: '#4f7593', flower: 'confetti', mat: '#ffffff', words: ['Little Star', 'Happy birthday'] },
    wine:    { bg: '#fbf5ef', paper: 'silk', gold: '#a8824a', panel: '#5a1222', ink: '#6d1a2c', flower: 'rosewine', mat: '#ffffff', words: ['Happily Ever After', 'Our wedding'] },
  };
  const LIST = [['Ivory Silk', 'silk', 'side'], ['Royal Velvet', 'velvet', 'centre'], ['Blush Romance', 'blush', 'side'], ['Wine Roses', 'wine', 'band'], ['White Marble', 'marble', 'gallery'], ['Emerald Palm', 'emerald', 'overlap'], ['Temple Gold', 'temple', 'pano'], ['Golden Night', 'noir', 'pano'],
    ['Marigold Haldi', 'haldi', 'cards'], ['Navy Deco', 'navy', 'strips'], ['Lilac Dream', 'lilac', 'strips'], ['Garden Sage', 'sage', 'split'], ['Little Star', 'baby', 'strips'], ['Silk Panorama', 'silk', 'pano', 'silkarch'], ['Velvet Strips', 'velvet', 'strips'], ['Blush Gallery', 'blush', 'gallery'],
    ['Wine Panorama', 'wine', 'pano'], ['Marble Split', 'marble', 'split'], ['Emerald Centre', 'emerald', 'centre'], ['Temple Band', 'temple', 'band'], ['Noir Overlap', 'noir', 'overlap'], ['Haldi Side', 'haldi', 'side'], ['Navy Gallery', 'navy', 'gallery'], ['Lilac Cards', 'lilac', 'cards'],
    ['Sage Side', 'sage', 'side', 'sagearch'], ['Baby Overlap', 'baby', 'overlap', 'babycapsules'], ['Silk Overlap', 'silk', 'overlap'], ['Wine Overlap', 'wine', 'overlap', 'winecircle'], ['Marble Centre', 'marble', 'centre'], ['Noir Cards', 'noir', 'cards']];

  function mirror(items, W) {   // Layout ▶: the other way round
    const S = { dL: 'dR', dR: 'dL', diagL: 'diagR', diagR: 'diagL' }; items.forEach(i => { i.x = W - i.x - i.w; if (S[i.shape]) i.shape = S[i.shape]; if (i.kind === 'art') { i.flip = !i.flip; if (i.rot) i.rot = -i.rot; } });
  }
  for (const [name, tk, ak, old] of LIST) DESIGNS['pm_' + (old || name).toLowerCase().replace(/\W+/g, '')] = { name, basic: 5, premium: true, build({ list, W, H, v }) {
    const t = T[tk], q = Math.abs(v), a = A[ak]({ l: [...list], W, H, v: q >> 1 }), th = H * .0035, under = [], items = [], words = [];
    const P = (c, o = {}) => ({ id: uid(), kind: 'photo', x: c.x, y: c.y, w: c.w, h: c.h, rot: 0, photo: c.id, px: .5, py: .4, zoom: 1, shape: c.shape || 'rect', border: 0, borderColor: t.mat, shadow: 0, bw: false, fade: 0, blur: 0, opacity: 1, ...o });
    if (t.paper) { const k = Math.max(W / 3, H); under.push(art(t.paper, (W - 3 * k) / 2, (H - k) / 2, 3 * k, k)); }   // covers the sheet, never squeezed
    for (const b of a.panel || []) { under.push(block(b, t.panel)); if (a.panelLines) under.push(block(R(b.x, b.y + H * .018, b.w, th), t.gold), block(R(b.x, b.y + b.h - H * .018 - th, b.w, th), t.gold)); }
    for (const b of a.frame || []) under.push(...lines(b, th, t.gold), ...lines(grow(b, -H * .012), th * .45, t.gold));
    /* flowers grow out of the sheet's (or page's) corners, under the photos */
    if (t.flower) for (const [x, y, k, rt] of a.flowers || []) { const s = H * .5 * k, right = rt ?? x > W * .4, low = y > H / 2, r = right ? (low ? 180 : 90) : low ? 270 : 0; under.push(art(t.flower, right ? x - s : x, low ? y - s : y, s, s, { rot: r === 270 ? -90 : r })); }
    if (a.gaps) under.push(block(a.gaps, t.gold));
    (a.full || []).forEach(c => items.push(P(c)));
    if (a.rule) items.push(block(R(0, a.rule, W, H * .012), t.gold));
    if ((a.full || []).length && (ak === 'side' || ak === 'overlap')) { const e = a.full[0]; items.push(block(R(e.x + e.w - H * .006, 0, H * .012, H), t.gold)); }
    for (const c of a.big || []) {
      if (a.halo) { const k = a.halo, sh = { shape: c.shape }, o = H * .022 * k; under.push(block(grow(c, o + th * 1.6), t.gold, sh), block(grow(c, o), t.bg, sh)); items.push(P(c)); }
      else { if (a.ring) items.push(...lines(grow(c, H * .022), th, t.gold)); items.push(P(c, { shadow: H * .006 })); }
    }
    (a.cells || []).forEach(c => items.push(P(c, { shadow: H * .004 })));   // plain boxes, no white border
    (a.over || []).forEach(c => items.push(P(c, { shadow: H * .008 })));
    if (a.title) {
      const [cx, y, k] = a.title, dark = (a.panel || []).some(b => cx > b.x && cx < b.x + b.w && y > b.y && y < b.y + b.h) && /^#(8c|5a)/.test(t.panel), ink = dark ? '#f3dfa9' : t.ink;
      const one = makeText('script', cx, y, H, t.words[0]); Object.assign(one, { color: ink, size: H * .078 * k }); fitText(one); const room = 1.84 * Math.min(cx, W - cx); if (one.w > room) { one.size *= room / one.w; fitText(one); } one.x = cx - one.w / 2;
      const two = makeText('modern', cx, y + H * .098 * k, H, t.words[1]); Object.assign(two, { color: ink, size: H * .0155 * Math.min(1.3, k), weight: 400 }); fitText(two); if (two.w > room) { two.size *= room / two.w; fitText(two); } two.x = cx - two.w / 2; words.push(one, two);
      if (k >= 1.3) words.push(art('flourish', cx - H * .2, y + H * .165 * k, H * .4, H * .06));
    }
    const out = [...under, ...items, ...words]; if (q % 2) mirror(out, W);
    return { bg: t.bg, items: out };
  } };
})();
