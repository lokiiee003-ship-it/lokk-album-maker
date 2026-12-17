/* Built-in decorative elements: original SVG artwork, drawn in black so any colour can be applied. */
const ORNAMENTS = (() => {
  const list = [];
  const S = 'fill="none" stroke="#000" stroke-linecap="round" stroke-linejoin="round"';
  function add(name, w, h, body, tint = '#b8893b') {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 4}" height="${h * 4}">${body}</svg>`;
    list.push({ id: 'orn' + list.length, name, w, h, tint, builtin: true,
      url: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg) });
  }
  const r = n => +n.toFixed(2);
  const petal = (cx, cy, rx, ry, a) => `<ellipse cx="${r(cx)}" cy="${r(cy)}" rx="${rx}" ry="${ry}" transform="rotate(${r(a)} ${r(cx)} ${r(cy)})"/>`;

  add('Corner swirl', 200, 200, `<g ${S} stroke-width="3">
    <path d="M8 192 C8 110 50 50 120 24 C150 13 172 10 192 8"/>
    <path d="M8 150 C30 140 40 120 34 100 C28 82 10 84 12 98 C14 108 26 106 26 98"/>
    <path d="M50 192 C60 170 80 160 100 166 C118 172 116 190 102 188 C94 187 94 178 100 177"/>
    <path d="M62 66 C82 74 94 62 94 48 C94 34 80 32 77 40 C74 47 82 50 85 45"/>
    <path d="M120 24 C128 40 142 46 158 40"/><path d="M30 120 C46 128 58 124 64 112"/></g>
    <g fill="#000">${petal(42, 64, 11, 4, -40)}${petal(150, 26, 10, 4, 20)}${petal(76, 150, 10, 4, -60)}
    <circle cx="192" cy="8" r="5"/><circle cx="8" cy="192" r="5"/><circle cx="26" cy="98" r="3"/><circle cx="100" cy="177" r="3"/></g>`);

  add('Divider', 400, 40, `<g ${S} stroke-width="2"><path d="M12 20 H168 M232 20 H388"/></g>
    <g fill="#000"><path d="M200 5 L215 20 L200 35 L185 20Z"/><circle cx="176" cy="20" r="3.5"/><circle cx="224" cy="20" r="3.5"/>
    <circle cx="8" cy="20" r="3"/><circle cx="392" cy="20" r="3"/></g>`);

  add('Heart', 100, 90, `<path fill="#000" d="M50 88 C20 65 2 48 2 28 C2 12 14 2 28 2 C38 2 46 8 50 16 C54 8 62 2 72 2 C86 2 98 12 98 28 C98 48 80 65 50 88Z"/>`, '#c0392b');

  add('Rings', 200, 140, `<g ${S} stroke-width="8"><circle cx="76" cy="80" r="50"/><circle cx="126" cy="80" r="50"/></g>
    <path fill="#000" d="M76 8 L88 22 L76 32 L64 22Z"/>`);

  (() => { // leaf branch
    let b = `<path ${S} stroke-width="3" d="M10 100 Q150 20 290 60"/><g fill="#000">`;
    for (let i = 1; i < 10; i++) {
      const t = i / 10, x = (1 - t) ** 2 * 10 + 2 * (1 - t) * t * 150 + t * t * 290, y = (1 - t) ** 2 * 100 + 2 * (1 - t) * t * 20 + t * t * 60;
      const side = i % 2 ? -1 : 1;
      b += petal(x + 4, y + side * 13, 15, 6, side * 55 - 15);
    }
    add('Leaf branch', 300, 120, b + '</g>', '#6b7f4f');
  })();

  add('Ornate frame', 300, 200, `<g ${S}><rect x="6" y="6" width="288" height="188" stroke-width="3"/><rect x="18" y="18" width="264" height="164" stroke-width="1.5"/></g>
    <g fill="#000"><circle cx="18" cy="18" r="6"/><circle cx="282" cy="18" r="6"/><circle cx="18" cy="182" r="6"/><circle cx="282" cy="182" r="6"/>
    <path d="M150 0 L160 6 L150 12 L140 6Z M150 188 L160 194 L150 200 L140 194Z"/></g>`);

  (() => { // mandala
    let b = `<g fill="#000">`;
    for (let k = 0; k < 16; k++) { const a = k * 22.5, rad = a * Math.PI / 180; b += petal(100 + 58 * Math.cos(rad), 100 + 58 * Math.sin(rad), 16, 6, a); }
    for (let k = 0; k < 8; k++) { const a = k * 45 + 22.5, rad = a * Math.PI / 180; b += petal(100 + 86 * Math.cos(rad), 100 + 86 * Math.sin(rad), 12, 5, a); }
    b += `<circle cx="100" cy="100" r="18"/></g><g ${S} stroke-width="2.5"><circle cx="100" cy="100" r="36"/><circle cx="100" cy="100" r="74"/></g>`;
    add('Mandala', 200, 200, b);
  })();

  add('Lotus', 200, 130, `<g fill="#000"><path d="M100 10 C120 40 122 80 100 118 C78 80 80 40 100 10Z"/>
    <path d="M96 118 C70 100 52 70 54 36 C76 52 92 80 96 118Z"/><path d="M104 118 C130 100 148 70 146 36 C124 52 108 80 104 118Z"/>
    <path d="M92 120 C60 118 30 100 14 74 C44 76 74 92 92 120Z"/><path d="M108 120 C140 118 170 100 186 74 C156 76 126 92 108 120Z"/></g>`, '#c2417a');

  add('Sparkle', 100, 100, `<path fill="#000" d="M50 0 C54 38 62 46 100 50 C62 54 54 62 50 100 C46 62 38 54 0 50 C38 46 46 38 50 0Z"/>`);

  add('Arch frame', 200, 300, `<g ${S}><path stroke-width="4" d="M10 292 V100 A90 90 0 0 1 190 100 V292Z"/><path stroke-width="1.5" d="M22 280 V102 A78 78 0 0 1 178 102 V280Z"/></g>`);

  add('Brush blob', 300, 200, `<path fill="#000" d="M40 60 C70 10 160 0 220 20 C280 40 300 90 280 140 C262 186 190 198 130 188 C70 178 10 160 6 120 C2 90 20 80 40 60Z"/>`, '#d9c7b0');

  add('Corner lines', 300, 200, `<g ${S} stroke-width="4"><path d="M6 50 V6 H50 M250 6 H294 V50 M294 150 V194 H250 M50 194 H6 V150"/></g>`);

  add('Swash', 300, 60, `<path ${S} stroke-width="3" d="M5 40 C60 8 110 56 160 30 C200 10 240 22 295 14"/><circle cx="295" cy="14" r="3.5" fill="#000"/>`);

  (() => {
    let b = '<g fill="#000">';
    for (let k = 0; k < 36; k++) { const a = k * 10 * Math.PI / 180; b += `<circle cx="${r(100 + 90 * Math.cos(a))}" cy="${r(100 + 90 * Math.sin(a))}" r="${k % 3 ? 2.5 : 4.5}"/>`; }
    add('Dot ring', 200, 200, b + '</g>');
  })();

  add('Diya', 200, 160, `<g fill="#000"><path d="M100 18 C86 48 90 74 100 84 C110 74 114 48 100 18Z"/>
    <path d="M16 96 H184 C176 130 140 148 100 148 C60 148 24 130 16 96Z"/><rect x="80" y="148" width="40" height="8" rx="3"/></g>`, '#d4880f');

  add('Rose petals', 300, 200, `<g fill="#000">
    ${[[40, 40, 20], [120, 30, -30], [220, 50, 60], [70, 120, 110], [170, 110, 10], [260, 150, -70], [110, 180, 140], [30, 170, 40], [200, 180, -20]]
      .map(([x, y, a]) => `<path transform="translate(${x} ${y}) rotate(${a})" d="M0 -14 C9 -8 10 6 0 14 C-10 6 -9 -8 0 -14Z"/>`).join('')}</g>`, '#b3202c');

  (() => {
    let b = `<circle cx="100" cy="100" r="78" ${S} stroke-width="2"/><g fill="#000">`;
    for (let k = 0; k < 28; k++) { const a = k * 360 / 28, rad = a * Math.PI / 180; b += petal(100 + 78 * Math.cos(rad), 100 + 78 * Math.sin(rad), 11, 4.5, a + 60); }
    add('Leaf wreath', 200, 200, b + '</g>', '#6b7f4f');
  })();

  add('Butterfly', 200, 160, `<g fill="#000">${petal(64, 56, 44, 30, -30)}${petal(136, 56, 44, 30, 30)}${petal(72, 112, 30, 20, 30)}${petal(128, 112, 30, 20, -30)}
    <rect x="96" y="40" width="8" height="96" rx="4"/></g><path ${S} stroke-width="3" d="M98 42 C90 20 80 14 72 12 M102 42 C110 20 120 14 128 12"/>`, '#8e5ec9');

  add('Thin frame', 300, 200, `<rect x="4" y="4" width="292" height="192" ${S} stroke-width="3"/>`, '#ffffff');

  add('Kolam dots', 200, 200, (() => {
    let b = `<path ${S} stroke-width="3" d="M100 10 L190 100 L100 190 L10 100Z M100 55 L145 100 L100 145 L55 100Z"/><g fill="#000">`;
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) if (Math.abs(i - 2) + Math.abs(j - 2) <= 2) b += `<circle cx="${20 + i * 40}" cy="${20 + j * 40}" r="5"/>`;
    return b + '</g>';
  })(), '#c0392b');

  add('Star scatter', 300, 120, `<g fill="#000">${[[30, 30, 14], [90, 80, 9], [150, 26, 18], [210, 86, 10], [270, 40, 13]]
    .map(([x, y, s]) => `<path transform="translate(${x} ${y}) scale(${s / 50})" d="M0 -50 C4 -12 12 -4 50 0 C12 4 4 12 0 50 C-4 12 -12 4 -50 0 C-12 -4 -4 -12 0 -50Z"/>`).join('')}</g>`);

  return list;
})();
