/* The 3D album on the login page. Pages are cut in strips, so that a turning page bends like paper. */
window.LoginBook = function (stage) {
  const N = 12, SHEETS = 6, still = matchMedia('(prefers-reduced-motion: reduce)').matches, img = (n, s) => `url(login/p${n + 1}${s}.jpg?2)`;
  const div = (c, p, css) => { const d = document.createElement('div'); if (c) d.className = c; if (css) d.style.cssText = css; p.append(d); return d; };
  const world = div('g-world', stage), book = div('g-book', world); div('g-floor', book);
  for (let i = 0; i < 5; i++) div('g-board', book, `transform:translateZ(${i * 2 - 26}px)${i < 4 ? ';filter:brightness(.6)' : ''}`);
  for (const s of 'lr') for (let i = 0; i < 9; i++) div('g-pile ' + s, book, `transform:translateZ(${i * 1.9 - 16}px);filter:brightness(${i % 2 ? .8 : 1});margin-left:${(s === 'l' ? -1 : 1) * (8 - i) * .5}px`);
  const left = div('g-page l', book, 'transform:translateZ(.4px)'), right = div('g-page r', book, 'transform:translateZ(.4px)'), leaf = div('g-leaf', book, 'transform:translateZ(1px)'), strips = [];
  let at = leaf; for (let i = 0; i < N; i++) { at = div('g-strip', at); const f = div('g-face', at), b = div('g-face b', at); f.append(document.createElement('i')); b.append(document.createElement('i')); strips.push({ el: at, f, b }); }
  /* loose photos in the air: x, y, z, width, height (parts of a page), turn */
  [[0, -1.1, -.74, 40, .34, .25, -12], [8, .92, -.76, 20, .24, .34, 9], [11, -.62, -.92, -140, .36, .25, 6], [3, -1.0, .52, 120, .23, .33, 10], [13, .82, .56, 110, .22, .32, -9], [16, .34, -.96, -200, .34, .25, -5]].forEach(([n, x, y, z, w, h, r], i) =>
    div('g-print', world, `left:calc(var(--p)*${x});top:calc(var(--p)*${y});width:calc(var(--p)*${w});height:calc(var(--p)*${h});transform:translateZ(${z}px) rotate(${r}deg);background-image:url(login/f${n}.jpg?2);animation-delay:${-i * 2.3}s;animation-duration:${6 + i}s`));
  let cur = 0, busy = false, stop = false, timer = 0;
  const slice = (e, url, i) => { e.style.backgroundImage = url; e.style.backgroundPositionX = `calc(var(--p) * ${-i / N})`; };
  function show() { left.style.backgroundImage = img(cur, 'l'); right.style.backgroundImage = img(cur, 'r'); leaf.style.visibility = 'hidden'; }
  function turn() {
    if (busy || stop) return; const nx = (cur + 1) % SHEETS; if (still) { cur = nx; return show(); } busy = true;
    strips.forEach((s, i) => { slice(s.f, img(cur, 'r'), i); slice(s.b, img(nx, 'l'), N - 1 - i); });
    const pose = t => { const a = -180 * t, bend = 46 * Math.sin(Math.PI * t) / N; strips.forEach((s, i) => { s.el.style.transform = `rotateY(${i ? bend : a}deg)`; const k = Math.abs(Math.sin((a + bend * i) * Math.PI / 180)); s.f.firstChild.style.opacity = k * .42; s.b.firstChild.style.opacity = k * .3; }); };
    pose(0); leaf.style.visibility = ''; right.style.backgroundImage = img(nx, 'r'); const t0 = performance.now(), D = 1700;
    requestAnimationFrame(function step(now) { const u = Math.min(1, Math.max(0, (now - t0) / D)), t = u < .5 ? 2 * u * u : 1 - (2 - 2 * u) ** 2 / 2; pose(t); if (u < 1 && !stop) return requestAnimationFrame(step); cur = nx; show(); busy = false; });
  }
  const look = (x, y) => { world.style.transform = `translateY(4%) rotateX(${44 - y * 9}deg) rotateY(${x * 9}deg) rotateZ(${-9 + x * 3}deg)`; };
  const move = e => { const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5; look(x, y); const c = document.querySelector('.g-card'); if (c && innerWidth > 900) c.style.transform = `perspective(1200px) rotateY(${x * 7 - 3}deg) rotateX(${-y * 5}deg)`; };
  look(0, 0); show(); if (!still) addEventListener('pointermove', move); stage.addEventListener('click', turn);
  if (!still) timer = setInterval(() => { if (!document.hidden) turn(); }, 4200);
  setTimeout(() => { for (let i = 1; i < SHEETS; i++) for (const s of 'lr') new Image().src = `login/p${i + 1}${s}.jpg?2`; }, 300);
  return { end() { stop = true; clearInterval(timer); removeEventListener('pointermove', move); } };
};
