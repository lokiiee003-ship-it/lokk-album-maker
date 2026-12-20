/* More box sets: photo places of every form (circles, petals, wedges, honeycomb, letters, torn and brushed edges ...).
   A place is either a plain shape or 'p:' + a path in a 0..1 box, so it can be stretched like any other box.
   BOXSETS = [Kanglish name, English name, kind, (area with margin, gap, whole page, side) => places].
   Extra keys of a place: rot (tilt), lift (framed print with shadow), deco (colour block), art (ornament), text, mask. */
const BOXSETS = (() => {
  const PI = Math.PI, TAU = 2 * PI, sin = Math.sin, cos = Math.cos;
  let seed = 11; const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647); };
  const n4 = v => +v.toFixed(4);

  /* ---------- geometry: a form is a list of points; .holes = forms cut out of it ---------- */
  const R = (x, y, w, h, o) => ({ x, y, w, h, ...o }), at = (b, x, y, w, h, o) => R(b.x + b.w * x, b.y + b.h * y, b.w * w, b.h * h, o);
  const rect = b => [[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.h], [b.x, b.y + b.h]];
  const grow = (b, d) => R(b.x - d, b.y - d, b.w + 2 * d, b.h + 2 * d);
  const circ = (x, y, r, ry = r, n = 160) => Array.from({ length: n }, (_, i) => [x + r * cos(i * TAU / n), y + ry * sin(i * TAU / n)]);
  const ngon = (x, y, r, n, a = 0) => Array.from({ length: n }, (_, i) => [x + r * cos(a + i * TAU / n), y + r * sin(a + i * TAU / n)]);
  const arc = (x, y, r, a0, a1, n = 24) => Array.from({ length: n + 1 }, (_, i) => [x + r * cos(a0 + (a1 - a0) * i / n), y + r * sin(a0 + (a1 - a0) * i / n)]);
  /* box with its own corner radius each: top left, top right, bottom right, bottom left */
  const corners = (b, [p, q, r, s]) => { const m = Math.min(b.w, b.h) / 2, f = v => Math.min(m, v), [x, y, X, Y] = [b.x, b.y, b.x + b.w, b.y + b.h]; p = f(p); q = f(q); r = f(r); s = f(s);
    return [...(p ? arc(x + p, y + p, p, PI, 1.5 * PI, 40) : [[x, y]]), ...(q ? arc(X - q, y + q, q, 1.5 * PI, TAU, 40) : [[X, y]]), ...(r ? arc(X - r, Y - r, r, 0, PI / 2, 40) : [[X, Y]]), ...(s ? arc(x + s, Y - s, s, PI / 2, PI, 40) : [[x, Y]])]; };
  const pill = b => corners(b, [99, 99, 99, 99]), archP = b => corners(b, [99, 99, 0, 0]);
  /* keeps the part where nx*x + ny*y <= c */
  function half(P, nx, ny, c) {
    const out = [], d = p => nx * p[0] + ny * p[1] - c;
    P.forEach((p, i) => { const q = P[(i + 1) % P.length], a = d(p), b = d(q); if (a <= 0) out.push(p); if (a < 0 !== b < 0 && a !== b) { const t = a / (a - b); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } });
    return out;
  }
  /* cuts a form along the line p-q, g apart: [left side, right side] seen from p to q */
  function cut(P, p, q, g = 0) { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = (q[1] - p[1]) / l, ny = -(q[0] - p[0]) / l, c = nx * p[0] + ny * p[1]; return [half(P, -nx, -ny, -c - g / 2), half(P, nx, ny, c - g / 2)]; }
  const cuts = (P, lines, g) => lines.reduce((L, [p, q]) => L.flatMap(x => cut(x, p, q, g)), [P]).filter(x => x.length > 2);
  const inset = (P, d) => { const s = area(P) < 0 ? -1 : 1; return P.reduce((r, p, i) => { const q = P[(i + 1) % P.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 1e-9) return r; const nx = s * (q[1] - p[1]) / l, ny = -s * (q[0] - p[0]) / l; return half(r, nx, ny, nx * p[0] + ny * p[1] - d); }, P); };
  const area = P => P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
  const clip = (P, b) => half(half(half(half(P, 1, 0, b.x + b.w), -1, 0, -b.x), 0, 1, b.y + b.h), 0, -1, -b.y);
  const inside = (p, Q) => { let k = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) if (Q[i][1] > p[1] !== Q[j][1] > p[1] && p[0] < (Q[j][0] - Q[i][0]) * (p[1] - Q[i][1]) / (Q[j][1] - Q[i][1]) + Q[i][0]) k = !k; return k; };
  /* A without B: the biggest piece that is left */
  function minus(A, B) {
    if (area(A) < 0) A = [...A].reverse(); if (area(B) < 0) B = [...B].reverse();
    const walk = [], X = [];
    A.forEach((a, i) => {
      const b = A[(i + 1) % A.length], hit = []; walk.push({ p: a });
      for (let j = 0; j < B.length; j++) {
        const c = B[j], d = B[(j + 1) % B.length], D = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]); if (Math.abs(D) < 1e-12) continue;
        const t = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / D, u = ((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / D;
        if (t >= 0 && t < 1 && u >= 0 && u < 1) hit.push({ t, x: { p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], s: j + u, out: D > 0 ? false : true } });
      }
      hit.sort((m, n) => m.t - n.t).forEach(h => { walk.push(h.x); X.push(h.x); });
    });
    if (!X.length) { if (inside(A[0], B)) return []; if (inside(B[0], A)) { const r = [...A]; r.holes = [B]; return r; } return A; }
    X.forEach(x => { const i = walk.indexOf(x), nx = walk[(i + 1) % walk.length].p; x.out = !inside([(x.p[0] + nx[0]) / 2, (x.p[1] + nx[1]) / 2], B); });   // leaving B here?
    const done = new Set(), pieces = [];
    for (const s of X.filter(x => x.out)) {
      if (done.has(s)) continue; const P = []; let cur = s;
      for (let guard = 0; guard < 50 && cur && !done.has(cur); guard++) {
        done.add(cur); P.push(cur.p); let i = walk.indexOf(cur), e;
        for (;;) { i = (i + 1) % walk.length; e = walk[i]; P.push(e.p); if (e.s != null) break; }
        const N = B.length, next = X.filter(x => x.out).map(x => ({ x, d: ((e.s - x.s) % N + N) % N })).sort((m, n) => m.d - n.d)[0]; if (!next) break;   // back along B to the next way out
        for (let j = Math.floor(e.s), k = e.s - j; k < next.d; j--, k++) P.push(B[(j % N + N) % N]);
        cur = next.x;
      }
      pieces.push(P);
    }
    return pieces.sort((m, n) => Math.abs(area(n)) - Math.abs(area(m)))[0] || [];
  }
  /* a place from a form */
  function cell(P, o) {
    if (!P || P.length < 3) return null; const xs = P.map(p => p[0]), ys = P.map(p => p[1]), x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x, h = Math.max(...ys) - y;
    const d = Q => 'M' + Q.map(p => n4((p[0] - x) / w) + ' ' + n4((p[1] - y) / h)).join('L') + 'Z', way = area(P) < 0;
    return { x, y, w, h, shape: 'p:' + d(P) + (P.holes || []).map(H => d(area(H) < 0 === way ? [...H].reverse() : H)).join(''), ...o };
  }
  const cells = (L, o) => L.map(P => cell(P, o)).filter(Boolean);
  const ring = (P, d, color) => { const r = [...P]; r.holes = [inset(P, d)]; return cell(r, { deco: color }); };   // a line all around
  const scale = (P, k, [x, y]) => P.map(p => [x + (p[0] - x) * k, y + (p[1] - y) * k]);

  /* ---------- more shapes for every photo (Shape list): drawn here ---------- */
  const unit = (id, name, ...forms) => { const all = forms.flat(), xs = all.map(p => p[0]), ys = all.map(p => p[1]), x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x, h = Math.max(...ys) - y; Render.SHAPES[id] = name; Render.PATHS[id] = forms.map(F => 'M' + F.map(p => n4((p[0] - x) / w) + ' ' + n4((p[1] - y) / h)).join('L') + 'Z').join(''); };
  const polar = (f, n = 260) => Array.from({ length: n }, (_, i) => { const a = i * TAU / n, r = f(a); return [r * cos(a), r * sin(a)]; });
  const heartP = (b, n = 180) => { const P = Array.from({ length: n }, (_, i) => { const t = i * TAU / n; return [16 * sin(t) ** 3, -(13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t))]; }); const xs = P.map(p => p[0]), ys = P.map(p => p[1]), x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x, h = Math.max(...ys) - y; return P.map(p => [b.x + (p[0] - x) / w * b.w, b.y + (p[1] - y) / h * b.h]); };
  /* a rough line: n steps of 0..1, big waves with small teeth */
  const rough = (n, big, small) => { const a = rnd(0, 9), c = rnd(0, 9), out = []; let v = 0; for (let i = 0; i <= n; i++) { const t = i / n; v = v * .55 + rnd(-1, 1) * .45; out.push(Math.max(0, Math.min(1, .5 + big * (sin(t * 5 + a) * .6 + sin(t * 11 + c) * .4) + small * v))); } return out; };
  const one = { x: 0, y: 0, w: 1, h: 1 };
  unit('heart', 'Heart', heartP(one)); unit('diamond', 'Diamond', [[.5, 0], [1, .5], [.5, 1], [0, .5]]); unit('hexagon', 'Hexagon', ngon(0, 0, 1, 6)); unit('octagon', 'Octagon', ngon(0, 0, 1, 8, PI / 8));
  unit('star', 'Star', Array.from({ length: 10 }, (_, i) => { const a = -PI / 2 + i * PI / 5, r = i % 2 ? .46 : 1; return [r * cos(a), r * sin(a)]; }));
  unit('tri', 'Triangle', [[.5, 0], [1, 1], [0, 1]]); unit('drop', 'Three round corners', corners(one, [.5, .5, 0, .5])); unit('petal', 'Petal', corners(one, [.5, 0, .5, 0])); unit('window', 'Temple window', [[0, 1], [0, .38], ...Array.from({ length: 30 }, (_, i) => { const t = i / 29; return [.5 * t, .38 - .38 * (sin(t * PI / 2) * .72 + t ** 5 * .28)]; }), ...Array.from({ length: 30 }, (_, i) => { const t = 1 - i / 29; return [1 - .5 * t, .38 - .38 * (sin(t * PI / 2) * .72 + t ** 5 * .28)]; }), [1, .38], [1, 1]]);
  unit('flower', 'Flower', polar(a => .78 + .22 * Math.abs(cos(4 * a)))); unit('cloud', 'Cloud', polar(a => .72 + .2 * Math.abs(sin(3.5 * a + 1.2)) + .08 * cos(2 * a)).map(([x, y]) => [x * 1.5, y]));
  unit('stamp', 'Stamp', [[0, 0, 1, 0], [1, 0, 0, 1], [1, 1, -1, 0], [0, 1, 0, -1]].flatMap(([x, y, dx, dy]) => Array.from({ length: 12 }, (_, i) => { const t = (i + .5) / 12, r = .022, cx = x + dx * t, cy = y + dy * t, a = Math.atan2(dy, dx); return arc(cx, cy, r, a + PI, a, 8).map(p => p); }).flat()));
  const waveP = (b, k = .16) => { const n = 60, L = [], Q = []; for (let i = 0; i <= n; i++) { const t = i / n, d = k * .5 * (1 - sin(t * TAU + PI * .15)); L.push([b.x + b.w * d, b.y + b.h * t]); Q.push([b.x + b.w * (1 - k + d), b.y + b.h * t]); } return [...Q.reverse(), ...L]; };
  unit('wave', 'Wave', waveP(one, .3)); unit('bow', 'Bow', [[0, 0], ...arc(.3, .1, .16, PI * .72, PI * .3, 14).map(([x, y]) => [x, y + .08]), [1, -.25], [1, .62], ...arc(.7, .72, .16, PI * 1.72, PI * 1.3, 14).map(([x, y]) => [x, y - .08]), [0, 1.08]]);
  const blobs = polar(a => .62 + .1 * sin(2 * a + .6) + .09 * sin(3 * a + 2) + .03 * sin(5 * a));
  unit('blob', 'Liquid', blobs.map(([x, y]) => [x * 1.25, y]), circ(.3, -.86, .07, .07, 40), circ(1, -.42, .13, .13, 40), circ(-.45, .84, .05, .05, 40));
  (() => { const L = []; let a = 0; while (a < TAU - .2) { const w = rnd(.22, .42); L.push([a + w / 2, w, rnd(.12, .5)]); a += w; }
    unit('splash', 'Splash', polar(t => L.reduce((s, [c, w, h]) => { let d = Math.abs(t - c); d = Math.min(d, TAU - d); return d < w / 2 ? s + h * cos(d / w * PI) ** 1.5 : s; }, .6), 420), ...[[.95, -.75, .07], [-1.05, .5, .06], [.75, .98, .08], [-.6, -1, .05]].map(([x, y, r]) => circ(x, y, r, r, 30))); })();
  unit('rough', 'Rough edges', polar((() => { const a = rough(420, .12, .34); return t => { const i = Math.min(419, Math.floor(t / TAU * 420)), s = i > 400 ? (420 - i) / 20 : 1, e = a[i] * s + a[0] * (1 - s), c = Math.max(Math.abs(cos(t)), Math.abs(sin(t))); return (.82 + .2 * e) / c ** .72; }; })(), 420));
  (() => { const n = 70, L = [], Q = []; for (let i = 0; i < n; i++) { const t = i / (n - 1), e = .22 * Math.abs(2 * t - 1) ** 3, a = e + rnd(0, 1) ** 2.4 * .2, c = e + rnd(0, 1) ** 2.4 * .2; L.push([a, t], [Math.max(0, a + rnd(-.02, .05)), t + .6 / n]); Q.push([1 - c, t], [1 - c - rnd(-.02, .05), t + .6 / n]); } unit('brush', 'Brush paint', [...Q, ...L.reverse()]); })();
  const ragged = (b, side, depth, big = .7, small = .9, n = 130) => { const e = rough(n, big * .4, small * .7), q = e.map((v, i) => side === 'L' ? [b.x + b.w * depth * v, b.y + b.h * i / n] : [b.x + b.w * (1 - depth * v), b.y + b.h * i / n]); return side === 'L' ? [[b.x + b.w, b.y], [b.x + b.w, b.y + b.h], ...q.reverse()] : [[b.x, b.y], ...q, [b.x, b.y + b.h]]; };
  unit('tornR', 'Torn edge right', ragged(one, 'R', .14)); unit('tornL', 'Torn edge left', ragged(one, 'L', .14));
  /* soft fade masks (alpha) */
  const FADES = { fadeB: ['x1="0" y1="0" x2="0" y2="1"', 'Fade'], fadeT: ['x1="0" y1="1" x2="0" y2="0"', 'Fade top'], fadeL: ['x1="1" y1="0" x2="0" y2="0"', 'Fade left'], fadeR: ['x1="0" y1="0" x2="1" y2="0"', 'Fade right'] };
  const MASKS = Object.entries(FADES).map(([id, [d, name]]) => ({ id: 'mk_' + id, name, group: 'frame', w: 100, h: 100, url: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="800" height="800" preserveAspectRatio="none"><defs><linearGradient id="a" ${d}><stop offset=".45" stop-color="#000"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient></defs><rect width="100" height="100" fill="url(#a)"/></svg>`) }));

  /* ---------- helpers for the sets ---------- */
  const row = (b, fr, g) => { const t = fr.reduce((a, x) => a + x, 0), w = b.w - g * (fr.length - 1); let x = b.x; return fr.map(f => { const c = R(x, b.y, w * f / t, b.h); x += c.w + g; return c; }); };
  const col = (b, fr, g) => { const t = fr.reduce((a, x) => a + x, 0), h = b.h - g * (fr.length - 1); let y = b.y; return fr.map(f => { const c = R(b.x, y, b.w, h * f / t); y += c.h + g; return c; }); };
  const ones = n => Array(n).fill(1), grid = (b, r, c, g) => col(b, ones(r), g).flatMap(x => row(x, ones(c), g));
  const mid = b => [b.x + b.w / 2, b.y + b.h / 2], rad = b => Math.min(b.w, b.h) / 2, sq = (b, w = 1, h = 1) => { const k = Math.min(b.w / w, b.h / h), [x, y] = mid(b); return R(x - w * k / 2, y - h * k / 2, w * k, h * k); };   // biggest w:h box in the middle
  const O = (x, y, r, o) => R(x - r, y - r, 2 * r, 2 * r, { shape: 'circle', ...o });
  /* ring piece between two radii, sides g apart */
  const wedge = (x, y, r0, r1, a0, a1, g) => { const d = r => Math.asin(Math.min(.9, g / 2 / Math.max(r, g))), e = Math.max(r0, g * .5 / Math.max(.05, sin((a1 - a0) / 2))); return [...arc(x, y, r1, a0 + d(r1), a1 - d(r1), 50), ...(r0 > 0 ? arc(x, y, r0, a1 - d(r0), a0 + d(r0), 30) : [[x + e * cos((a0 + a1) / 2), y + e * sin((a0 + a1) / 2)]])]; };
  /* forms lying over each other, the last one on top: the lower ones are cut, g apart */
  const pile = (L, g) => L.map((f, i) => L.slice(i + 1).reduce((P, t) => P.length ? minus(P, t(g)) : P, f(0)));
  const ball = (x, y, r) => g => circ(x, y, r + g), slab = b => g => rect(grow(b, g));
  const T = (text, cx, y, size, preset = 'script', color) => ({ text, cx, y, size, preset, color }), deco = (c, color, o) => ({ ...c, deco: color, ...o });
  const print = (b, x, y, w, h, rot = 0, o) => at(b, x, y, w, h, { rot, lift: 1, ...o }), A = (art, x, y, w, h, o) => R(x, y, w, h, { art, ...o });
  const GOLD = '#b8893b', L = []; const add = (kn, en, kind, fn) => L.push([kn, en, kind, fn]);
  const poly = (b, pts) => pts.map(([x, y]) => [b.x + b.w * x, b.y + b.h * y]);

  /* ---------- from the box ideas ---------- */
  add('Diagonal + circle', 'Diagonal + circle', 'idea', (b, g, P) => { const r = P.h * .25, x = P.x + P.w * .5, y = P.y + P.h * .57; return [cell(minus(poly(P, [[0, 0], [1, 0], [1, .32], [0, .8]]), circ(x, y, r + (g || P.h * .008)))), O(x, y, r)]; });
  add('Half page + chikka', 'Half page + small', 'idea', (b, g, P, s) => { const k = s === 'L', big = at(P, k ? 0 : .46, 0, .54, 1), sm = at(P, k ? .38 : .24, .66, .38, .25); return [cell(minus(rect(big), rect(grow(sm, g || P.h * .008)))), sm, T('Pre Wedding', P.x + P.w * (k ? .78 : .22), P.y + P.h * .14, P.h * .085)]; });
  add('4 diamond', '4 diamonds', 'idea', (b, g, P) => { const d = P.h * .3, x = P.x + P.w * .56, y = P.y + P.h * .46, e = d + g / 1.42; return cells([[0, -e], [-e, 0], [e, 0], [0, e]].map(([p, q]) => clip(ngon(x + p, y + q, d, 4), P))); });
  add('5 bubbles', '5 bubbles', 'idea', (b, g, P) => cells(pile([[.62, .24, .2], [.83, .37, .17], [.66, .56, .15], [.84, .76, .2], [.32, .52, .42]].map(([x, y, r]) => ball(P.x + P.w * x, P.y + P.h * y, P.h * r)), g * .5)));
  add('4 patti + title', '4 strips + title', 'idea', (b, g, P) => { const e = g * .35, q = [[0, .21], [.21, .12], [.33, .2], [.7, .3]]; return [...q.map(([y, h], i) => R(P.x, P.y + P.h * y, P.w, P.h * h - (i < 2 ? e : 0))), T('Forever with you', P.x + P.w / 2, P.y + P.h * .56, P.h * .075)]; });
  add('Heart collage 18', 'Heart collage 18', 'idea', (b, g) => { const q = sq(b, 37, 31), k = q.w / 37, e = g * .3 / k; return [[5, 0, 5, 4], [2, 1.5, 3, 2.5], [0, 4, 10, 9], [1, 13, 3, 3], [4, 13, 6, 6], [6.5, 19, 3.5, 4], [10, 3, 6, 4], [21, 3, 6, 4], [10, 7, 17, 18], [27, 0, 5, 4], [32, 1.5, 3, 2.5], [27, 4, 10, 9], [27, 13, 6, 6], [33, 13, 3, 3], [27, 19, 3.5, 4], [12, 25, 3.5, 3.5], [15.5, 25, 6, 5.5], [21.5, 25, 3.5, 3.5]].map(([x, y, w, h]) => R(q.x + (x + e / 2) * k, q.y + (y + e / 2) * k, (w - e) * k, (h - e) * k)); });
  add('Pie 8', 'Pie 8', 'idea', (b, g) => { const [x, y] = mid(b), r = rad(b) * .96; return cells([1, .84, 1, .95, .7, 1, 1, .92].map((k, i) => { const a = i * PI / 4, o = i === 6 ? r * .06 : 0, m = a + PI / 8; return wedge(x + o * cos(m), y + o * sin(m), 0, r * k - o, a, a + PI / 4, g * .7); })); });
  add('5 fold', '5 folded', 'idea', (b, g) => { const w = (b.w - 4 * g) / 5, t = [[0, .03], [.03, .1], [.1, .1], [.1, .03], [.03, 0]]; return cells(t.map(([p, q], i) => { const x = b.x + i * (w + g); return [[x, b.y + b.h * p], [x + w, b.y + b.h * q], [x + w, b.y + b.h * (1 - q)], [x, b.y + b.h * (1 - p)]]; })); });
  add('Dodda circle + chikka', 'Big circle + small', 'idea', (b, g) => { const q = sq(b), r = q.w * .46, x = q.x + r, y = q.y + r, s = q.w * .24, X = q.x + q.w - s, Y = q.y + q.h - s; return [cell(minus(circ(x, y, r), circ(X, Y, s + (g || q.w * .012)))), O(X, Y, s)]; });
  add('Diamond + line', 'Diamond + line', 'idea', (b, g, P) => { const [x, y] = mid(b), r = rad(b), D = ngon(x, y, r * .86, 4); return [deco(cell(poly(R(x - r * 1.5, y - r * .62, r * .8, r * .62), [[1, 0], [0, .78], [0, 1]])), '@accent'), deco(cell(poly(R(x + r * .7, y, r * .8, r * .62), [[0, 1], [1, .22], [1, 0]])), '@accent'), ring(ngon(x, y, r, 4), r * .018, GOLD), cell(D)]; });
  add('Capsule + line', 'Capsule + line', 'idea', (b, g, P) => { const q = sq(b, .74, 1), c = grow(q, -q.h * .045), s = q.h * .12; return [ring(pill(q), q.h * .006, GOLD), { ...c, shape: 'capsule' }, A('orn8', q.x - s / 2, q.y + q.h * .42 - s / 2, s, s, { tint: GOLD }), A('orn8', q.x + q.w - s / 2, q.y + q.h * .6 - s / 2, s, s, { tint: GOLD })]; });
  add('4 petal', '4 petals', 'idea', (b, g) => { const [x, y] = mid(b), r = rad(b) * .47, d = rad(b) * .53, C = [0, 1, 2, 3].map(i => [x + d * cos(i * PI / 2 - PI / 2), y + d * sin(i * PI / 2 - PI / 2)]); return cells(C.map((c, i) => { const n = C[(i + 1) % 4]; return minus(circ(c[0], c[1], r), circ(n[0], n[1], r + (g * .6 || .001))); })); });
  add('Circle + 2 leaf', 'Circle + 2 leaves', 'idea', (b, g) => { const q = sq(b), h = (q.w - g) / 2, r = h * .5, c = [q.x + q.w * .5, q.y + r]; return [cell(minus(corners(R(q.x + h + g, q.y, h, q.h), [0, h * .5, 0, h * .5]), circ(c[0], c[1], r + (g || q.w * .01)))), O(c[0], c[1], r), cell(corners(R(q.x, q.y + h + g, h, h), [h * .5, 0, h * .5, 0]))]; });
  add('L box 4', 'L box 4', 'idea', (b, g) => { const [l, r] = row(b, [1, 1.1], g * 1.6), up = at(l, .42, 0, .58, .68), lo = at(l, 0, .42, 1, .58), [t, d] = col(r, [1, 1.1], g), c = [t.x + t.h * .46, t.y + t.h * .5, t.h * .46]; return [up, cell(minus(rect(lo), rect(grow(up, g || b.h * .008)))), cell(minus(rect(at(t, .25, .06, .75, .84)), circ(c[0], c[1], c[2] + (g * .6 || b.h * .008)))), O(...c), d]; });
  add('Ring 7 + 1', 'Ring 7 + 1', 'idea', (b, g) => { const [x, y] = mid(b), r = rad(b); return [O(x, y, r * .48), ...cells([0, 1, 2, 3, 4, 5, 6].map(i => wedge(x, y, r * .48 + (g * .6 || r * .01), r, (112.5 + i * 45) * PI / 180, (157.5 + i * 45) * PI / 180, g * .8)))]; });
  add('Ring 6 + title', 'Ring 6 + title', 'idea', (b, g) => { const [x, y] = mid(b), r = rad(b); return [...cells([0, 1, 2, 3, 4, 5].map(i => wedge(x, y, r * .47, r, (135 + i * 45) * PI / 180, (180 + i * 45) * PI / 180, g))), T('Love', x, y - r * .12, r * .26)]; });
  add('5 patti step', '5 panels', 'idea', (b, g) => row(b, ones(5), g).map((c, i) => { const k = [.74, .87, 1, .87, .74][i]; return R(c.x, c.y + c.h * (1 - k) / 2, c.w, c.h * k); }));
  add('3 octagon', '3 octagons', 'idea', (b, g) => { const q = sq(b, 1.16, 1), k = q.h, o = (x, y, r) => e => ngon(q.x + x * k, q.y + y * k, r * k + e * 1.08, 8, PI / 8); return cells(pile([o(.73, .42, .42), o(.36, .56, .34), o(.72, .77, .23)], g * .5)); });
  add('3 round step', '3 rounded steps', 'idea', (b, g) => row(b, [1, 1.16, 1], g).map((c, i) => at(c, 0, [.25, 0, .09][i], 1, [.75, 1, .75][i], { shape: 'round' })));
  add('4 odaada photos', '4 tilted', 'idea', b => [print(b, .02, .07, .25, .84, -3), print(b, .25, .02, .25, .84, 2), print(b, .73, .06, .25, .84, 2.5), print(b, .49, .1, .25, .86, -1.5)]);
  add('5 + circle', '5 + circle', 'idea', (b, g) => { const [t, d] = col(b, [1, 1.2], g), [p, q] = row(t, [1.35, 1], g), [r, s] = row(d, [1, 1.25], g), u = col(s, [1, 1.3], g), [x, y] = mid(b), k = b.h * .22; return [...cells([p, q, r, ...u].map(c => minus(rect(c), circ(x, y, k + (g || b.h * .008))))), O(x, y, k)]; });
  add('Pinwheel 8', 'Pinwheel 8', 'idea', (b, g) => { const [x, y] = mid(b), r = rad(b) * .98, s = r / 1.42, F = [...Array(8).keys()].map(i => { const a = i * PI / 4 - PI / 2, e = g * .7, p = [[0, 0], [s, 0], [s, s], [0, s]].map(([u, v]) => [x + u * cos(a) - v * sin(a), y + u * sin(a) + v * cos(a)]); return { p, big: [[-e, -e], [s + e, -e], [s + e, s + e], [-e, s + e]].map(([u, v]) => [x + u * cos(a) - v * sin(a), y + u * sin(a) + v * cos(a)]) }; }); return cells(F.map((f, i) => minus(f.p, F[(i + 1) % 8].big))); });
  add('4 fade', '4 fading', 'idea', (b, g) => row(b, ones(4), g).map(c => ({ ...c, mask: 'mk_fadeB' })));
  add('3 wave', '3 waves', 'idea', (b, g, P) => { const w = (P.w - 2 * g) / 2.5; return cells([0, 1, 2].map(i => { const k = .26, c = R(P.x + i * (w * (1 - k) + g), P.y, w, P.h); return waveP(c, k); })); });
  add('Torn half + 3 bubbles', 'Torn half + 3 bubbles', 'idea', (b, g, P, s) => { const k = s === 'L', X = v => P.x + P.w * (k ? 1 - v : v); seed = 77; return [cell(ragged(at(P, k ? 0 : .5, 0, .5, 1), k ? 'R' : 'L', .16)), ...cells(pile([ball(X(.29), P.y + P.h * .42, P.h * .3), ball(X(.1), P.y + P.h * .48, P.h * .12), ball(X(.16), P.y + P.h * .72, P.h * .19)], g * .4))]; });
  add('Half circle 3', 'Half circle 3', 'idea', (b, g, P, s) => { const k = s === 'L', x = P.x + (k ? P.w : 0), y = P.y + P.h / 2, r = P.h * .46, o = k ? PI : 0; return [cell(clip(circ(x, y, r), P)), ...cells([-1, 0, 1].map(i => clip(wedge(x, y, r + (g || P.h * .01), P.h * .98, o + (i * 40 - 20) * PI / 180, o + (i * 40 + 20) * PI / 180, g), P)))]; });
  add('Wedding story 5', 'Wedding story 5', 'idea', (b, g) => { const q = at(b, 0, .17, 1, .83), c = sq(q, 1.35, 1), m = c.x + c.w * .42, e = g * .5, h = c.h; return [R(c.x + c.w * .15, c.y, c.w * .27 + c.w * .12 - e, h * .46 - e), R(c.x + c.w * .54 + e, c.y + h * .16, c.w * .3, h * .3 - e), R(c.x, c.y + h * .46 + e, c.w * .42 - e, h * .4), R(m + e, c.y + h * .46 + e, c.w * .58 - e, h * .25), R(m + e, c.y + h * .71 + 2 * e, c.w * .34, h * .29 - 2 * e), T('Wedding Story', b.x + b.w / 2, b.y, b.h * .085)]; });
  add('3 tape photos', '3 taped prints', 'idea', (b, g, P) => { const c = [[.5, 0, .42, .5], [.5, .52, .42, .48], [.1, .22, .44, .56]]; return [...c.map(([x, y, w, h]) => print(b, x, y, w, h)), ...[[.44, .2], [.5, .72]].map(([x, y], i) => deco(at(b, x, y, .12, .05, { rot: i ? 4 : -5 }), '@light', { opacity: .8, top: 1 }))]; });
  add('3 frame + circle', '3 frames + circle', 'idea', (b, g) => { const q = sq(b, 1, 1.02), s = q.w; return [O(q.x + s * .68, q.y + s * .42, s * .31, { lift: 1 }), print(q, .2, 0, .35, .46), print(q, 0, .39, .47, .33), print(q, .36, .58, .33, .42)]; });
  add('Diamond + circle', 'Diamond + circle', 'idea', (b, g) => { const q = sq(b, 1.5, 1), k = q.h, c = [q.x + k * 1.14, q.y + k * .5, k * .36]; return [cell(minus(ngon(q.x + k * .5, q.y + k * .5, k * .5, 4), circ(c[0], c[1], c[2] + (g * .6 || k * .01)))), O(...c)]; });
  add('3 saalu', '3 in a row', 'idea', (b, g) => { const s = Math.min((b.w - 2 * g) / 3, b.h), [x, y] = mid(b); return [-1, 0, 1].map(i => R(x - s / 2 + i * (s + g), y - s / 2, s, s)); });
  add('3 madhya uddha', '3, tall middle', 'idea', (b, g) => row(b, [1, 1.3, 1], g).map((c, i) => i === 1 ? c : at(c, 0, .18, 1, .64)));
  add('Whirl 5', 'Whirl 5', 'idea', (b, g) => { const q = sq(b, 1.2, 1), x = q.w * .3, y = q.h * .3, e = g / 2; return [R(q.x, q.y, q.w - x - e, y - e), R(q.x + q.w - x + e, q.y, x - e, q.h - y - e), R(q.x + x + e, q.y + q.h - y + e, q.w - x - e, y - e), R(q.x, q.y + y + e, x - e, q.h - y - e), R(q.x + x + e, q.y + y + e, q.w - 2 * x - 2 * e, q.h - 2 * y - 2 * e)]; });
  add('Cluster 7', 'Cluster 7', 'idea', (b, g) => { const q = sq(b, 1.1, 1), m = [.35, .3, .3, .4], e = g; return [m, [.4, 0, .4, .3 - e / q.h], [.65 + e / q.w, .3, .35 - e / q.w, .28], [.65 + e / q.w, .58 + e / q.h, .27, .26], [.24, .7 + e / q.h, .41, .3 - e / q.h], [0, .42, .35 - e / q.w, .28], [.07, .13, .28 - e / q.w, .29 - e / q.h]].map(c => at(q, ...c)); });
  add('Dodda + 3 + 3', 'Big + 3 each side', 'idea', (b, g) => { const [l, m, r] = row(b, [1, 3, 1], g); return [m, ...col(l, ones(3), g), ...col(r, ones(3), g)]; });
  add('Dodda + agala + 2', 'Big + wide + 2', 'idea', (b, g) => { const [l, r] = row(b, [1, 1.05], g), [t, d] = col(r, ones(2), g); return [l, t, ...row(d, ones(2), g)]; });
  add('Birthday steps 8', 'Birthday steps 8', 'idea', (b, g) => { const q = sq(b, 5, 4), u = q.w / 5, e = g / 2, c = (x, y, w, h) => R(q.x + x * u + e, q.y + y * u + e, w * u - 2 * e, h * u - 2 * e); return [c(1, 0, 2, 2), c(3, 0, 2, 2), c(0, 1, 1, 1), c(0, 2, 1, 1), c(1, 2, 2, 2), c(3, 2, 1, 1), c(4, 2, 1, 1), c(3, 3, 2, 1)]; });
  add('3 round metlu', '3 rising', 'idea', (b, g) => row(b, ones(3), g).map((c, i) => at(c, 0, .3 - i * .15, 1, .7, { shape: 'round' })));
  add('Brush + 2 circle', 'Brush edge + 2 circles', 'idea', (b, g, P, s) => { const k = s === 'L', X = v => P.x + P.w * (k ? 1 - v : v); seed = 911; return [cell(ragged(at(P, k ? 0 : .52, 0, .48, 1), k ? 'R' : 'L', .34, 1.1, 1.3, 70)), ...cells(pile([ball(X(.22), P.y + P.h * .38, P.h * .28), ball(X(.36), P.y + P.h * .68, P.h * .2)], g * .4))]; });
  const honey = (b, g, C, rows = 1) => { const xs = C.map(c => c[0]), ys = C.map(c => c[1]), x0 = Math.min(...xs) - 1, x1 = Math.max(...xs) + 1, y0 = Math.min(...ys) - .866, y1 = Math.max(...ys) + .866, q = sq(b, x1 - x0, y1 - y0), k = q.w / (x1 - x0); return cells(C.map(([x, y]) => ngon(q.x + (x - x0) * k, q.y + (y - y0) * k, k - g * .58, 6))); };
  add('4 hexagon', '4 hexagons', 'idea', (b, g) => honey(b, g, [[0, 0], [1.5, -.866], [1.5, .866], [3, 0]]));
  add('Zigzag 4', 'Zigzag 4', 'idea', (b, g) => { const Y = [[.16, .28], [.58, .42], [.72, .84]], pt = (x, y) => [b.x + b.w * x, b.y + b.h * y]; let rest = rect(b); const out = []; for (const [l, r] of Y) { const [u, d] = cut(rest, pt(0, l), pt(1, r), g); out.push(u); rest = d; } return cells([...out, rest]); });
  add('Arch + circle', 'Arch + circle', 'idea', (b, g) => { const q = sq(b, .96, 1), k = q.h, c = [q.x + k * .22, q.y + k * .34, k * .22]; return [cell(minus(corners(R(q.x + k * .26, q.y, q.w - k * .26, k), [99, 99, 0, 99]), circ(c[0], c[1], c[2] + (g * .7 || k * .012)))), O(...c)]; });
  add('Liquid', 'Liquid', 'idea', b => [R(...Object.values(sq(b, 1.35, 1)), { shape: 'blob' })]);
  add('Torn corner', 'Torn corner', 'idea', (b, g, P) => { seed = 4242; const n = 150, e = rough(n, .3, .5), Q = []; for (let i = 0; i <= n; i++) { const a = -.06 + (PI / 2 + .12) * i / n, r = (.8 + .22 * e[i]); Q.push([P.x + Math.max(0, Math.min(1, r * cos(a) * 1.08)) * P.w, P.y + Math.max(0, Math.min(1, r * sin(a) * 1.02)) * P.h]); } return [cell([[P.x, P.y], ...Q])]; });
  add('Brush paint', 'Brush paint', 'idea', b => [R(...Object.values(sq(b, 1.25, 1)), { shape: 'brush' })]);
  add('Splash', 'Splash', 'idea', b => [R(...Object.values(sq(b, 1.15, 1)), { shape: 'splash' })]);
  add('Rough edge', 'Rough edges', 'idea', b => [{ ...b, shape: 'rough' }]);
  add('Round corner 2', '2 round corners', 'idea', (b, g) => row(sq(b, 1.4, 1), ones(2), g).map((c, i) => cell(corners(c, i ? [99, 99, 99, 0] : [99, 99, 0, 99]))));
  add('3 petal uddha', '3 tall petals', 'idea', (b, g) => row(b, ones(3), g).map((c, i) => cell(corners(c, i % 2 ? [99, 99, 0, 99] : [99, 99, 99, 0]))));

  /* ---------- circles ---------- */
  add('4 circle saalu', '4 circles in a row', 'circle', (b, g) => { const r = Math.min((b.w - 3 * g) / 8, b.h / 2), [x, y] = mid(b); return [0, 1, 2, 3].map(i => O(x + (i - 1.5) * (2 * r + g), y, r)); });
  add('Circle 4 bhaaga', 'Circle in 4', 'circle', (b, g) => { const [x, y] = mid(b), r = rad(b); return cells(cuts(circ(x, y, r), [[[x, y], [x, y + 1]], [[x, y], [x + 1, y]]], g)); });
  add('Circle 3 patti', 'Circle in 3 strips', 'circle', (b, g) => { const [x, y] = mid(b), r = rad(b), C = circ(x, y, r), a = x - r / 3, c = x + r / 3; return cells([half(C, 1, 0, a - g / 2), half(half(C, -1, 0, -(a + g / 2)), 1, 0, c - g / 2), half(C, -1, 0, -(c + g / 2))]); });
  add('2 ardha circle', '2 half circles', 'circle', (b, g) => { const [x, y] = mid(b), r = rad(b); return [R(x - r - g / 2, y - r, r, 2 * r, { shape: 'dL' }), R(x + g / 2, y - r, r, 2 * r, { shape: 'dR' })]; });
  add('Flower 6 + 1', 'Flower 6 + 1', 'circle', (b, g) => { const [x, y] = mid(b), r = rad(b), c = r * .36; return [O(x, y, c), ...cells([...Array(6).keys()].map(i => { const a = i * PI / 3 - PI / 2, n = a + PI / 3, d = r * .64; return minus(minus(circ(x + d * cos(a), y + d * sin(a), r * .36), circ(x, y, c + (g * .5 || r * .01))), circ(x + d * cos(n), y + d * sin(n), r * .36 + (g * .4 || .001))); }))]; });
  add('12 tingalu + 1', '12 months + 1', 'baby', (b, g) => { const [x, y] = mid(b), r = rad(b), s = r * .185; return [O(x, y, r * .56), ...[...Array(12).keys()].map(i => { const a = i * PI / 6 - PI / 2; return O(x + (r - s) * cos(a), y + (r - s) * sin(a), s); })]; });
  add('Planet 5', 'Orbit 5', 'circle', (b, g) => { const [x, y] = mid(b), r = rad(b); return [ring(circ(x, y, r * .82), r * .008, GOLD), O(x, y, r * .54), ...[[-40, .26], [55, .22], [150, .28], [228, .2]].map(([a, k]) => O(x + r * .8 * cos(a * PI / 180), y + r * .8 * sin(a * PI / 180), r * k))]; });
  add('5 capsule', '5 capsules', 'circle', (b, g) => row(b, ones(5), g).map((c, i) => at(c, 0, i % 2 ? .16 : 0, 1, .84, { shape: 'capsule' })));
  add('3 olympic', '3 linked circles', 'circle', (b, g) => { const r = Math.min(b.w / 4.9, b.h / 2), [x, y] = mid(b); return cells(pile([ball(x - r * 1.45, y, r), ball(x + r * 1.45, y, r), ball(x, y, r)], g * .5)); });
  add('Fan 5', 'Fan 5', 'circle', (b, g) => { const r = Math.min(b.w / 2, b.h), x = b.x + b.w / 2, y = b.y + (b.h + r) / 2; return cells([0, 1, 2, 3, 4].map(i => wedge(x, y, r * .28, r, PI + i * PI / 5, PI + (i + 1) * PI / 5, g))); });
  add('Corner fan 3 + 1', 'Corner fan 3 + 1', 'circle', (b, g, P, s) => { const k = s === 'L', x = P.x + (k ? 0 : P.w), y = P.y + P.h, r = P.h * .97, a = k ? 1.5 * PI : PI; return [cell(wedge(x, y, 0, r * .48, a, a + PI / 2, 0)), ...cells([0, 1, 2].map(i => wedge(x, y, r * .48 + (g || r * .01), r, a + i * PI / 6, a + (i + 1) * PI / 6, i === 0 || i === 2 ? g : g)))]; });

  /* ---------- shapes ---------- */
  add('Heart 4 bhaaga', 'Heart in 4', 'shape', (b, g) => { const q = sq(b, 1.1, 1), H = heartP(q), x = q.x + q.w / 2, y = q.y + q.h * .42; return cells(cuts(H, [[[x, y], [x, y + 1]], [[x, y], [x + 1, y]]], g)); });
  add('Heart + 2', 'Heart + 2', 'shape', (b, g) => { const [l, r] = row(b, [1.7, 1], g); return [{ ...sq(l, 1.1, 1), shape: 'heart' }, ...col(r, ones(2), g)]; });
  add('3 heart', '3 hearts', 'shape', (b, g) => row(b, [1, 1.5, 1], g).map(c => ({ ...sq(c, 1.1, 1), shape: 'heart' })));
  add('Honeycomb 7', 'Honeycomb 7', 'shape', (b, g) => honey(b, g, [[0, 0], [0, -1.732], [1.5, -.866], [1.5, .866], [0, 1.732], [-1.5, .866], [-1.5, -.866]]));
  add('Honeycomb page', 'Honeycomb page', 'shape', (b, g, P) => { const k = P.h / 3.1, out = [], x0 = P.x + P.w * .5, n = Math.ceil(P.w / k / 3) + 1; for (let c = -n; c <= n; c++) for (let r = -1; r <= 2; r++) { const p = clip(ngon(x0 + c * 1.5 * k, P.y + P.h * .5 + (r - (c % 2 ? .5 : 0)) * 1.732 * k, k - g * .58, 6), P); if (p.length > 2 && Math.abs(area(p)) > k * k * .5) out.push(p); } return cells(out); });
  add('4 tricona', '4 triangles', 'shape', (b, g) => cells(cuts(rect(b), [[[b.x, b.y], [b.x + b.w, b.y + b.h]], [[b.x + b.w, b.y], [b.x, b.y + b.h]]], g)));
  add('Diamond + 4 corner', 'Diamond + 4 corners', 'shape', (b, g) => { const [x, y] = mid(b), D = e => [[x, b.y - e], [b.x + b.w + e, y], [x, b.y + b.h + e], [b.x - e, y]], d = inset(D(0), g / 2), q = [[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.h], [b.x, b.y + b.h]], m = [[x, b.y], [b.x + b.w, y], [x, b.y + b.h], [b.x, y]]; return cells([d, ...q.map((c, i) => cut([c, m[i], m[(i + 3) % 4]], m[i], m[(i + 3) % 4], g).sort((u, v) => Math.abs(area(v)) - Math.abs(area(u)))[0])]); });
  add('4 slash', '4 slanted', 'shape', (b, g) => slash(b, g, 4)); add('3 slash page', '3 slanted, page full', 'shape', (b, g, P) => slash(P, g, 3)); add('5 slash', '5 slanted', 'shape', (b, g) => slash(b, g, 5));
  function slash(b, g, n) { const k = b.h * .18, w = b.w / n; return cells([...Array(n).keys()].map(i => { let p = rect(b); const ln = x => [[x + k / 2, b.y], [x - k / 2, b.y + b.h]]; if (i) p = side(p, ...ln(b.x + w * i), g, 1); if (i < n - 1) p = side(p, ...ln(b.x + w * (i + 1)), g, -1); return p; })); }
  function side(p, a, q, g, s) { return cut(p, a, q, g).filter(x => x.length > 2).sort((u, v) => s * (Math.max(...v.map(z => z[0])) + Math.min(...v.map(z => z[0])) - Math.max(...u.map(z => z[0])) - Math.min(...u.map(z => z[0]))))[0]; }
  add('3 arch', '3 arches', 'shape', (b, g) => row(b, [1, 1.25, 1], g).map((c, i) => i === 1 ? { ...c, shape: 'arch' } : at(c, 0, .17, 1, .83, { shape: 'arch' })));
  add('Arch 4 bhaaga', 'Arch window 4', 'shape', (b, g) => { const q = sq(b, .86, 1), x = q.x + q.w / 2, y = q.y + q.h * .5; return cells(cuts(archP(q), [[[x, y], [x, y + 1]], [[x, y], [x + 1, y]]], g)); });
  add('Temple 3', 'Temple 3', 'shape', (b, g) => row(b, [1, 1.35, 1], g).map((c, i) => i === 1 ? { ...c, shape: 'window' } : at(c, 0, .2, 1, .8, { shape: 'window' })));
  add('Star + 4', 'Star + 4', 'shape', (b, g) => { const q = sq(at(b, .22, 0, .56, 1)), s = b.h * .3; return [{ ...q, shape: 'star' }, ...[[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y]) => R(b.x + x * (b.w - s), b.y + y * (b.h - s), s, s, { shape: 'circle' }))]; });
  add('Puzzle 4', 'Puzzle 4', 'shape', (b, g) => { const q = sq(b, 1.25, 1), r = q.h * .1, e = g / 2, [X, Y] = [q.x, q.y], W = q.w / 2, H = q.h / 2;
    /* one side of a piece, p to q (corners already g/2 inside), with a knob out (s = 1) or a hole (s = -1) in the middle; n = outward */
    const side = (p, q2, s, n, line) => { if (!s) return [p]; const u = [(q2[0] - p[0]), (q2[1] - p[1])], l = Math.hypot(...u); u[0] /= l; u[1] /= l; const m = [(p[0] + q2[0]) / 2, (p[1] + q2[1]) / 2], K = [line[0] + n[0] * s * r * .6, line[1] + n[1] * s * r * .6], rr = r - s * e, dk = (m[0] - K[0]) * n[0] + (m[1] - K[1]) * n[1], h = Math.sqrt(Math.max(0, rr * rr - dk * dk)), A0 = [m[0] - u[0] * h, m[1] - u[1] * h], A1 = [m[0] + u[0] * h, m[1] + u[1] * h];
      let a0 = Math.atan2(A0[1] - K[1], A0[0] - K[0]), a1 = Math.atan2(A1[1] - K[1], A1[0] - K[0]); const far = Math.atan2(n[1] * s, n[0] * s); let d = a1 - a0; while (d <= 0) d += TAU; let f = far - a0; while (f < 0) f += TAU; if (f > d) d -= TAU;
      return [p, ...Array.from({ length: 41 }, (_, i) => [K[0] + rr * cos(a0 + d * i / 40), K[1] + rr * sin(a0 + d * i / 40)])]; };
    /* knobs: [top, right, bottom, left] of each piece; neighbours opposite */
    const K = [[0, 1, -1, 0], [0, 0, 1, -1], [1, -1, 0, 0], [-1, 0, 0, 1]];
    return cells([[0, 0], [1, 0], [0, 1], [1, 1]].map(([i, j], k) => { const x0 = X + i * W, y0 = Y + j * H, c = [[x0 + e, y0 + e], [x0 + W - e, y0 + e], [x0 + W - e, y0 + H - e], [x0 + e, y0 + H - e]], N = [[0, -1], [1, 0], [0, 1], [-1, 0]], line = [[x0 + W / 2, y0], [x0 + W, y0 + H / 2], [x0 + W / 2, y0 + H], [x0, y0 + H / 2]];
      return [0, 1, 2, 3].flatMap(t => side(c[t], c[(t + 1) % 4], K[k][t], N[t], line[t])); })); });
  add('Stamp 4', '4 stamps', 'shape', (b, g) => grid(b, 2, 2, g).map(c => ({ ...c, shape: 'stamp' })));

  /* ---------- collages ---------- */
  add('L O V E', 'L O V E', 'mix', (b, g) => { const c = row(sq(b, 2.6, 1), [.8, 1.15, 1.05, .8], g || b.h * .02), t = .36, [l, o, v, e] = c, hb = sq(o, 1.08, 1); return [cell(poly(l, [[0, 0], [t + .08, 0], [t + .08, .74], [1, .74], [1, 1], [0, 1]])), { ...hb, shape: 'heart' }, cell(poly(v, [[0, 0], [.36, 0], [.5, .56], [.64, 0], [1, 0], [.67, 1], [.33, 1]])), cell(poly(e, [[0, 0], [1, 0], [1, .24], [.44, .24], [.44, .38], [.9, .38], [.9, .62], [.44, .62], [.44, .76], [1, .76], [1, 1], [0, 1]]))]; });
  add('Golden spiral 6', 'Spiral 6', 'mix', (b, g) => { let q = sq(b, 1.618, 1); const out = [], e = g / 2; for (let i = 0; i < 6; i++) { const k = i % 4, s = i === 5 ? null : Math.min(q.w, q.h); if (s == null) { out.push(q); break; } if (k === 0) { out.push(R(q.x, q.y, s, q.h)); q = R(q.x + s, q.y, q.w - s, q.h); } else if (k === 1) { out.push(R(q.x, q.y, q.w, s)); q = R(q.x, q.y + s, q.w, q.h - s); } else if (k === 2) { out.push(R(q.x + q.w - s, q.y, s, q.h)); q = R(q.x, q.y, q.w - s, q.h); } else { out.push(R(q.x, q.y + q.h - s, q.w, s)); q = R(q.x, q.y, q.w, q.h - s); } } return out.map(c => grow(c, -Math.min(e, c.w * .12, c.h * .12))); });
  add('Brick 8', 'Bricks 8', 'mix', (b, g) => col(b, ones(3), g).flatMap((r, i) => row(r, i % 2 ? [1, 1] : [1, 2, 1], g)));
  add('Dodda + 8 suttalu', 'Big + 8 around', 'mix', (b, g) => { const [t, m, d] = col(b, [1, 2, 1], g), [l, c, r] = row(m, [1, 2.2, 1], g); return [c, ...row(t, ones(3), g), l, r, ...row(d, ones(3), g)]; });
  add('Dodda + 5 (L)', 'Big + 5 around', 'mix', (b, g) => { const u = (b.w - 2 * g) / 3, v = (b.h - 2 * g) / 3; return [R(b.x, b.y, 2 * u + g, 2 * v + g), ...[0, 1, 2].map(i => R(b.x + 2 * (u + g), b.y + i * (v + g), u, v)), ...[0, 1].map(i => R(b.x + i * (u + g), b.y + 2 * (v + g), u, v))]; });
  add('Mosaic 7', 'Mosaic 7', 'mix', (b, g) => { const [l, m, r] = row(b, [1, 1.25, 1], g); return [...col(l, [1.5, 1], g), ...col(m, [1, 1.6, 1], g), ...col(r, [1, 1.5], g)]; });
  add('Mosaic 10', 'Mosaic 10', 'mix', (b, g) => { const [a, c, d, e] = row(b, [1, 1.3, 1.3, 1], g); return [...col(a, [1, 1.4, 1], g), ...col(c, [1.5, 1], g), ...col(d, [1, 1.5], g), ...col(e, [1, 1.4, 1], g)]; });
  add('Pano + 3 + 3', 'Panorama + 3 + 3', 'mix', (b, g) => { const [t, m, d] = col(b, [1, 1.7, 1], g); return [m, ...row(t, ones(3), g), ...row(d, ones(3), g)]; });
  add('Pano + 4', 'Panorama + 4', 'mix', (b, g) => { const [t, d] = col(b, [1.9, 1], g); return [t, ...row(d, ones(4), g)]; });
  add('Calendar 12', 'Calendar 12', 'mix', (b, g) => grid(b, 3, 4, g * .6)); add('Contact 16', '16 boxes', 'mix', (b, g) => grid(b, 4, 4, g * .5));
  add('5 metlu', '5 steps', 'mix', (b, g) => { const s = Math.min(b.w / 2.6, b.h / 1.7); return [0, 1, 2, 3, 4].map(i => R(b.x + i * (b.w - s) / 4, b.y + (4 - i) * (b.h - s) / 4, s, s)); });
  add('Patti beLLi 5', 'Tall + 4 bands', 'mix', (b, g) => { const [l, r] = row(b, [1, 1.6], g); return [l, ...col(r, ones(4), g)]; });
  add('Cross 5', 'Cross 5', 'mix', (b, g) => { const q = sq(b, 1.3, 1), [a, m, d] = row(q, [1, 1.4, 1], g), c = col(m, [1, 1.4, 1], g); return [c[1], c[0], c[2], R(a.x, c[1].y, a.w, c[1].h), R(d.x, c[1].y, d.w, c[1].h)]; });
  add('2 + 3 + 2', '2 + 3 + 2', 'mix', (b, g) => { const [l, m, r] = row(b, ones(3), g); return [...col(l, ones(2), g), ...col(m, ones(3), g), ...col(r, ones(2), g)]; });

  /* ---------- decorated ---------- */
  add('Film roll 4', 'Film strip 4', 'deco', (b, g, P) => { const f = at(P, 0, .24, 1, .52), n = Math.round(f.w / f.h * 7), s = f.w / n; return [deco(f, '#141414'), ...[...Array(n).keys()].flatMap(i => [.045, .875].map(y => deco(R(f.x + (i + .25) * s, f.y + f.h * y, s * .5, f.h * .08, { shape: 'round' }), '#ffffff'))), ...row(at(f, .02, .17, .96, .66), ones(4), P.h * .02)]; });
  add('Hagga + 4 photo', 'Clothesline 4', 'deco', (b, g, P) => { const n = 60, y = t => P.y + P.h * (.2 + .07 * sin(t * PI)), L1 = [...Array(n + 1).keys()].map(i => [P.x + P.w * i / n, y(i / n)]), w = P.h * .006; return [deco(cell([...L1, ...L1.map(([x, v]) => [x, v + w]).reverse()]), '#8a6a45'), ...[-3, 2, -2, 3].map((r, i) => { const t = .14 + i * .24, s = P.w * .185; return R(P.x + P.w * t - s / 2, y(t) - P.h * .005, s, P.h * .48, { rot: r, lift: 1 }); }), ...[0, 1, 2, 3].map(i => { const t = .14 + i * .24; return deco(R(P.x + P.w * t - P.h * .01, y(t) - P.h * .035, P.h * .02, P.h * .075, { shape: 'round' }), '#c79a5b', { top: 1 }); })]; });
  add('Polaroid raashi 5', 'Scattered prints 5', 'deco', b => [print(b, .03, .06, .3, .44, -7), print(b, .66, .04, .3, .44, 6), print(b, .06, .5, .3, .44, 5), print(b, .64, .5, .3, .44, -6), print(b, .33, .22, .34, .56, 2)]);
  add('Dodda + 3 print', 'Big + 3 prints', 'deco', (b, g, P) => [{ ...P }, ...[0, 1, 2].map(i => print(P, .06 + i * .305, .6, .27, .33, [-2, 0, 2][i]))]);
  add('Gold frame 1', 'Gold frame', 'deco', (b, g, P) => { const q = grow(P, -P.h * .05), k = P.h; return [ring(rect(q), k * .005, GOLD), ring(rect(grow(q, -k * .018)), k * .0025, GOLD), grow(q, -k * .07), ...[[0, 0], [1, 0], [1, 1], [0, 1]].map(([x, y]) => deco(cell(ngon(q.x + x * q.w, q.y + y * q.h, k * .022, 4)), GOLD))]; });
  add('Gold frame 3', 'Gold frame 3', 'deco', (b, g, P) => { const q = grow(P, -P.h * .05), k = P.h; return [ring(rect(q), k * .005, GOLD), ring(rect(grow(q, -k * .018)), k * .0025, GOLD), ...row(grow(q, -k * .075), [1, 1.5, 1], g || k * .012)]; });
  add('Arch + gold line', 'Arch + gold lines', 'deco', (b, g) => { const q = sq(b, .72, 1), k = q.h; return [ring(archP(q), k * .006, GOLD), ring(archP(grow(q, -k * .025)), k * .003, GOLD), { ...grow(q, -k * .055), shape: 'arch' }, A('orn4', q.x - k * .16, q.y + k * .62, k * .34, k * .34, { tint: '@dark' })]; });
  add('Circle + gold line', 'Circle + gold lines', 'deco', (b, g) => { const [x, y] = mid(b), r = rad(b), s = r * .22; return [ring(circ(x, y, r), r * .012, GOLD), ring(circ(x + r * .03, y + r * .02, r * .95), r * .005, GOLD), O(x, y, r * .87), A('orn8', x + r * .62, y - r * .88, s, s, { tint: GOLD }), A('orn8', x - r * .84, y + r * .6, s * .7, s * .7, { tint: GOLD })]; });
  add('Title + 3', 'Title + 3', 'deco', (b, g, P) => [T('Our Story', P.x + P.w / 2, P.y + P.h * .07, P.h * .12), deco(at(P, .4, .265, .2, .003), GOLD), ...row(at(b, 0, .3, 1, .7), ones(3), g)]);
  add('Colour half + 2', 'Colour half + 2', 'deco', (b, g, P, s) => { const k = s === 'L'; return [deco(at(P, k ? 0 : .45, 0, .55, 1), '@accent'), deco(at(P, k ? .03 : .48, .045, .49, .91), '@light', { opacity: .35 }), print(P, k ? .1 : .34, .13, .34, .74), print(P, k ? .5 : .72, .34, .22, .46)]; });
  add('Fade dodda + 2', 'Fading big + 2', 'deco', (b, g, P, s) => { const k = s === 'L'; return [{ ...at(P, k ? 0 : .22, 0, .78, 1), mask: k ? 'mk_fadeR' : 'mk_fadeL' }, ...col(at(P, k ? .7 : .05, .16, .25, .68), ones(2), g || P.h * .02).map(c => ({ ...c, lift: 1 }))]; });
  add('Checks 4 + colour', 'Checks 4 + colour', 'deco', (b, g) => grid(sq(b, 1.5, 1), 2, 4, g).map((c, i) => (i + Math.floor(i / 4)) % 2 ? deco(c, i % 4 > 1 ? '@accent' : '@light') : c));
  add('Ribbon + 3 circle', 'Ribbon + 3 circles', 'deco', (b, g, P) => { const r = Math.min(P.w * .15, P.h * .36), y = P.y + P.h / 2; return [deco(at(P, 0, .4, 1, .2), '@accent'), deco(at(P, 0, .375, 1, .006), GOLD), deco(at(P, 0, .619, 1, .006), GOLD), ...[.19, .5, .81].map(x => O(P.x + P.w * x, y, r, { lift: 1 }))]; });

  /* ---------- collage grids (like the reference sheets): 'columns x rows: x,y,w,h; ...' on a grid, or 'u: ...' in parts of the box ---------- */
  const COLL = ['3x2:0,0,2,2;2,0,1,1;2,1,1,1', '3x2:0,0,1,1;0,1,1,1;1,0,2,2', '2x3:0,0,1,1;1,0,1,1;0,1,2,2', '4x1:0,0,1,1;1,0,3,1', '4x1:0,0,3,1;3,0,1,1',
    '3x2:0,0,2,1;2,0,1,1;0,1,1,1;1,1,2,1', '2x2:0,0,1,1;0,1,1,1;1,0,1,2', '2x2:0,0,1,2;1,0,1,1;1,1,1,1', '4x4:0,0,2,4;2,0,2,1;2,1,2,1;2,2,1,2;3,2,1,2', '3x4:0,0,2,4;2,0,1,1;2,1,1,1;2,2,1,1;2,3,1,1',
    '2x1', '4x2:0,0,2,2;2,0,1,1;3,0,1,1;2,1,1,1;3,1,1,1', '3x1', '2x2', '4x1:0,0,1,1;1,0,2,1;3,0,1,1', '1x4:0,0,1,1;0,1,1,2;0,3,1,1', '4x1', '5x1',
    '4x2:0,0,1,1;0,1,1,1;1,0,2,2;3,0,1,1;3,1,1,1', '2x4:0,0,1,1;1,0,1,1;0,1,2,2;0,3,1,1;1,3,1,1', '4x2', '2x3:0,0,1,1;1,0,1,1;0,1,2,1;0,2,1,1;1,2,1,1',
    '4x3:0,0,2,2;2,0,1,1;3,0,1,1;2,1,2,2;0,2,1,1;1,2,1,1', '4x3:0,0,1,3;1,0,1,1;2,0,1,1;1,1,1,1;2,1,1,1;1,2,1,1;2,2,1,1;3,0,1,3', '4x3:0,0,1,1;0,1,1,1;0,2,1,1;1,0,2,3;3,0,1,1;3,1,1,1;3,2,1,1',
    '4x3:0,0,3,3;3,0,1,1;3,1,1,1;3,2,1,1', '3x4:0,0,1,1;1,0,1,1;2,0,1,1;0,1,3,3', '4x3:0,0,2,3;2,0,1,1;3,0,1,1;2,1,1,1;3,1,1,1;2,2,1,1;3,2,1,1',
    '4x3:0,0,1,1;1,0,1,1;2,0,1,1;3,0,1,1;0,1,4,1;0,2,1,1;1,2,1,1;2,2,1,1;3,2,1,1', '3x3:0,0,1,1;1,0,1,1;2,0,1,2;0,1,1,1;1,1,1,1;0,2,3,1', '3x3:0,0,2,3;2,0,1,2;2,2,1,1', '3x3',
    'u:.16,.08,.24,.26;.42,.14,.39,.2;.11,.35,.38,.32;.5,.35,.39,.245;.16,.68,.33,.25;.5,.6,.29,.265', '7x2:0,0,3,1;3,0,4,1;0,1,4,1;4,1,3,1', '3x6:0,0,1,2;0,2,1,4;1,0,1,4;1,4,1,2;2,0,1,2;2,2,1,4',
    '3x3:0,0,1,1;0,1,1,1;0,2,1,1;1,0,2,1;1,1,2,1;1,2,2,1', '1x3:0,0,1,1;0,1,1,2', '3x3:0,0,2,2;2,0,1,2;0,2,3,1', '3x3:0,0,1,2;1,0,1,2;2,0,1,2;0,2,1,1;1,2,2,1', '3x3:0,0,2,1;2,0,1,1;0,1,2,2;2,1,1,2',
    '3x3:0,0,2,2;2,0,1,1;2,1,1,1;0,2,2,1;2,2,1,1', '3x3:0,0,1,2;1,0,1,3;2,0,1,1;2,1,1,2;0,2,1,1', '3x2', '6x3:0,0,2,2;2,0,2,2;4,0,2,2;0,2,3,1;3,2,3,1', '1x5:0,0,1,2;0,2,1,1;0,3,1,2', '2x3:0,0,1,3;1,0,1,2;1,2,1,1',
    '6x3:0,0,2,1;2,0,1,1;3,0,3,1;0,1,2,2;2,1,1,2;3,1,3,2', '3x3:0,0,1,2;1,0,1,1;2,0,1,1;1,1,1,1;2,1,1,2;0,2,1,1;1,2,1,1', '5x5:0,0,2,3;2,0,3,2;0,3,2,2;2,2,3,3',
    '4x5:0,0,2,1;2,0,2,1;0,1,4,3;0,4,3,1;3,4,1,1', '3x3:0,0,2,1;2,0,1,1;0,1,1,1;1,1,2,1;0,2,1,1;1,2,1,1;2,2,1,1', '3x3:0,0,2,1;2,0,1,2;0,1,2,1;0,2,1,1;1,2,2,1', '3x3:0,0,3,2;0,2,1,1;1,2,1,1;2,2,1,1',
    '3x3:0,0,1,2;1,0,2,1;1,1,2,2;0,2,1,1', '3x4:0,0,2,1;2,0,1,1;0,1,2,2;2,1,1,2;0,3,1,1;1,3,2,1', '3x4:0,0,1,1;1,0,2,1;0,1,1,3;1,1,2,1;1,2,2,1;1,3,2,1', '3x3:0,0,1,2;1,0,2,2;0,2,1,1;1,2,2,1',
    '4x4:0,0,1,2;1,0,3,1;1,1,1,1;2,1,1,1;3,1,1,1;0,2,2,2;2,2,2,2', '3x4:0,0,2,1;2,0,1,2;0,1,1,1;1,1,1,1;0,2,2,2;2,2,1,2', '4x4:0,0,1,1;1,0,1,1;2,0,2,2;0,1,2,1;0,2,2,2;2,2,1,1;3,2,1,1;2,3,2,1',
    '3x4:0,0,3,1;0,1,1,1;1,1,2,1;0,2,2,1;2,2,1,1;0,3,3,1', '4x4:0,0,2,2;2,0,1,2;3,0,1,2;0,2,1,2;1,2,1,2;2,2,2,2', '4x4:0,0,1,1;1,0,1,1;2,0,1,1;3,0,1,1;0,1,1,1;1,1,2,2;3,1,1,1;0,2,1,1;3,2,1,1;0,3,1,1;1,3,1,1;2,3,1,1;3,3,1,1',
    '4x4', '3x3:0,0,1,1;1,0,1,1;2,0,1,1;0,1,1,1;1,1,2,2;0,2,1,1', '4x4:0,0,2,1;2,0,2,1;0,1,1,1;1,1,2,1;3,1,1,1;0,2,2,1;2,2,2,1;0,3,1,1;1,3,2,1;3,3,1,1', '3x4:0,0,1,2;1,0,1,1;2,0,1,2;1,1,1,2;0,2,1,2;2,2,1,2;1,3,1,1'];
  const seenC = new Set(), countC = {};
  COLL.forEach(spec => {
    const [head, body] = spec.split(':');
    let list;
    if (head === 'u') list = body.split(';').map(q => q.split(',').map(Number));
    else { const [C, Rr] = head.split('x').map(Number); list = body ? body.split(';').map(q => q.split(',').map(Number)) : Array.from({ length: C * Rr }, (_, i) => [i % C, Math.floor(i / C), 1, 1]); list.C = C; list.R = Rr; }
    const key = spec; if (seenC.has(key)) return; seenC.add(key);
    const n = list.length; countC[n] = (countC[n] || 0) + 1; const tag = String.fromCharCode(64 + countC[n]);
    add(`Collage ${n} · ${tag}`, `Collage ${n} · ${tag}`, 'grid', (b, g) => {
      if (head === 'u') return list.map(([x, y, w, h]) => at(b, x, y, w, h));
      const cw = (b.w - g * (list.C - 1)) / list.C, ch = (b.h - g * (list.R - 1)) / list.R;
      return list.map(([x, y, w, h]) => R(b.x + x * (cw + g), b.y + y * (ch + g), w * cw + (w - 1) * g, h * ch + (h - 1) * g));
    });
  });

  /* ---------- baby and birthday ---------- */
  add('Baby paada', 'Baby foot', 'baby', (b, g) => { const q = sq(b, .78, 1), k = q.h, e = g * .25, sole = polar(a => 1 + .12 * cos(2 * a) - .07 * cos(3 * a + .5), 160).map(([x, y]) => [q.x + k * (.36 + .205 * x * (1 - .16 * y) + .03 * y * y), q.y + k * (.645 + .355 * y * .88)]); return [cell(sole), ...[[.2, .16, .115], [.385, .1, .075], [.525, .125, .064], [.635, .185, .055], [.715, .265, .048]].map(([x, y, r]) => R(q.x + k * (x - r), q.y + k * Math.max(0, y - r * 1.15), 2 * r * k - e, 2.3 * r * k - e, { shape: 'circle' }))]; });
  add('1st birthday (1)', 'Number 1', 'baby', (b, g) => { const q = sq(b, .62, 1), N = poly(q, [[.28, 0], [.7, 0], [.7, .78], [1, .78], [1, 1], [0, 1], [0, .78], [.34, .78], [.34, .3], [0, .3], [0, .2]]); const y = v => [[q.x, q.y + q.h * v], [q.x + 1, q.y + q.h * v]]; const [u, r] = cut(N, ...y(.38), g), s = [u, r].sort((m, n) => m[0][1] - n[0][1]), top = half(N, 0, 1, q.y + q.h * .38 - g / 2), low = half(N, 0, -1, -(q.y + q.h * .38 + g / 2)); return cells([top, half(low, 0, 1, q.y + q.h * .72 - g / 2), half(low, 0, -1, -(q.y + q.h * .72 + g / 2))]); });
  add('Balloon 5', 'Balloons 5', 'baby', (b, g, P) => { const B = [[.16, .3, .17], [.84, .3, .17], [.33, .52, .16], [.67, .52, .16], [.5, .25, .2]], kx = P.x + P.w * .5, ky = P.y + P.h * .97, w = P.h * .0022; return [...B.map(([x, y, r]) => { const X = P.x + P.w * x, Y = P.y + P.h * (y + r * 1.12); return deco(cell([[X - w, Y], [X + w, Y], [kx + w, ky], [kx - w, ky]]), '#9a9a9a'); }), ...B.map(([x, y, r]) => { const X = P.x + P.w * x, Y = P.y + P.h * y, k = P.h * r; return cell(circ(X, Y, k, k * 1.14).map(([p, q]) => [X + (p - X) * (1 - Math.max(0, q - Y) / k * .12), q])); })]; });
  add('Cloud + 2 star', 'Cloud + 2 stars', 'baby', (b, g) => { const q = sq(b, 1.5, 1); return [at(q, 0, .2, .74, .76, { shape: 'cloud' }), at(q, .7, 0, .3, .45, { shape: 'star' }), at(q, .76, .52, .22, .33, { shape: 'star' })]; });
  add('Flower 3', '3 flowers', 'baby', (b, g) => row(b, [1, 1.4, 1], g).map(c => ({ ...sq(c), shape: 'flower' })));

  return { list: L, MASKS, kinds: [['', 'Ella', 'All'], ['idea', '★ Nimma ideas', '★ Your ideas'], ['simple', 'Simple', 'Simple'], ['circle', 'Circle', 'Circles'], ['shape', 'Shapes', 'Shapes'], ['grid', '▦ Collage grid', '▦ Collage grids'], ['mix', 'Collage', 'Collage'], ['deco', 'Decoration', 'Decorated'], ['baby', 'Baby', 'Baby']] };
})();
