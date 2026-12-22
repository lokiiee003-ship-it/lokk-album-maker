/* Backdrops: 100 original sheet backgrounds, drawn here as SVG for the exact shape of the place they fill,
   so they never stretch and stay sharp at any print size. BACKDROPS.asset(n, w/h) gives an image like any element. */
const BACKDROPS = (() => {
  let seed = 1; const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647); }, pick = a => a[Math.floor(rnd(0, a.length))];
  const f = n => +n.toFixed(1), PI = Math.PI;
  const grain = (o = .07, fq = .9) => `<filter id="gr" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="${fq}" numOctaves="2" seed="${Math.floor(rnd(1, 99))}"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="table" tableValues="0 ${o}"/></feComponentTransfer></filter>`;
  const grainRect = (W, H) => `<rect width="${W}" height="${H}" filter="url(#gr)"/>`;
  const wcF = (id, sc = 70, bl = 7) => `<filter id="${id}" x="-30%" y="-30%" width="160%" height="160%"><feTurbulence type="fractalNoise" baseFrequency=".011" numOctaves="4" seed="${Math.floor(rnd(1, 99))}"/><feDisplacementMap in="SourceGraphic" scale="${sc}"/><feGaussianBlur stdDeviation="${bl}"/></filter>`;
  const blurF = (id, s) => `<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${s}"/></filter>`;
  const GOLD = `<linearGradient id="gd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8f6a26"/><stop offset=".3" stop-color="#e9cf8b"/><stop offset=".5" stop-color="#b8893b"/><stop offset=".72" stop-color="#f5e3ae"/><stop offset="1" stop-color="#94702c"/></linearGradient>`;
  const lin = (id, a, b, v = true) => `<linearGradient id="${id}" x1="0" y1="0" x2="${v ? 0 : 1}" y2="${v ? 1 : 0}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  const rad = (id, a, b) => `<radialGradient id="${id}" cx=".5" cy=".45" r=".8"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>`;

  /* soft colour clouds over the whole sheet (like a watercolour wash) and a paper surface */
  const cloudF = (id, col, fq, k, cut = .42, oct = 4) => `<filter id="${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="${fq}" numOctaves="${oct}" seed="${Math.floor(rnd(1, 999))}" result="n"/><feColorMatrix in="n" result="m" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 ${k} 0 0 0 ${f(-k * cut)}"/><feFlood flood-color="${col}" result="c"/><feComposite in="c" in2="m" operator="in"/></filter>`;
  const paperF = `<filter id="pp" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="3" seed="7" result="t"/><feDiffuseLighting in="t" surfaceScale="1.4" lighting-color="#fff" result="l"><feDistantLight azimuth="45" elevation="58"/></feDiffuseLighting></filter>`;
  const fill = (W, H, c, o = 1) => { const id = 'cl' + Math.floor(rnd(1, 1e6)); const q = (a, b) => (rnd(a, b)).toFixed(5); return [cloudF(id + 'a', c[1], q(.0006, .001), 6, .5, 4) + cloudF(id + 'b', c[3], q(.0011, .0017), 4.5, .47, 4) + cloudF(id + 'c', c[2], q(.0035, .005), 2.2, .45, 3) + paperF,
    `<rect width="${W}" height="${H}" fill="${c[0]}"/><rect width="${W}" height="${H}" filter="url(#${id}b)" opacity="${f(.45 * o)}"/><rect width="${W}" height="${H}" filter="url(#${id}a)" opacity="${f(.5 * o)}"/><rect width="${W}" height="${H}" filter="url(#${id}c)" opacity="${f(.12 * o)}"/>`]; };
  const paperTop = (W, H, o = .22) => `<rect width="${W}" height="${H}" filter="url(#pp)" opacity="${o}" style="mix-blend-mode:multiply"/>`;

  /* a leaf branch: stem from (x, y) at angle a, length L, leaves on both sides */
  function branch(x, y, a, L, col, k = 1, op = 1, style = 'fill') {
    const n = Math.round(rnd(6, 10)), bend = rnd(-.35, .35); let s = '', px = x, py = y, path = `M${f(x)} ${f(y)}`;
    for (let i = 1; i <= n; i++) { const t = i / n, an = a + bend * t, nx = x + Math.cos(an) * L * t, ny = y + Math.sin(an) * L * t; path += `L${f(nx)} ${f(ny)}`; px = nx; py = ny;
      const sz = L * .2 * k * (1 - t * .55); for (const d of i === n ? [0] : [-1, 1]) { const la = an + d * rnd(.6, 1), lx = nx, ly = ny, ex = lx + Math.cos(la) * sz, ey = ly + Math.sin(la) * sz, w = sz * .38, cx = (lx + ex) / 2, cy = (ly + ey) / 2, ox = -Math.sin(la) * w, oy = Math.cos(la) * w;
        s += `<path d="M${f(lx)} ${f(ly)}Q${f(cx + ox)} ${f(cy + oy)} ${f(ex)} ${f(ey)}Q${f(cx - ox)} ${f(cy - oy)} ${f(lx)} ${f(ly)}Z" ${style === 'line' ? `fill="none" stroke="${col}" stroke-width="${f(L * .004 + 1)}"` : `fill="${col}"`} opacity="${f(op * rnd(.7, 1))}"/>`; } }
    return `<path d="${path}" fill="none" stroke="${col}" stroke-width="${f(L * .006 + 1)}" opacity="${op}"/>` + s;
  }
  const corners = (W, H) => [[0, 0, PI * .25], [W, 0, PI * .75], [W, H, PI * 1.25], [0, H, PI * 1.75]];

  /* ---------- palettes ---------- */
  const P = {
    sage: ['#f3f4ec', '#a9b89a', '#7f9772', '#d9e0cf', '#4c5b41'], blush: ['#fdf6f4', '#eab7b7', '#f3c9c6', '#c98b8b', '#8c4a4a'], beige: ['#f7f0e4', '#d8bf9a', '#c9a77a', '#efe2cc', '#6b4e1e'],
    sky: ['#f5fafd', '#a9cbe3', '#c6e0f2', '#7ea9c9', '#3d6582'], lilac: ['#faf7fd', '#c5b3e4', '#d9c9ef', '#9d83c7', '#5d4688'], peach: ['#fff6ef', '#f5b996', '#f9d3bb', '#e08b62', '#8a4a2a'],
    mint: ['#f2faf6', '#9fd3bd', '#c4e6d6', '#6bb497', '#2f6b55'], lemon: ['#fffbea', '#f2d36b', '#f7e3a1', '#d9a92f', '#7a5a10'], terracotta: ['#f6eee6', '#c9774f', '#e2b394', '#a65a37', '#5a2e1b'],
    olive: ['#f3f1e4', '#8d9468', '#b5b98f', '#5f6640', '#3a3f26'], rose: ['#fbf3f5', '#d77a95', '#efb6c6', '#b04f6d', '#6d2238'], ocean: ['#eef5f7', '#5f9eae', '#a6cfd8', '#2f6f80', '#173b44'],
    navy: ['#0e1b38', '#d8b25c', '#22355e', '#f0dca8', '#c9a14a'], wine: ['#3d0e1a', '#d8b25c', '#5d1526', '#f0d2a8', '#b88a3c'], emerald: ['#0f332a', '#d8b25c', '#164638', '#ecd9a0', '#b8933c'], noir: ['#151314', '#d8b25c', '#2b2627', '#f0dca8', '#a8843c'],
  };
  const L = [], add = (name, kind, pal, fn) => L.push({ name, kind, pal: P[pal] || pal, fn });

  /* ---------- 1. watercolour washes ---------- */
  const wash = str => (W, H, c) => { const [d, b] = fill(W, H, c, str); return [d + grain(.04), b + paperTop(W, H)]; };
  [[1, 'sage'], [.8, 'beige'], [.9, 'blush'], [.8, 'sky'], [.55, 'olive'], [.7, 'peach'], [.8, 'lilac'], [.8, 'mint'], [.5, 'terracotta'], [.6, 'sage'], [.6, 'rose'], [1, 'ocean'], [.8, 'lemon'], [.6, 'beige'], [1, 'beige']].forEach(([w, p], i) => add(`Watercolour ${i + 1}`, 'wash', p, wash(w)));

  /* ---------- 2. botanical ---------- */
  const bot = mode => (W, H, c) => { const [fd, fb] = fill(W, H, c, .45); let s = fb, d = fd + grain(.045) + wcF('wc', 50, 10); const L0 = H * .62, line = mode.includes('line');
    const at = { corners: corners(W, H).filter((_, i) => i % 2 === 0), all: corners(W, H), bottom: [...Array(Math.round(W / H * 3) + 1)].map((_, i) => [W * i / Math.round(W / H * 3), H, -PI / 2 + rnd(-.5, .5)]), left: [[0, H * .2, .2], [0, H * .5, 0], [0, H * .85, -.25]], top: [...Array(Math.round(W / H * 3) + 1)].map((_, i) => [W * i / Math.round(W / H * 3), 0, PI / 2 + rnd(-.5, .5)]) }[mode.split('-')[0]];
    for (const [x, y, a] of at) for (let k = 0; k < 4; k++) s += branch(x, y, a + rnd(-.55, .55), L0 * rnd(.55, 1.05), c[1 + k % 3], 1, line ? .5 : .45, line ? 'line' : 'fill');
    return [d, s + paperTop(W, H, .18)]; };
  [['corners', 'sage'], ['all', 'olive'], ['bottom', 'mint'], ['left', 'sage'], ['top', 'beige'], ['corners-wash', 'blush'], ['all-line', 'beige'], ['bottom-wash', 'olive'], ['corners-line', 'sage'], ['left-wash', 'ocean'], ['top-wash', 'rose'], ['corners', 'emerald'], ['all-line', 'noir'], ['bottom', 'terracotta'], ['corners-wash', 'lemon']].forEach(([m, p], i) => add(`Leaves ${i + 1}`, 'leaf', p, bot(m)));

  /* ---------- 3. boho shapes ---------- */
  const boho = type => (W, H, c) => { let s = `<rect width="${W}" height="${H}" fill="${c[0]}"/>`, d = grain(.06); const R = H;
    if (type === 'arches') for (const [x, y, k] of [[W * .12, H, 1], [W * .88, 0, -1]]) for (let i = 0; i < 4; i++) { const r = R * (.55 - i * .09); s += `<path d="M${f(x - r)} ${y}A${f(r)} ${f(r)} 0 0 ${k > 0 ? 1 : 0} ${f(x + r)} ${y}" fill="none" stroke="${c[1 + i % 3]}" stroke-width="${f(R * .05)}"/>`; }
    if (type === 'sun') { s += `<circle cx="${f(W * .78)}" cy="${f(H * .3)}" r="${f(R * .16)}" fill="${c[1]}"/><path d="M0 ${f(H * .78)}Q${f(W * .3)} ${f(H * .6)} ${f(W * .55)} ${f(H * .8)}T${W} ${f(H * .72)}V${H}H0Z" fill="${c[3]}"/><path d="M0 ${f(H * .88)}Q${f(W * .35)} ${f(H * .76)} ${f(W * .6)} ${f(H * .9)}T${W} ${f(H * .84)}V${H}H0Z" fill="${c[2]}"/>`; }
    if (type === 'waves') { for (let i = 0; i < 3; i++) { const y = H * (.12 + i * .07); s += `<path d="M0 0H${W}V${f(y)}C${f(W * .7)} ${f(y + H * .18)} ${f(W * .35)} ${f(y - H * .12)} 0 ${f(y + H * .1)}Z" fill="${c[1 + i]}" opacity="${f(.9 - i * .25)}"/>`; } for (let i = 0; i < 3; i++) { const y = H * (.9 - i * .07); s += `<path d="M0 ${H}H${W}V${f(y)}C${f(W * .65)} ${f(y - H * .18)} ${f(W * .3)} ${f(y + H * .12)} 0 ${f(y - H * .08)}Z" fill="${c[1 + i]}" opacity="${f(.9 - i * .25)}"/>`; } }
    if (type === 'blobs') { const blob = (x, y, r, col) => { const n = 7, pts = [...Array(n)].map((_, i) => { const a = i / n * 2 * PI, q = r * rnd(.75, 1.2); return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }); let p = `M${f((pts[0][0] + pts[n - 1][0]) / 2)} ${f((pts[0][1] + pts[n - 1][1]) / 2)}`; pts.forEach((q, i) => { const nq = pts[(i + 1) % n]; p += `Q${f(q[0])} ${f(q[1])} ${f((q[0] + nq[0]) / 2)} ${f((q[1] + nq[1]) / 2)}`; }); return `<path d="${p}Z" fill="${col}"/>`; }; s += blob(0, 0, R * .42, c[1]) + blob(W, H, R * .48, c[2]) + blob(W * .92, H * .08, R * .16, c[3]) + blob(W * .06, H * .92, R * .2, c[3]); s += `<path d="M${f(W * .62)} ${H}Q${f(W * .66)} ${f(H * .6)} ${f(W * .9)} ${f(H * .42)}" fill="none" stroke="${c[4]}" stroke-width="2" opacity=".5"/>`; }
    if (type === 'split') { const x = W * rnd(.52, .66); s += `<path d="M${f(x)} 0C${f(x - R * .25)} ${f(H * .35)} ${f(x + R * .3)} ${f(H * .62)} ${f(x - R * .05)} ${H}H${W}V0Z" fill="${c[1]}"/>`; }
    if (type === 'rainbow') { const x = W * .5, y = H; for (let i = 0; i < 5; i++) { const r = R * (.62 - i * .1); s += `<path d="M${f(x - r)} ${y}A${f(r)} ${f(r)} 0 0 1 ${f(x + r)} ${y}Z" fill="${[c[1], c[3], c[2], c[0], c[1]][i]}"/>`; } }
    if (type === 'frame') { const m = R * .07; s += `<rect x="${f(m)}" y="${f(m)}" width="${f(W - 2 * m)}" height="${f(H - 2 * m)}" fill="none" stroke="${c[1]}" stroke-width="${f(R * .012)}"/><rect x="${f(m * 1.5)}" y="${f(m * 1.5)}" width="${f(W - 3 * m)}" height="${f(H - 3 * m)}" fill="none" stroke="${c[2]}" stroke-width="${f(R * .004)}"/>`; s += branch(m, m * 2.5, .4, R * .4, c[4], 1, .7, 'line') + branch(W - m, H - m * 2.5, PI + .4, R * .4, c[4], 1, .7, 'line'); }
    if (type === 'circles') for (let i = 0; i < 6; i++) s += `<circle cx="${f(rnd(0, W))}" cy="${f(pick([rnd(-50, H * .25), rnd(H * .75, H + 50)]))}" r="${f(R * rnd(.06, .2))}" fill="${c[1 + i % 3]}" opacity="${f(rnd(.5, .9))}"/>`;
    if (type === 'stripe') { const x = W * .66; s += `<rect x="${f(x)}" width="${f(W * .2)}" height="${H}" fill="${c[1]}"/>` + branch(x + W * .1, H, -PI / 2 - .2, R * .8, c[4], 1, .9); }
    return [d, s + grainRect(W, H)]; };
  [['arches', 'terracotta'], ['sun', 'peach'], ['waves', 'sage'], ['blobs', 'beige'], ['split', 'olive'], ['rainbow', 'terracotta'], ['frame', 'beige'], ['circles', 'peach'], ['stripe', 'sage'], ['arches', 'sage'], ['sun', 'olive'], ['waves', 'blush'], ['blobs', 'terracotta'], ['split', 'beige'], ['rainbow', 'blush'], ['frame', 'sage'], ['circles', 'ocean'], ['stripe', 'terracotta'], ['waves', 'lilac'], ['blobs', 'mint']].forEach(([t, p], i) => add(`Boho ${i + 1}`, 'boho', p, boho(t)));

  /* ---------- 4. torn paper ---------- */
  const torn = dir => (W, H, c) => { let s = `<rect width="${W}" height="${H}" fill="${c[3]}"/>`, d = grain(.08) + blurF('sh', 8); const v = dir === 'v', n = 90, pts = [];
    for (let i = 0; i <= n; i++) { const t = i / n, j = rnd(-1, 1) * H * .02 + Math.sin(t * 9) * H * .03; pts.push(v ? [W * .42 + j, H * t] : dir === 'h' ? [W * t, H * .58 + j] : [W * t, H * (.85 - .6 * t) + j]); }
    const edge = pts.map(p => `${f(p[0])} ${f(p[1])}`).join('L'), close = v ? `L${W} ${H}L${W} 0Z` : `L${W} ${H}L0 ${H}Z`, start = `M${edge}`;
    s += `<path d="${start}${close}" fill="#000" opacity=".28" filter="url(#sh)" transform="translate(${v ? -6 : 0} ${v ? 0 : -6})"/><path d="${start}${close}" fill="${c[0]}"/><path d="${start}" fill="none" stroke="#fff" stroke-width="${f(H * .01)}" opacity=".85"/>`;
    return [d, s + grainRect(W, H)]; };
  [['v', 'beige'], ['h', 'terracotta'], ['d', 'sage'], ['v', 'blush'], ['h', 'olive'], ['d', 'navy'], ['v', 'noir'], ['h', 'sky']].forEach(([t, p], i) => add(`Torn paper ${i + 1}`, 'torn', p, torn(t)));

  /* ---------- 5. leaf shadows ---------- */
  const shadow = win => (W, H, c) => { const [fd, fb] = fill(W, H, c, .3); let s = fb + `<rect width="${W}" height="${H}" fill="url(#lg)" opacity=".25"/>`, d = fd + lin('lg', c[0], c[3]) + blurF('bl', H * .018) + grain(.06); let g = '';
    if (win && false) for (let i = 0; i < Math.ceil(W / H * 3); i++) g += `<rect x="${f(i * H * .45 + H * .1)}" y="-50" width="${f(H * .05)}" height="${H + 100}" transform="skewX(-14)" opacity=".45"/>`;
    for (let k = 0, n = Math.max(3, Math.ceil(W / H * 2)); k < n; k++) { const top = k % 3 !== 2; g += branch(W * (k + rnd(0, .8)) / n, top ? -H * .05 : H * 1.05, top ? rnd(.35, 2.8) : -rnd(.6, 2.5), H * rnd(.6, 1.05), c[4], 1.6, 1); }
    s += `<g filter="url(#bl)" opacity=".2" fill="${c[4]}">${g.replace(/fill="[^"]+"/g, `fill="${c[4]}"`).replace(/stroke="[^"]+"/g, `stroke="${c[4]}"`)}</g>`;
    return [d, s + grainRect(W, H)]; };
  [[1, 'beige'], [0, 'sage'], [1, 'blush'], [0, 'beige'], [1, 'olive'], [0, 'peach'], [1, 'sky'], [0, 'terracotta']].forEach(([w, p], i) => add(`Leaf shadow ${i + 1}`, 'shadow', p, shadow(w)));

  /* ---------- 6. marble ---------- */
  const marble = (W, H, c) => { let s = `<rect width="${W}" height="${H}" fill="${c[0]}"/>`, d = GOLD + blurF('mb', 6) + grain(.04);
    for (let i = 0; i < Math.ceil(W / H * 6); i++) { let x = rnd(-H * .3, W), y = -20, p = `M${f(x)} ${y}`; while (y < H + 20) { const nx = x + rnd(10, 130), ny = y + rnd(90, 220); p += `Q${f(x + rnd(-40, 90))} ${f((y + ny) / 2)} ${f(nx)} ${f(ny)}`; x = nx; y = ny; } const gold = i % 4 === 0;
      s += `<path d="${p}" fill="none" stroke="${c[2]}" stroke-opacity=".35" stroke-width="${f(rnd(14, 40))}" filter="url(#mb)"/><path d="${p}" fill="none" stroke="${gold ? 'url(#gd)' : c[1]}" stroke-opacity="${gold ? .95 : .45}" stroke-width="${f(gold ? rnd(2, 4.5) : rnd(.8, 2))}"/>`; }
    return [d, s + grainRect(W, H)]; };
  [['#ffffff', '#8f8c88', '#cfccc8'], ['#1a1a1a', '#bdb8b0', '#3a3a3a'], ['#eef3ee', '#6f8a78', '#c6d6ca'], ['#fbf1f1', '#b88a8a', '#ecd2d2'], ['#eef2f8', '#6f86a8', '#c9d4e6'], ['#f5efe4', '#9b8466', '#e1d3bd']].forEach((p, i) => add(`Marble ${i + 1}`, 'luxe', p, marble));

  /* ---------- 7. gold frames ---------- */
  const goldFrame = st => (W, H, c) => { const dark = c[0] < '#5'; let s = `<rect width="${W}" height="${H}" fill="${c[0]}"/><rect width="${W}" height="${H}" fill="url(#rg)" opacity="${dark ? 1 : .35}"/>`, d = rad('rg', c[2], c[0]) + GOLD + grain(.05); const m = H * .05, t = H * .005;
    s += `<rect x="${f(m)}" y="${f(m)}" width="${f(W - 2 * m)}" height="${f(H - 2 * m)}" fill="none" stroke="url(#gd)" stroke-width="${f(t * 2)}"/><rect x="${f(m + H * .016)}" y="${f(m + H * .016)}" width="${f(W - 2 * m - H * .032)}" height="${f(H - 2 * m - H * .032)}" fill="none" stroke="url(#gd)" stroke-width="${f(t)}"/>`;
    const orn = (x, y, a) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${a})" fill="none" stroke="url(#gd)" stroke-width="${f(t * .9)}"><path d="M0 ${f(H * .09)}C0 ${f(H * .03)} ${f(H * .03)} 0 ${f(H * .09)} 0"/><path d="M${f(H * .02)} ${f(H * .12)}C${f(H * .02)} ${f(H * .05)} ${f(H * .05)} ${f(H * .02)} ${f(H * .12)} ${f(H * .02)}"/><circle cx="${f(H * .03)}" cy="${f(H * .03)}" r="${f(H * .01)}" fill="url(#gd)"/></g>`;
    if (st > 0) s += orn(m + H * .03, m + H * .03, 0) + orn(W - m - H * .03, m + H * .03, 90) + orn(W - m - H * .03, H - m - H * .03, 180) + orn(m + H * .03, H - m - H * .03, 270);
    if (st > 1) for (let i = 0; i < 60; i++) s += `<circle cx="${f(rnd(0, W))}" cy="${f(pick([rnd(0, H * .2), rnd(H * .8, H)]))}" r="${f(rnd(1, 3.5))}" fill="url(#gd)" opacity="${f(rnd(.4, 1))}"/>`;
    return [d, s + grainRect(W, H)]; };
  [[0, 'beige'], [1, 'navy'], [2, 'wine'], [1, 'emerald'], [2, 'noir'], [1, 'blush'], [0, 'sage'], [2, 'beige']].forEach(([st, p], i) => add(`Gold frame ${i + 1}`, 'gold', p, goldFrame(st)));

  /* ---------- 8. patterns ---------- */
  const pat = type => (W, H, c) => { const u = H / 12; let tile = '', tw = u * 2, th = u * 2;
    if (type === 'dots') tile = `<circle cx="${f(u)}" cy="${f(u)}" r="${f(u * .12)}" fill="${c[1]}"/>`;
    if (type === 'stripes') { tw = u; th = u; tile = `<rect width="${f(u * .08)}" height="${f(u)}" fill="${c[1]}" opacity=".5"/>`; }
    if (type === 'lattice') tile = `<path d="M0 ${f(u)}L${f(u)} 0L${f(2 * u)} ${f(u)}L${f(u)} ${f(2 * u)}Z" fill="none" stroke="${c[1]}" stroke-width="${f(u * .03)}" opacity=".6"/><circle cx="${f(u)}" cy="${f(u)}" r="${f(u * .07)}" fill="${c[1]}" opacity=".6"/>`;
    if (type === 'scallop') { th = u; tile = `<path d="M0 ${f(u)}A${f(u)} ${f(u)} 0 0 1 ${f(2 * u)} ${f(u)}" fill="none" stroke="${c[1]}" stroke-width="${f(u * .04)}" opacity=".5"/>`; }
    if (type === 'herring') tile = `<path d="M0 0L${f(u)} ${f(u)}L${f(2 * u)} 0M0 ${f(u)}L${f(u)} ${f(2 * u)}L${f(2 * u)} ${f(u)}" fill="none" stroke="${c[1]}" stroke-width="${f(u * .05)}" opacity=".35"/>`;
    if (type === 'floral') tile = [...Array(5)].map((_, i) => `<ellipse cx="${f(u)}" cy="${f(u * .62)}" rx="${f(u * .16)}" ry="${f(u * .32)}" transform="rotate(${i * 72} ${f(u)} ${f(u)})" fill="${c[1]}" opacity=".16"/>`).join('') + `<circle cx="${f(u)}" cy="${f(u)}" r="${f(u * .1)}" fill="${c[2]}"/>`;
    if (type === 'grid') tile = `<path d="M0 0H${f(tw)}M0 0V${f(th)}" stroke="${c[1]}" stroke-width="${f(u * .03)}" opacity=".45"/>`;
    let s = `<rect width="${W}" height="${H}" fill="${c[0]}"/><rect width="${W}" height="${H}" fill="url(#pt)"/>`, d = `<pattern id="pt" width="${f(tw)}" height="${f(th)}" patternUnits="userSpaceOnUse"${type === 'stripes' ? ' patternTransform="rotate(35)"' : ''}>${tile}</pattern>` + grain(.05);
    if (type === 'terrazzo') { s = `<rect width="${W}" height="${H}" fill="${c[0]}"/>`; for (let i = 0; i < W * H / 9000; i++) { const x = rnd(0, W), y = rnd(0, H), r = rnd(3, 16), n = 5; s += `<path d="M${[...Array(n)].map((_, k) => { const a = k / n * 2 * PI, q = r * rnd(.6, 1.2); return f(x + Math.cos(a) * q) + ' ' + f(y + Math.sin(a) * q); }).join('L')}Z" fill="${c[1 + i % 3]}" opacity="${f(rnd(.5, .9))}"/>`; } }
    return [d, s + grainRect(W, H)]; };
  [['dots', 'beige'], ['stripes', 'blush'], ['lattice', 'lemon'], ['scallop', 'sky'], ['herring', 'sage'], ['floral', 'rose'], ['grid', 'olive'], ['terrazzo', 'peach']].forEach(([t, p], i) => add(`Pattern ${i + 1}`, 'pattern', p, pat(t)));

  /* ---------- 9. dark and shiny ---------- */
  const luxe = type => (W, H, c) => { let s = `<rect width="${W}" height="${H}" fill="url(#rg)"/>`, d = rad('rg', c[2], c[0]) + GOLD + grain(.06) + blurF('bk', 4);
    if (type === 'bokeh') for (let i = 0; i < W * H / 9000; i++) s += `<circle cx="${f(rnd(0, W))}" cy="${f(rnd(0, H))}" r="${f(rnd() < .7 ? rnd(2, 8) : rnd(18, 50))}" fill="${pick([c[1], c[3], c[4]])}" opacity="${f(rnd(.15, .6))}" filter="url(#bk)"/>`;
    if (type === 'stars') for (let i = 0; i < W * H / 3000; i++) s += `<circle cx="${f(rnd(0, W))}" cy="${f(rnd(0, H))}" r="${f(rnd(.6, 2.4))}" fill="${c[3]}" opacity="${f(rnd(.3, 1))}"/>`;
    if (type === 'dust') for (let i = 0; i < W * H / 2500; i++) { const x = rnd(0, W), y = H - Math.abs(rnd(-1, 1) * rnd(0, 1)) * H; s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(rnd(.6, 3))}" fill="url(#gd)" opacity="${f(rnd(.3, 1))}"/>`; }
    if (type === 'rays') for (let i = 0; i < 16; i++) s += `<path d="M${f(W / 2)} ${f(-H * .2)}L${f(W / 2 + (i - 7.5) * W * .1)} ${f(H * 1.2)}L${f(W / 2 + (i - 7.2) * W * .1)} ${f(H * 1.2)}Z" fill="${c[1]}" opacity=".06"/>`;
    return [d, s + grainRect(W, H)]; };
  [['bokeh', 'noir'], ['stars', 'navy'], ['dust', 'wine'], ['rays', 'emerald'], ['bokeh', 'wine'], ['dust', 'noir']].forEach(([t, p], i) => add(`Shine ${i + 1}`, 'dark', p, luxe(t)));

  /* ---------- 10. papers ---------- */
  const paper = (fq, o) => (W, H, c) => [grain(o, fq) + `<filter id="fb"><feTurbulence type="fractalNoise" baseFrequency=".004" numOctaves="3" seed="${Math.floor(rnd(1, 50))}"/><feColorMatrix values="0 0 0 0 ${parseInt(c[4].slice(1, 3), 16) / 255} 0 0 0 0 ${parseInt(c[4].slice(3, 5), 16) / 255} 0 0 0 0 ${parseInt(c[4].slice(5, 7), 16) / 255} 0 0 0 .18 0"/></filter>`, (() => { const [fd, fb] = fill(W, H, [c[0], c[3], c[2], c[3]], .35); return fb.replace('</rect>', '') + `<rect width="${W}" height="${H}" filter="url(#fb)"/>${grainRect(W, H)}` + paperTop(W, H, .2) + `<defs>${fd}</defs>`; })()];
  [[.9, .1, 'beige'], [.6, .12, ['#d6b58c', '#b08a5a', '#c9a476', '#e0c49c', '#6b4a24']], [1.4, .08, ['#f6f3ee', '#ccc', '#ddd', '#eee', '#8a8378']], [.7, .14, ['#c9c7c3', '#999', '#aaa', '#bbb', '#55524d']], [1.1, .08, 'blush'], [.9, .09, 'sage']].forEach(([fq, o, p], i) => add(`Paper ${i + 1}`, 'paper', p, paper(fq, o)));

  /* ---------- the image for one backdrop at one shape ---------- */
  const cache = new Map();
  function asset(n, ar) {
    const a = Math.max(.25, Math.min(6, Math.round(ar * 20) / 20)), key = n + '|' + a; if (cache.has(key)) return cache.get(key);
    const b = L[n]; if (!b) return null; seed = 1000 + n * 97; const H = 1000, W = Math.round(H * a), [defs, b0] = b.fn(W, H, b.pal), light = !/^#[0-4]/.test(b.pal[0]) && !['paper', 'wash', 'leaf', 'shadow'].includes(b.kind), body = b0 + (light ? `<rect width="${W}" height="${H}" fill="${b.pal[0]}" opacity="${b.kind === 'pattern' ? .2 : .38}"/>` : '');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" preserveAspectRatio="none"><defs>${defs}</defs>${body}</svg>`;
    const o = { id: 'bd' + n, name: b.name, w: W, h: H, url: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg) }; cache.set(key, o); return o;
  }
  const KINDS = [['', 'Ella', 'All'], ['wash', 'Watercolour', 'Watercolour'], ['leaf', 'Leaves', 'Leaves'], ['boho', 'Boho', 'Boho'], ['torn', 'Torn paper', 'Torn paper'], ['shadow', 'Shadow', 'Shadows'], ['luxe', 'Marble', 'Marble'], ['gold', 'Gold frame', 'Gold frames'], ['pattern', 'Pattern', 'Patterns'], ['dark', 'Dark', 'Dark'], ['paper', 'Paper', 'Paper']];
  return { list: L, asset, KINDS };
})();

/* own drawn elements: leaf sprigs, wreaths and dividers in a few colours (any size, they are SVG) */
const OWN_ELEMENTS = (() => {
  const out = [], put = (name, kind, W, H, body, defs = '') => out.push({ id: 'oe' + out.length, name, kind, w: W, h: H, url: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs>${defs}</defs>${body}</svg>`) });
  const G = '<linearGradient id="gd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8f6a26"/><stop offset=".35" stop-color="#e9cf8b"/><stop offset=".6" stop-color="#b8893b"/><stop offset="1" stop-color="#f5e3ae"/></linearGradient>';
  const cols = [['Sage', '#7f9772'], ['Olive', '#5f6640'], ['Gold', 'url(#gd)'], ['Blush', '#d59a9a'], ['Eucalyptus', '#6f9a94'], ['Black', '#1a1a1a']];
  const leafS = (x, y, a, sz, c, line) => { const ex = x + Math.cos(a) * sz, ey = y + Math.sin(a) * sz, w = sz * .36, cx = (x + ex) / 2, cy = (y + ey) / 2, ox = -Math.sin(a) * w, oy = Math.cos(a) * w;
    return `<path d="M${x.toFixed(1)} ${y.toFixed(1)}Q${(cx + ox).toFixed(1)} ${(cy + oy).toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}Q${(cx - ox).toFixed(1)} ${(cy - oy).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}Z" ${line ? `fill="none" stroke="${c}" stroke-width="2.4"` : `fill="${c}"`}/>`; };
  /* a sprig along a gentle curve */
  const sprig = (x0, y0, x1, y1, bend, n, sz, c, line, flip = 1) => { let p = '', s = ''; const pt = t => { const mx = (x0 + x1) / 2 - (y1 - y0) * bend, my = (y0 + y1) / 2 + (x1 - x0) * bend, u = 1 - t; return [u * u * x0 + 2 * u * t * mx + t * t * x1, u * u * y0 + 2 * u * t * my + t * t * y1]; };
    for (let i = 0; i <= 40; i++) { const [x, y] = pt(i / 40); p += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); }
    for (let i = 1; i <= n; i++) { const t = i / (n + .6), [x, y] = pt(t), [x2, y2] = pt(t + .01), a = Math.atan2(y2 - y, x2 - x), k = sz * (1 - t * .45); s += leafS(x, y, a - .75 * flip, k, c, line) + leafS(x, y, a + .75 * flip, k * .92, c, line); }
    const [ex, ey] = pt(1), [bx, by] = pt(.97); s += leafS(ex, ey, Math.atan2(ey - by, ex - bx), sz * .6, c, line);
    return `<path d="${p}" fill="none" stroke="${c}" stroke-width="3"/>` + s; };
  cols.forEach(([n, c]) => {
    put(`${n} sprig`, 'leaf', 600, 900, sprig(300, 880, 330, 40, .12, 8, 120, c, false), G);
    put(`${n} line sprig`, 'leaf', 600, 900, sprig(300, 880, 300, 40, -.1, 7, 130, c, true), G);
    put(`${n} corner`, 'leaf', 900, 900, sprig(20, 20, 860, 160, .1, 7, 110, c, false) + sprig(20, 20, 160, 860, -.1, 7, 110, c, false), G);
    let w = ''; for (let i = 0; i < 2; i++) w += sprig(450, 840, i ? 820 : 80, 300, i ? -.25 : .25, 8, 85, c, false, i ? -1 : 1);
    put(`${n} wreath`, 'leaf', 900, 900, w, G);
    put(`${n} divider`, 'line', 1400, 300, `<path d="M40 150H560M840 150H1360" stroke="${c}" stroke-width="3"/>` + sprig(700, 150, 560, 110, .2, 4, 60, c, false) + sprig(700, 150, 840, 110, -.2, 4, 60, c, false, -1) + `<circle cx="700" cy="150" r="12" fill="${c}"/>`, G);
  });
  return out;
})();

/* Backdrops panel: drawn ones for any shape + your own pictures (this computer only) */
const Backdrop = (() => {
  const area = a => { const { W, H } = S.size; return a === 'L' ? { x: 0, y: 0, w: W / 2, h: H } : a === 'R' ? { x: W / 2, y: 0, w: W / 2, h: H } : { x: 0, y: 0, w: W, h: H }; };
  const mine = () => [...S.assets.values()].filter(a => a.group === 'bdpack'), ups = () => [...S.assets.values()].filter(a => a.group === 'mybd');
  function panel(tab) {   // tab = the Background tab: starts with the backgrounds of the new sheets
    const ar = S.bdArea || 'F', up = ups(), k = S.bdKind === 'my' && !up.length ? 'sheet' : S.bdKind ?? (tab ? 'sheet' : ''), { W, H } = S.size, r = area(ar), ratio = r.w / r.h, own = mine();
    const kinds = [['sheet', '✨ New sheets', NewSheets.backs.filter(b => b[ar]).length], ...(up.length ? [['my', L('Nanna backgrounds', 'My backgrounds'), up.length]] : []), ...BACKDROPS.KINDS.map(([v, kn, en]) => [v, L(kn, en), v ? BACKDROPS.list.filter(b => b.kind === v).length : BACKDROPS.list.length]), ...(own.length ? [['mine', L('Photo backdrops', 'Photo backdrops'), own.length]] : [])];
    const sp = curSp(), has = sp && sp.items.some(i => i.bdrop);
    const cards = k === 'sheet' ? NewSheets.backs.map((b, i) => !b[ar] ? '' : `<button class="bdc" data-bdsheet="${i}" title="${b.name}"><span class="bkp" data-bkp="${i}" style="aspect-ratio:${ratio}"></span><i>${b.name}</i></button>`)
      : k === 'mine' || k === 'my' ? (k === 'my' ? up : own).map(a => `<button class="bdc" data-bdasset="${a.id}" title="${a.name}"><span style="aspect-ratio:${ratio};background-image:url(&quot;${a.tu || a.url}&quot;)"></span>${k === 'my' ? `<b class="bdel" data-bddel="${a.id}" title="${L('Tegi', 'Remove')}">×</b>` : ''}</button>`)
      : BACKDROPS.list.map((b, i) => [b, i]).filter(([b]) => !k || b.kind === k).map(([b, i]) => `<button class="bdc" data-bd="${i}" title="${b.name}"><img loading="lazy" style="aspect-ratio:${ratio}" src="${BACKDROPS.asset(i, Math.min(ratio, 3)).url}" alt=""><i>${b.name}</i></button>`);
    return `<p class="hint">${L('Click = sheet hinde backdrop. Yaava album size aadru adakke thanaagi fit aagutte, HD-alli print aagutte.', 'Click to put a backdrop behind the sheet. It fits any album size by itself and prints sharp.')}</p>
      <div class="btnrow"><button class="primary" id="upBack">+ ${L('Nanna background', 'My background')}</button><button id="upBackDir">📁 ${L('Folder add maadi', 'Add a folder')}</button></div>
      <div class="seg">${[['L', 'Left page'], ['R', 'Right page'], ['F', 'Full sheet']].map(([v, n]) => `<button class="small${ar === v ? ' on' : ''}" data-bdarea="${v}">${n}</button>`).join('')}</div>
      <div class="btnrow">${has ? `<button data-bdx="1">✕ ${L('Backdrop tegi', 'Remove backdrop')}</button><button data-bdall="1">${L('Ella sheets-ge ide', 'Same on all sheets')}</button>` : ''}</div>
      ${has ? `<div class="seg">${[[.45, L('Tumba light', 'Very light')], [.7, 'Light'], [1, 'Full']].map(([v, n]) => `<button class="small${(sp.items.find(i => i.bdrop).opacity ?? 1) === v ? ' on' : ''}" data-bdop="${v}">${n}</button>`).join('')}</div>` : ''}
      <div class="chips echips">${kinds.map(([v, n, c]) => `<button class="fchip${k === v ? ' on' : ''}" data-bdk="${v}">${n} (${c})</button>`).join('')}</div>
      <div class="bdg">${cards.join('')}</div>`;
  }
  function put(spec, sps) {
    const a = S.bdArea || 'F'; if (!curSp()) return toast(L('Modalu photos upload maadi athava + New sheet', 'Upload photos or add a sheet first'));
    snap(true);
    for (const sp of sps || [curSp()]) {
      sp.items = sp.items.filter(i => !(i.bdrop && (a === 'F' || i.bdrop === a)));
      if (spec.sheet != null) sp.items.unshift(...NewSheets.make(spec.sheet, a));
      else sp.items.unshift({ id: uid(), kind: 'art', asset: spec.asset || null, ...(spec.bd != null ? { bd: spec.bd } : { cover: true }), ...area(a), rot: 0, opacity: 1, tint: null, flip: false, user: true, fix: true, bdrop: a }); fix(sp);
      drawSheet(sp);
    }
    renderTab(); renderProps(); toast(L('Backdrop bantu', 'Backdrop added'), 5000, true);
  }
  function bind(body) {
    body.querySelectorAll('[data-bdarea]').forEach(b => b.onclick = () => { S.bdArea = b.dataset.bdarea; renderTab(); });
    body.querySelectorAll('[data-bdk]').forEach(b => b.onclick = () => { S.bdKind = b.dataset.bdk; renderTab(); });
    body.querySelectorAll('[data-bd]').forEach(b => b.onclick = () => put({ bd: +b.dataset.bd }));
    body.querySelectorAll('[data-bdsheet]').forEach(b => b.onclick = () => put({ sheet: +b.dataset.bdsheet }));
    Sheets.lazy(null, '[data-bkp]', el => NewSheets.card(+el.dataset.bkp, S.bdArea || 'F'), body);
    body.querySelector('#upBack').onclick = () => $('#fileBack').click(); body.querySelector('#upBackDir').onclick = () => $('#dirBack').click();
    body.querySelectorAll('[data-bddel]').forEach(b => b.onclick = async e => { e.stopPropagation(); await DB.del('assets', b.dataset.bddel); S.assets.delete(b.dataset.bddel); renderTab(); });
    body.querySelectorAll('[data-bdasset]').forEach(b => b.onclick = () => put({ asset: b.dataset.bdasset }));
    const x = body.querySelector('[data-bdx]'); if (x) x.onclick = () => { const sp = curSp(); snap(true); sp.items = sp.items.filter(i => !i.bdrop); drawSheet(sp); renderTab(); renderProps(); toast(L('Backdrop tegeyithu', 'Backdrop removed'), 5000, true); };
    body.querySelectorAll('[data-bdop]').forEach(b => b.onclick = () => { const sp = curSp(); snap(true); sp.items.forEach(i => { if (i.bdrop) i.opacity = +b.dataset.bdop; }); drawSheet(sp); renderTab(); });
    const al = body.querySelector('[data-bdall]'); if (al) al.onclick = () => { const src = curSp().items.filter(i => i.bdrop); snap(true); S.spreads.forEach(sp => { if (sp === curSp()) return; sp.items = [...src.map(i => ({ ...i, id: uid() })), ...sp.items.filter(i => !i.bdrop)]; drawSheet(sp); }); toast(L('Ella sheets-ge backdrop bantu', 'Backdrop on all sheets'), 5000, true); };
  }
  /* your own picture as a background: the file itself is kept, so it prints as sharp as it is */
  async function importFile(f) {
    const b = await createImageBitmap(f), c = Render.canvas(400, 400 * b.height / b.width), w = b.width, h = b.height; c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); b.close();
    const small = await new Promise(r => c.toBlob(r, 'image/webp', .85)), a = { id: 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: cleanName(f.name), group: 'mybd', blob: f, small, w, h };
    if (DB.ok()) await DB.put('assets', a); S.assets.set(a.id, { ...a, url: URL.createObjectURL(f), tu: URL.createObjectURL(small) });
  }
  /* after a size change or a new design: backdrops fill their page again and stay at the back */
  function fix(sp) {
    const b = sp.items.filter(i => i.bdrop); if (!b.length) return;
    const has = k => b.some(i => i.bdrop === k || i.bdrop === 'F'), W2 = S.size.W / 2;   // your backdrop takes the place of the design's own
    sp.items = sp.items.filter(i => !i.bdesign || !(has('F') || (i.x < W2 - .01 ? has('L') : has('R'))) || (i.w > W2 + .01 && !has('F') && !(has('L') && has('R')))); b.forEach(i => Object.assign(i, i.sub ? NewSheets.place(i, area(i.bdrop)) : area(i.bdrop))); sp.items = [...sp.items.filter(i => i.bdesign), ...b.filter(i => i.bdrop === 'F'), ...b.filter(i => i.bdrop !== 'F'), ...sp.items.filter(i => !i.bdrop && !i.bdesign)]; }
  /* your own pictures (private pack, this computer only) */
  function load() {
    const P = window.ELEMENT_PACK || window.USER_PACK; OWN_ELEMENTS.forEach(e => S.assets.set(e.id, { ...e, group: 'own' })); if (!P) return;
    const blob = d => { const bin = atob(d.slice(d.indexOf(',') + 1)), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); return URL.createObjectURL(new Blob([u8], { type: d.slice(5, d.indexOf(';')) })); };
    const url = e => e.d ? blob(e.d) : e.src;   // pictures inside the file (works from a folder) or beside it (website)
    (P.elements || []).forEach(e => S.assets.set(e.id, { id: e.id, name: e.name, kind: e.kind, group: 'pack', w: e.w, h: e.h, url: url(e) }));
    (P.backdrops || []).forEach(e => S.assets.set(e.id, { id: e.id, name: e.name, group: 'bdpack', w: e.w, h: e.h, url: url(e), tu: e.t }));
  }
  return { panel, bind, put, fix, load, area, importFile };
})();
