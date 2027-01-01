/* the picture of an art item: a drawn backdrop is made for the item's own shape, so it never stretches */
const artOf = it => it.ol ? outlineArt(it) : it.bd != null && typeof BACKDROPS !== 'undefined' ? BACKDROPS.asset(it.bd, it.w / it.h) : S.assets.get(it.asset);
/* Drawing sheets: SVG for the on-screen editor, canvas for print export.
   Both use the same shape paths and crop maths so the export matches the screen. */
const Render = (() => {
  const SHAPES = { rect: 'Square', round: 'Rounded', capsule: 'Capsule', circle: 'Circle / oval', arch: 'Arch top', archdown: 'Arch bottom',
    dR: 'D shape right', dL: 'D shape left', diagR: 'Diagonal right', diagL: 'Diagonal left', leaf: 'Leaf' }, PATHS = {};

  function shapePath(s, w, h, ox = 0, oy = 0) {
    const X = v => (ox + v).toFixed(4), Y = v => (oy + v).toFixed(4), n = v => v.toFixed(4);
    const free = s && s.startsWith('p:') ? s.slice(2) : PATHS[s];   // a drawn form in a 0..1 box
    if (free) { let k = 0; return free.replace(/-?\d*\.?\d+(?:e-?\d+)?/g, v => (k++ % 2 ? Y(+v * h) : X(+v * w))); }
    const rr = r => { r = Math.min(r, w / 2, h / 2);
      return `M${X(r)} ${Y(0)}H${X(w - r)}A${n(r)} ${n(r)} 0 0 1 ${X(w)} ${Y(r)}V${Y(h - r)}A${n(r)} ${n(r)} 0 0 1 ${X(w - r)} ${Y(h)}H${X(r)}A${n(r)} ${n(r)} 0 0 1 ${X(0)} ${Y(h - r)}V${Y(r)}A${n(r)} ${n(r)} 0 0 1 ${X(r)} ${Y(0)}Z`; };
    switch (s) {
      case 'round': return rr(Math.min(w, h) * .07);
      case 'capsule': return rr(Math.min(w, h) / 2);
      case 'circle': return `M${X(0)} ${Y(h / 2)}A${n(w / 2)} ${n(h / 2)} 0 1 1 ${X(w)} ${Y(h / 2)}A${n(w / 2)} ${n(h / 2)} 0 1 1 ${X(0)} ${Y(h / 2)}Z`;
      case 'arch': { const r = Math.min(w / 2, h); return `M${X(0)} ${Y(h)}V${Y(r)}A${n(w / 2)} ${n(r)} 0 0 1 ${X(w)} ${Y(r)}V${Y(h)}Z`; }
      case 'archdown': { const r = Math.min(w / 2, h); return `M${X(0)} ${Y(0)}H${X(w)}V${Y(h - r)}A${n(w / 2)} ${n(r)} 0 0 1 ${X(0)} ${Y(h - r)}Z`; }
      case 'dR': { const r = Math.min(w, h / 2); return `M${X(0)} ${Y(0)}H${X(w - r)}A${n(r)} ${n(h / 2)} 0 0 1 ${X(w - r)} ${Y(h)}H${X(0)}Z`; }
      case 'dL': { const r = Math.min(w, h / 2); return `M${X(w)} ${Y(0)}V${Y(h)}H${X(r)}A${n(r)} ${n(h / 2)} 0 0 1 ${X(r)} ${Y(0)}Z`; }
      case 'diagR': { const d = w * .16; return `M${X(0)} ${Y(0)}H${X(w)}L${X(w - d)} ${Y(h)}H${X(0)}Z`; }
      case 'diagL': { const d = w * .16; return `M${X(d)} ${Y(0)}H${X(w)}V${Y(h)}H${X(0)}Z`; }
      case 'leaf': { const r = Math.min(w, h) * .4; return `M${X(r)} ${Y(0)}H${X(w)}V${Y(h - r)}A${n(r)} ${n(r)} 0 0 1 ${X(w - r)} ${Y(h)}H${X(0)}V${Y(r)}A${n(r)} ${n(r)} 0 0 1 ${X(r)} ${Y(0)}Z`; }
      default: return `M${X(0)} ${Y(0)}H${X(w)}V${Y(h)}H${X(0)}Z`;
    }
  }

  /* where the photo sits inside its frame (w x h) for a crop position and zoom */
  function cover(ar, w, h, px, py, zoom) {
    let iw, ih;
    if (ar > w / h) { ih = h * zoom; iw = ih * ar; } else { iw = w * zoom; ih = iw / ar; }
    return { x: (w - iw) * px, y: (h - ih) * py, w: iw, h: ih };
  }

  /* the frame changed from o to it (its left / top edge moved by dx, dy): keep the photo where it was */
  function cropTo(it, o, dx, dy) {
    const b = border(o), n = border(it), ar = S.photos[it.photo].ar, r = cover(ar, o.w - 2 * b, o.h - 2 * b, o.px, o.py, o.zoom), iw = it.w - 2 * n, ih = it.h - 2 * n;
    it.zoom = Math.max(1, r.w / cover(ar, iw, ih, 0, 0, 1).w); const c = cover(ar, iw, ih, 0, 0, it.zoom), ox = c.w - iw, oy = c.h - ih;
    it.px = ox > .001 ? Math.min(1, Math.max(0, (dx + n - b - r.x) / ox)) : .5; it.py = oy > .001 ? Math.min(1, Math.max(0, (dy + n - b - r.y) / oy)) : .5;
  }

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const col = (c, sp) => {
    if (!c || c[0] !== '@') return c;
    const p = Color.palette(sp.accent || '#9b7bd1');
    return p[c.slice(1)] || p.accent;
  };
  /* drawn forms get their frame as a line along the edge (inside), so the photo fills the whole form */
  const drawn = it => !!(it.shape && (it.shape.startsWith('p:') || PATHS[it.shape])) && !it.mask;
  const border = it => drawn(it) ? 0 : Math.max(0, Math.min(it.border || 0, it.w / 3, it.h / 3)), pen = it => drawn(it) ? Math.max(0, it.border || 0) : 0;

  /* a colour block with a line around it: the line is on the outside, then a little space, then the colour */
  const edge = it => it.line ? Math.min(it.w / 3, it.h / 3, it.line + (it.lgap || 0)) : 0;

  /* ---------- SVG ---------- */
  function svgItem(sp, it, pre) {
    const id = pre + it.id, w = it.w, h = it.h;
    const gf = it.kind !== 'photo' && typeof Grade !== 'undefined' && Grade.svgOn(sp) ? ` filter="url(#${pre}gr)"` : '';
    let s = `<g data-id="${it.id}"${gf} transform="translate(${it.x} ${it.y})${it.rot ? ` rotate(${it.rot} ${w / 2} ${h / 2})` : ''}" opacity="${it.opacity ?? 1}"${it.fix ? ' pointer-events="none"' : ''}>`;
    if (it.kind === 'block') {
      const q = edge(it), z = it.line ? it.line / 2 : 0;
      if (z) s += `<rect width="${w}" height="${h}" fill="transparent"/><path d="${shapePath(it.shape || 'rect', w - 2 * z, h - 2 * z, z, z)}" fill="none" stroke="${col(it.lineColor || it.color, sp)}" stroke-width="${it.line}"/>`;
      s += `<path d="${shapePath(it.shape || 'rect', w - 2 * q, h - 2 * q, q, q)}" fill="${col(it.color, sp)}"/>`;
    } else if (it.kind === 'photo') {
      const b = border(it), outer = shapePath(it.shape, w, h), inner = b ? shapePath(it.shape, w - 2 * b, h - 2 * b, b, b) : outer;
      if (it.shadow) s += `<filter id="${id}s" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${it.shadow}"/></filter>
        <path d="${outer}" transform="translate(${it.shadow * .4} ${it.shadow * .6})" fill="#000" opacity=".35" filter="url(#${id}s)"/>`;
      if (b) s += `<path d="${outer}" fill="${col(it.borderColor, sp)}"/>`;
      const mask = it.mask && S.assets.get(it.mask);
      if (mask) s += `<mask id="${id}c" maskUnits="userSpaceOnUse" style="mask-type:alpha"><image href="${mask.url}" x="${b}" y="${b}" width="${w - 2 * b}" height="${h - 2 * b}" preserveAspectRatio="none"/></mask><g mask="url(#${id}c)">`;
      else s += `<clipPath id="${id}c"><path d="${inner}"/></clipPath><g clip-path="url(#${id}c)">`;
      const p = it.photo != null && S.photos[it.photo];
      if (p) {
        const r = cover(p.ar, w - 2 * b, h - 2 * b, it.px, it.py, it.zoom), ex = it.blur ? it.blur * 3 : 0;
        const f = it.bw || it.blur;
        if (f) s += `<filter id="${id}f" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">${it.bw ? '<feColorMatrix type="saturate" values="0"/>' : ''}${it.blur ? `<feGaussianBlur stdDeviation="${it.blur}"/>` : ''}</filter>`;
        s += `<image href="${(typeof Grade !== 'undefined' && Grade.thumb(sp, it.photo)) || p.thumb}" x="${b + r.x - ex}" y="${b + r.y - ex}" width="${r.w + 2 * ex}" height="${r.h + 2 * ex}" preserveAspectRatio="none"${f ? ` filter="url(#${id}f)"` : ''}/>`;
      } else {
        s += `<rect x="${b}" y="${b}" width="${w - 2 * b}" height="${h - 2 * b}" fill="#d6d6d6"/><text x="${w / 2}" y="${h / 2}" font-size="${Math.min(w, h) * .12}" text-anchor="middle" dominant-baseline="middle" fill="#888" font-family="sans-serif">+ photo</text>`;
      }
      if (it.fade) s += `<rect x="${b}" y="${b}" width="${w - 2 * b}" height="${h - 2 * b}" fill="#fff" opacity="${it.fade}"/>`;
      if (pen(it)) s += `<path d="${outer}" fill="none" stroke="${col(it.borderColor, sp)}" stroke-width="${2 * pen(it)}"/>`;
      s += `</g>`;
    } else if (it.kind === 'text') {
      const lines = textLines(it), anchor = { left: 'start', center: 'middle', right: 'end' }[it.align], ax = it.align === 'left' ? 0 : it.align === 'center' ? w / 2 : w;
      if (it.shadow) s += `<filter id="${id}t" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="${it.size * .03}" dy="${it.size * .04}" stdDeviation="${it.size * .05}" flood-opacity=".55"/></filter>`;
      s += `<rect width="${w}" height="${h}" fill="transparent"/><text font-family="'${it.font}'" font-size="${it.size}" font-weight="${it.weight}" font-style="${it.italic ? 'italic' : 'normal'}"
        fill="${col(it.color, sp)}" fill-opacity="${it.fillOpacity ?? 1}" letter-spacing="${it.spacing * it.size}" text-anchor="${anchor}"
        ${it.stroke ? `stroke="${col(it.strokeColor, sp)}" stroke-width="${it.stroke * it.size}" paint-order="stroke" stroke-linejoin="round"` : ''} ${it.shadow ? `filter="url(#${id}t)"` : ''}>`;
      lines.forEach((l, i) => { s += `<tspan x="${ax}" y="${baseline(it, i)}">${esc(l) || ' '}</tspan>`; });
      s += `</text>`;
    } else if (it.kind === 'art') {
      const a = artOf(it);
      if (a) {
        if (it.tint) s += `<filter id="${id}a" color-interpolation-filters="sRGB"><feFlood flood-color="${col(it.tint, sp)}"/><feComposite in2="SourceGraphic" operator="in"/></filter>`;
        s += `<image href="${a.tu || a.url}" width="${w}" height="${h}" preserveAspectRatio="${it.cover ? 'xMidYMid slice' : 'none'}"${it.flip ? ` transform="translate(${w} 0) scale(-1 1)"` : ''}${it.tint ? ` filter="url(#${id}a)"` : ''}/>`;
      }
    }
    return s + '</g>';
  }
  const baseline = (it, i) => it.size * (.5 * (it.lh - 1) + .82) + i * it.size * it.lh;

  function svgSpread(sp, W, H) {
    const pre = sp.sid + '_';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" data-sid="${sp.sid}">
      ${typeof Grade !== 'undefined' ? Grade.svgDef(sp, pre + 'gr') : ''}<rect width="${W}" height="${H}" fill="${col(sp.bg, sp)}" data-bg="1"${typeof Grade !== 'undefined' && Grade.svgOn(sp) ? ` filter="url(#${pre}gr)"` : ''}/>
      ${sp.items.map(it => svgItem(sp, it, pre)).join('')}
      <line x1="${W / 2}" y1="0" x2="${W / 2}" y2="${H}" stroke="#000" stroke-opacity=".12" stroke-width="${W / 2000}" pointer-events="none"/>
      <g class="ovl"></g></svg>`;
  }

  function svgOverlay(it, W, crop, u = W / 900) {   // u = one screen pixel
    const hs = 6 * u, sw = u, w = it.w, h = it.h, CUR = { nw: 'nwse', se: 'nwse', ne: 'nesw', sw: 'nesw', n: 'ns', s: 'ns', e: 'ew', w: 'ew' };
    const hd = (x, y, k) => { const a = /^[ns]$/.test(k) ? 1.7 : 1, b = /^[ew]$/.test(k) ? 1.7 : 1; return `<rect data-h="${k}" x="${x - hs * a / 2 - 4 * u}" y="${y - hs * b / 2 - 4 * u}" width="${hs * a + 8 * u}" height="${hs * b + 8 * u}" fill="transparent" style="cursor:${CUR[k]}-resize"/><rect data-h="${k}" x="${x - hs * a / 2}" y="${y - hs * b / 2}" width="${hs * a}" height="${hs * b}" rx="${hs * .2}" fill="#fff" stroke="${crop ? '#22c55e' : '#e11d2e'}" stroke-width="${sw}" style="cursor:${CUR[k]}-resize"/>`; };
    const p = crop && it.kind === 'photo' && it.photo != null && S.photos[it.photo]; let ghost = '';
    if (p) {   // crop: the rest of the photo shows faintly around the frame
      const b = border(it), r = cover(p.ar, w - 2 * b, h - 2 * b, it.px, it.py, it.zoom), x = b + r.x, y = b + r.y;
      ghost = `<g pointer-events="none"><clipPath id="cropghost${it.id}"><path clip-rule="evenodd" d="M${x} ${y}h${r.w}v${r.h}h${-r.w}zM0 0h${w}v${h}h${-w}z"/></clipPath><image href="${p.thumb}" x="${x}" y="${y}" width="${r.w}" height="${r.h}" preserveAspectRatio="none" opacity=".45" clip-path="url(#cropghost${it.id})"/><rect x="${x}" y="${y}" width="${r.w}" height="${r.h}" fill="none" stroke="#22c55e" stroke-width="${sw}" opacity=".7"/>
        <path d="M${w / 3} 0V${h}M${w * 2 / 3} 0V${h}M0 ${h / 3}H${w}M0 ${h * 2 / 3}H${w}" stroke="#fff" stroke-opacity=".7" stroke-width="${sw}" fill="none"/></g>`;
    }
    return `<g transform="translate(${it.x} ${it.y})${it.rot ? ` rotate(${it.rot} ${w / 2} ${h / 2})` : ''}">${ghost}
      <rect width="${w}" height="${h}" fill="none" stroke="${crop ? '#22c55e' : '#e11d2e'}" stroke-width="${sw * 1.2}" pointer-events="none"/>
      ${it.kind === 'text' || Math.min(w, h) < 34 * u ? '' : hd(w / 2, 0, 'n') + hd(w, h / 2, 'e') + hd(w / 2, h, 's') + hd(0, h / 2, 'w')}${hd(0, 0, 'nw') + hd(w, 0, 'ne') + hd(w, h, 'se') + hd(0, h, 'sw')}
      ${crop ? '' : `<line x1="${w / 2}" y1="${-hs / 2}" x2="${w / 2}" y2="${-hs * 2.4}" stroke="#e11d2e" stroke-width="${sw}"/><circle data-h="rot" cx="${w / 2}" cy="${-hs * 3}" r="${hs * .7}" fill="#e11d2e" style="cursor:grab"/>`}
      ${crop === 'many' ? '</g>' : `<g data-h="close" style="cursor:pointer" transform="translate(${w + hs * 1.7} ${-hs * 1.7})"><title>Remove (close)</title>
        <circle r="${hs * 1.15}" fill="#111" stroke="#fff" stroke-width="${sw}"/>
        <path d="M${-hs * .45} ${-hs * .45}L${hs * .45} ${hs * .45}M${hs * .45} ${-hs * .45}L${-hs * .45} ${hs * .45}" stroke="#fff" stroke-width="${sw * 1.6}" stroke-linecap="round"/></g></g>`}`;
  }

  /* ---------- canvas (print) ---------- */
  const imgCache = new Map();
  function loadImage(url) {
    if (!imgCache.has(url)) imgCache.set(url, new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = url; }));
    return imgCache.get(url);
  }
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }

  /* res.photo(id) -> full resolution bitmap. k = pixels per inch. */
  async function drawItem(ctx, sp, it, k, res) {
    const w = it.w * k, h = it.h * k;
    ctx.save();
    ctx.translate(it.x * k, it.y * k);
    if (it.rot) { ctx.translate(w / 2, h / 2); ctx.rotate(it.rot * Math.PI / 180); ctx.translate(-w / 2, -h / 2); }
    ctx.globalAlpha = it.opacity ?? 1;
    if (it.kind === 'block') {
      const q = edge(it) * k, z = it.line ? it.line * k / 2 : 0;
      if (z) { ctx.strokeStyle = col(it.lineColor || it.color, sp); ctx.lineWidth = 2 * z; ctx.stroke(new Path2D(shapePath(it.shape || 'rect', w - 2 * z, h - 2 * z, z, z))); }
      ctx.fillStyle = col(it.color, sp); ctx.fill(new Path2D(shapePath(it.shape || 'rect', w - 2 * q, h - 2 * q, q, q)));
    } else if (it.kind === 'photo') {
      const b = border(it) * k, outer = new Path2D(shapePath(it.shape, w, h));
      const inner = b ? new Path2D(shapePath(it.shape, w - 2 * b, h - 2 * b, b, b)) : outer;
      if (it.shadow && !res.mask) {
        ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 2 * it.shadow * k;
        ctx.shadowOffsetX = it.shadow * .4 * k; ctx.shadowOffsetY = it.shadow * .6 * k;
        ctx.fillStyle = b ? col(it.borderColor, sp) : '#000'; ctx.fill(outer); ctx.restore();
      }
      if (b) { ctx.fillStyle = res.mask ? '#000' : col(it.borderColor, sp); ctx.fill(outer); }
      const iw = w - 2 * b, ih = h - 2 * b;
      const tmp = canvas(iw, ih), t = tmp.getContext('2d');
      const p = it.photo != null && S.photos[it.photo];
      if (res.mask) { t.fillStyle = '#fff'; t.fillRect(0, 0, iw, ih); }
      else if (p) {
        const bmp = await res.photo(it.photo), r = cover(p.ar, iw, ih, it.px, it.py, it.zoom), ex = it.blur ? it.blur * 3 * k : 0;
        t.imageSmoothingQuality = 'high';
        t.filter = [it.bw ? 'grayscale(1)' : '', it.blur ? `blur(${it.blur * k}px)` : ''].join(' ').trim() || 'none';
        t.drawImage(bmp, r.x - ex, r.y - ex, r.w + 2 * ex, r.h + 2 * ex);
        t.filter = 'none';
        if (typeof Grade !== 'undefined') { const fx = res.fix !== undefined ? res.fix : sp.grade; if (Grade.hasFix(fx)) Grade.retouch(tmp, fx, k); }   // skin soft, noise remove
        const gl = !res.raw && typeof Grade !== 'undefined' && Grade.lutFor(sp, 'photos'); if (gl) Grade.run(tmp, gl);   // colour grading of photos
      } else { t.fillStyle = res.slots ? '#d6d6d6' : '#ffffff'; t.fillRect(0, 0, iw, ih); }   // an empty place prints as plain white
      if (it.fade && !res.mask) { t.fillStyle = `rgba(255,255,255,${it.fade})`; t.fillRect(0, 0, iw, ih); }
      const mask = it.mask && S.assets.get(it.mask);
      if (mask) {
        t.globalCompositeOperation = 'destination-in';
        t.drawImage(await loadImage(mask.url), 0, 0, iw, ih);
        ctx.drawImage(tmp, b, b);
      } else { ctx.save(); ctx.clip(inner); ctx.drawImage(tmp, b, b); ctx.restore(); }
      if (pen(it)) { ctx.save(); ctx.clip(outer); ctx.lineWidth = 2 * pen(it) * k; ctx.strokeStyle = res.mask ? '#000' : col(it.borderColor, sp); ctx.stroke(outer); ctx.restore(); }
      tmp.width = tmp.height = 0;
    } else if (it.kind === 'text') {
      const lines = textLines(it), size = it.size * k;
      ctx.font = `${it.italic ? 'italic ' : ''}${it.weight} ${size}px "${it.font}"`;
      ctx.letterSpacing = (it.spacing * size) + 'px';
      ctx.textAlign = it.align; ctx.textBaseline = 'alphabetic';
      const ax = it.align === 'left' ? 0 : it.align === 'center' ? w / 2 : w;
      if (it.shadow) { ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 2 * it.size * .05 * k; ctx.shadowOffsetX = it.size * .03 * k; ctx.shadowOffsetY = it.size * .04 * k; }
      lines.forEach((l, i) => {
        const y = baseline(it, i) * k;
        if (it.stroke) { ctx.strokeStyle = col(it.strokeColor, sp); ctx.lineWidth = it.stroke * size; ctx.lineJoin = 'round'; ctx.strokeText(l, ax, y); }
        ctx.save(); ctx.globalAlpha *= it.fillOpacity ?? 1; ctx.fillStyle = col(it.color, sp); if (it.stroke) ctx.shadowColor = 'transparent'; ctx.fillText(l, ax, y); ctx.restore();
      });
    } else if (it.kind === 'art') {
      const a = artOf(it);
      if (a) {
        const im = await loadImage(a.url), tmp = canvas(w, h), t = tmp.getContext('2d');
        if (it.cover) { const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, k = Math.max(w / iw, h / ih), sw = w / k, sh = h / k; t.drawImage(im, (iw - sw) / 2, (ih - sh) / 2, sw, sh, 0, 0, w, h); }
        else t.drawImage(im, 0, 0, w, h);
        if (it.tint) { t.globalCompositeOperation = 'source-in'; t.fillStyle = col(it.tint, sp); t.fillRect(0, 0, w, h); }
        if (it.flip) { ctx.translate(w, 0); ctx.scale(-1, 1); }
        ctx.drawImage(tmp, 0, 0);
        tmp.width = tmp.height = 0;
      }
    }
    ctx.restore();
  }

  /* pixel box an item covers once rotated (plus room for its shadow) */
  function itemBounds(it, k, PW, PH) {
    const pad = ((it.shadow || 0) * 4 + (it.kind === 'text' ? it.size * .3 : 0)) * k;
    const cx = (it.x + it.w / 2) * k, cy = (it.y + it.h / 2) * k, a = (it.rot || 0) * Math.PI / 180;
    const hw = (Math.abs(Math.cos(a)) * it.w + Math.abs(Math.sin(a)) * it.h) / 2 * k + pad;
    const hh = (Math.abs(Math.sin(a)) * it.w + Math.abs(Math.cos(a)) * it.h) / 2 * k + pad;
    const x0 = Math.max(0, Math.floor(cx - hw)), y0 = Math.max(0, Math.floor(cy - hh));
    const x1 = Math.min(PW, Math.ceil(cx + hw)), y1 = Math.min(PH, Math.ceil(cy + hh));
    return x1 - x0 < 1 || y1 - y0 < 1 ? null : { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }

  return { cropTo, PATHS, inset: border, SHAPES, shapePath, cover, svgSpread, svgItem, svgOverlay, drawItem, itemBounds, canvas, col, loadImage };
})();

/* A background or element picture that can not be loaded (no connection): hide it instead of the browser's broken-picture
   sign, which would fill the whole sheet, and say so once. */
document.addEventListener('error', e => {
  const el = e.target, t = el && el.tagName ? el.tagName.toLowerCase() : ''; if (t !== 'image' && t !== 'img') return;
  const src = el.getAttribute('href') || el.getAttribute('src') || ''; if (!src.startsWith('assets/')) return;
  el.style.visibility = 'hidden'; if (window.__noPics) return; window.__noPics = true;
  if (typeof toast === 'function') toast(L('Background pictures load aagtilla. Internet nodi, page refresh maadi (album save aagiruttade)', 'Background pictures can not be loaded. Check the connection and refresh the page'), 9000);
}, true);
