/* Accounts. Nobody gets into the album maker on the website without logging in.
   Accounts live on the account server (Supabase); albums and photos stay in this browser, apart for every account. */
const Gate = (() => {
  const C = window.LOGIN, KEY = 'lokk-login', FIRST = 'lokk-first', DAY = 864e5, L0 = () => localStorage.getItem('lokk-lang') === 'en', T = (k, e) => L0() ? e : k;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const free = location.protocol === 'file:' || (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && /[?&]nologin/.test(location.search));   // the copy on your own computer
  let me = null; try { me = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* none */ } if (!me || !me.id || !me.refresh) me = null;
  const keep = () => me ? localStorage.setItem(KEY, JSON.stringify(me)) : localStorage.removeItem(KEY);
  /* the first account of this browser keeps the albums that were made here before there were accounts */
  const uid = !free && me ? me.id : '', suffix = !uid || (window.LokkApp && window.LokkApp.own ? me.role === 'owner' : localStorage.getItem(FIRST) === uid) ? '' : '-' + uid;   // in LOKK DIGITAL's own program they belong to the owner

  /* ---------- account server ---------- */
  class Err extends Error { constructor(code, status) { super(code); this.code = code; this.status = status; } }
  async function call(path, { body, token, method } = {}) {
    let r; try { r = await fetch(C.url + path, { method: method || (body ? 'POST' : 'GET'), headers: { apikey: C.key, ...(token ? { Authorization: 'Bearer ' + token } : {}), 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }); } catch (e) { throw new Err('offline', 0); }
    const j = await r.json().catch(() => null); if (!r.ok) throw new Err((j && (j.error_code || j.code || j.msg || j.message)) || 'error', r.status); return j;
  }
  const take = j => { me = { ...(me && me.id === j.user.id ? me : {}), id: j.user.id, email: j.user.email, access: j.access_token, refresh: j.refresh_token, till: Date.now() + (j.expires_in - 60) * 1000 }; };
  let renewing = null;
  const token = async () => {
    if (Date.now() < me.till) return me.access;
    return renewing || (renewing = (async () => {
      try { const now = JSON.parse(localStorage.getItem(KEY) || 'null'); if (now && now.id === me.id && now.refresh !== me.refresh) Object.assign(me, now);   // another tab has done it
        if (Date.now() >= me.till) { take(await call('/auth/v1/token?grant_type=refresh_token', { body: { refresh_token: me.refresh } })); keep(); } return me.access;
      } finally { renewing = null; }
    })());
  };
  const rpc = async (fn, args = {}) => call('/rest/v1/rpc/' + fn, { body: args, token: await token() });
  /* is the account still good? */
  async function check() { const p = await rpc('album_hello'); if (!p || p.blocked) throw new Err('blocked', 403); Object.assign(me, { name: p.name, role: p.role, ok: Date.now(), charging: p.charging, till2: p.till, plans: p.plans || [], key: p.key !== false, contact: p.contact || '', step: p.step || '' }); keep(); if (me.step === 'code') throw new Err('code', 402); if (!me.key) throw new Err('nokey', 402); if (!p.open) throw new Err('unpaid', 402); }
  const lapsed = () => me.charging && me.role !== 'owner' && Date.now() > Date.parse(me.till2);
  const shut = () => me.key === false || me.step === 'code' || lapsed(), closed = x => ['unpaid', 'nokey', 'code'].includes(x.code), wall = () => me.step === 'code' ? codePage() : me.key === false ? keyPage() : shop();
  /* a mobile number is an account too: it is kept as m<number>@mobile.invalid, which can never receive a mail */
  const mobile = v => { let d = v.replace(/[\s\-().]/g, ''); if (!/^\+?\d+$/.test(d)) return null; d = d.replace(/^\+/, ''); if (/^0\d{10}$/.test(d)) d = d.slice(1); if (d.length === 10) d = '91' + d; return /^91[6-9]\d{9}$/.test(d) ? d : ''; };   // null: not a number, '': a wrong one
  const phoneOf = e => (/^m(\d+)@mobile\.invalid$/.exec(e || '') || [])[1] || '', shown = e => phoneOf(e) ? '+' + phoneOf(e).replace(/^91(\d{5})/, '91 $1 ') : e;
  const account = async (b, t) => call('/functions/v1/album-account', { body: b, token: t });
  const pay = async b => call('/functions/v1/album-pay', { body: b, token: await token() });
  function out(msg) { if (msg) sessionStorage.setItem('lokk-msg', msg); me = null; keep(); location.reload(); }
  async function logout() { try { await Project.save(); } catch (e) { /* nothing open */ } try { await call('/auth/v1/logout?scope=local', { body: {}, token: await token() }); } catch (e) { /* offline */ } out(); }

  /* ---------- words ---------- */
  const say = e => ({
    offline: T('Internet illa athava server sigta illa. Swalpa hottu bittu matte try maadi.', 'No internet, or the server does not answer. Try again in a moment.'),
    invalid_credentials: T('Mobile number / Gmail athava password tappagide. Account innu illa andre modalu "Hosa account maadi" otti.', 'The mobile number, Gmail or password is not right. If you have no account yet, create one first.'),
    phone_exists: T('Ee number-ge account aagle ide. Log in maadi.', 'This number already has an account. Log in.'),
    wrong_pass: T('Password tappagide.', 'The password is not right.'),
    bad_phone: T('Mobile number 10 digits sariyaagi haaki.', 'Check the 10-digit mobile number.'),
    user_already_exists: T('Ee Gmail-ge account aagle ide. Log in maadi.', 'This Gmail already has an account. Log in.'),
    email_exists: T('Ee Gmail-ge account aagle ide. Log in maadi.', 'This Gmail already has an account. Log in.'),
    email_not_confirmed: T('Nimma Gmail-ge bandiro link click maadi, aamele log in maadi.', 'Open the link sent to your Gmail, then log in.'),
    weak_password: T('Password innu strong irali: 8 aksharakkinta jaasti, letters + numbers.', 'Use a stronger password: 8 or more characters, letters and numbers.'),
    mfa_verification_failed: T('Code tappagide. App-alli eega kaaNo hosa code haaki.', 'The code is not right. Enter the one the app shows now.'),
    mfa_challenge_expired: T('Code hale-daagide. Hosa code haaki.', 'That code is too old. Enter the new one.'),
    insufficient_aal: T('Modalu phone code haaki log in maadi.', 'Log in with the phone code first.'),
    same_password: T('Hale password-e haakidira. Bere password haaki.', 'That is the old password. Choose another one.'),
    email_address_invalid: T('Gmail sariyaagi haaki.', 'Check the Gmail address.'),
    pay_off: T('Payment innu shuru aagilla. LOKK DIGITAL-ge contact maadi.', 'Payment is not open yet. Contact LOKK DIGITAL.'),
    pay_down: T('Payment server eega sigta illa. Swalpa hottu bittu try maadi.', 'The payment service does not answer. Try again in a moment.'),
    captcha_failed: T('"Naanu manushya" check matte maadi.', 'Please do the human check again.'),
    blocked: T('Ee account nillisalaagide. LOKK DIGITAL-ge contact maadi.', 'This account has been stopped. Contact LOKK DIGITAL.'),
  }[e.code] || (e.status === 429 ? T('Tumba sari try maadidira. Swalpa hottu bittu try maadi.', 'Too many tries. Wait a little and try again.') : T('Yeno tondare aaythu. Matte try maadi.', 'Something went wrong. Try again.')) + (e.status && e.status !== 429 ? ` (${e.status})` : ''));

  /* ---------- the page ---------- */
  let el = null, book = null, mode = localStorage.getItem('lokk-known') ? 'in' : 'up', note = ['', ''];
  function page() {
    if (!el) { el = document.createElement('div'); el.id = 'gate'; document.body.append(el); document.title = 'LOKK Album Maker · Login'; document.body.classList.add('g-locked');
      el.innerHTML = '<div class="g-brand"><b>LOKK</b>Album Maker</div><div class="g-lang" role="group" aria-label="Language"></div><div class="g-wrap"><div class="g-stage" aria-hidden="true"></div><form class="g-card" novalidate></form></div>';
      book = LoginBook(el.querySelector('.g-stage')); el.querySelector('form').addEventListener('submit', send); el.addEventListener('click', tap); el.addEventListener('input', goText); for (const k of ['keydown', 'keyup', 'paste', 'drop']) el.addEventListener(k, e => e.stopPropagation()); }
    el.querySelector('.g-lang').innerHTML = [['en', 'English'], ['kn', 'Kanglish']].map(([k, n]) => `<button type="button" data-gl="${k}" class="${(k === 'en') === L0() ? 'on' : ''}">${n}</button>`).join('');
    const f = el.querySelector('form'), old = Object.fromEntries(new FormData(f)), up = mode === 'up', set = mode === 'new', ask = mode === 'forgot';
    const pw = (n, l, ac) => `<label>${l}<span class="g-pw"><input name="${n}" type="password" autocomplete="${ac}" maxlength="72"><button type="button" data-g="eye">${T('Torsu', 'Show')}</button></span></label>`;
    f.innerHTML = `<h2>${up ? T('Hosa account maadi', 'Create your account') : set ? T('Hosa password haaki', 'Set a new password') : ask ? T('Password maretira?', 'Forgot your password?') : T('Log in maadi', 'Log in')}</h2>
      <p>${up ? T('Nimma photos-inda album design maadoke shuru maadi.', 'Start designing albums with your photos.') : set ? T('Mundina sari ee password use maadi.', 'You will use this password from now on.') : ask ? C.mail ? T('Gmail account aadre Gmail haaki, link kaListivi. Mobile number account aadre number haaki, WhatsApp open aagutte: alli Send ottidre LOKK DIGITAL nimma WhatsApp-ge hosa password kaListaare.', 'With a Gmail account, enter your Gmail and we will send a link. With a mobile number, enter it and WhatsApp opens: press Send there, and LOKK DIGITAL sends a new password to your WhatsApp.') : T('LOKK DIGITAL-ge contact maadi, avaru nimma account sari maadi kodtaare.', 'Contact LOKK DIGITAL and they will help with your account.') : T('Nimma albums nimage kaaytive.', 'Your albums are waiting for you.')}</p>
      <div class="g-msg${note[1]}" role="alert">${esc(note[0])}</div>
      ${up ? `<label>${T('Hesaru', 'Name')}<input name="name" autocomplete="name" maxlength="60"></label>` : ''}
      ${set || (ask && !C.mail) ? '' : `<label>${T('Mobile number athava Gmail', 'Mobile number or Gmail')}<input name="email" type="text" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="120" placeholder="98765 43210"></label>`}
      ${ask ? '' : pw('pass', up || set ? T('Password (8+ letters mattu numbers)', 'Password (8+ letters and numbers)') : 'Password', up || set ? 'new-password' : 'current-password')}
      <input class="g-hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">${ask && !C.mail || set || !C.human ? '' : '<div class="g-human"></div>'}
      ${ask && !C.mail ? '' : `<button class="g-go">${up ? T('Account maadi', 'Create account') : set ? T('Password save maadi', 'Save password') : ask ? T('Link kaLsi', 'Send link') : 'Log in'}</button>`}
      ${set ? `<div class="g-foot"><button type="button" class="g-link" data-g="back">${T('Beda, vaapas', 'Cancel')}</button></div>` : `<div class="g-foot"><button type="button" class="g-link" data-g="${up || ask ? 'in' : 'up'}">${up ? T('Account ide? Log in maadi', 'Have an account? Log in') : ask ? T('Log in-ge vaapas', 'Back to log in') : T('Hosa account maadi', 'Create an account')}</button>${up || ask ? '' : `<button type="button" class="g-link" data-g="forgot">${T('Password maretira?', 'Forgot password?')}</button>`}</div>`}
      <p class="g-safe">${T('Nimma photos nimma computer-alle irutte. Website-ge upload aagalla, bereyavarige kaaNalla.', 'Your photos stay on your computer. They are not uploaded, and nobody else can see them.')}</p>`;
    for (const k in old) if (f[k]) f[k].value = old[k];
    captcha(); if (ask) { goText(); askHelp(); }
  }
  const rs = p => '₹' + (p / 100).toLocaleString('en-IN');
  function shop() {   // logged in, but the time is over
    mode = 'pay'; page(); const f = el.querySelector('form'), plans = me.plans || [];
    f.innerHTML = `<h2>${T('Plan select maadi', 'Choose a plan')}</h2><p>${T('Nimma albums haage safe aagive. Pay maadidmele matte open aagutte.', 'Your albums are safe. They open again after payment.')}</p><div class="g-msg${note[1]}" role="alert">${esc(note[0])}</div>
      ${plans.map(p => `<button type="button" class="g-plan" data-g="buy" data-plan="${p.id}"><span>${p.id === 'year' ? T('1 varsha', '1 year') : T('30 dina', '30 days')}</span><b>${rs(p.paise)}</b></button>`).join('')}
      <p>${T('UPI, card, net banking. Pay maadodu Razorpay page-alli. Automatic aagi duddu cut aagalla.', 'UPI, card or net banking on the Razorpay page. Nothing is charged automatically later.')}</p>
      <div class="g-foot"><button type="button" class="g-link" data-g="paid">${lapsed() ? T('Pay maadidini, check maadi', 'I have paid, check now') : T('Album-ge vaapas', 'Back to the album')}</button><button type="button" class="g-link" data-g="out">Log out</button></div>`;
  }
  function numPage() {   // another mobile number for the same account; albums, key and password stay
    mode = 'num'; page(); const f = el.querySelector('form');
    f.innerHTML = `<h2>${T('Number badalaayisi', 'Change your number')}</h2><p>${T('Eegina number', 'Number now')}: ${esc(shown(me.email))}</p><div class="g-msg${note[1]}" role="alert">${esc(note[0])}</div>
      <label>${T('Hosa mobile number', 'New mobile number')}<input name="phone" type="text" inputmode="tel" autocomplete="off" maxlength="20" placeholder="98765 43210"></label>
      <label>Password<span class="g-pw"><input name="pass" type="password" autocomplete="current-password" maxlength="72"><button type="button" data-g="eye">${T('Torsu', 'Show')}</button></span></label>
      <button class="g-go">${T('Badalaayisi', 'Change')}</button><p>${T('Mundina sari hosa number-inda login aagi. Password, key, albums haage irutte.', 'Log in with the new number from now on. Password, key and albums stay the same.')}</p>
      <div class="g-foot"><button type="button" class="g-link" data-g="back">${T('Beda, vaapas', 'Cancel')}</button></div>`;
  }
  async function sendNum(f) {
    const go = f.querySelector('.g-go'), num = mobile(f.phone.value.trim()); if (go.disabled) return;
    if (!num) { tell(T('Mobile number 10 digits sariyaagi haaki.', 'Check the 10-digit mobile number.')); return f.phone.focus(); }
    if (num === phoneOf(me.email)) { tell(T('Idu eegina number-e. Hosa number haaki.', 'That is the number you have now. Enter the new one.')); return f.phone.focus(); }
    if (!f.pass.value) { tell(T('Password haaki.', 'Enter your password.')); return f.pass.focus(); }
    go.disabled = true; tell('');
    try { await account({ do: 'phone', phone: num, pass: f.pass.value }, await token()); me.email = `m${num}@mobile.invalid`; keep(); tell(T(`Number badalaayithu: ${shown(me.email)}`, `Number changed: ${shown(me.email)}`), 1); setTimeout(() => location.reload(), 1800); }
    catch (x) { tell(x.code === 'phone_exists' ? T('Ee number bere account-alli ide.', 'Another account has this number.') : say(x)); go.disabled = false; }
  }
  let told = false;
  function keyPage() {   // logged in, but the key from LOKK DIGITAL is not entered yet
    if (!told) { told = true; token().then(t => account({ do: 'waiting' }, t)).catch(() => { told = false; }); }   // the owner gets a mail with this person's key
    mode = 'key'; page(); const f = el.querySelector('form');
    f.innerHTML = `<h2>${T('Key haaki', 'Enter your key')}</h2><p>${T('Nimma account ready. SMS athava link baralla: LOKK DIGITAL nimma WhatsApp-ge key kaListaare, adanna illi haaki. Ondu sari haakidre saaku.', 'Your account is ready. No SMS or link comes: LOKK DIGITAL sends you a key on WhatsApp. Enter it here, only once.')}</p><div class="g-msg${note[1]}" role="alert">${esc(note[0])}</div>
      <label>Key<input name="key" class="g-key" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="40" placeholder="LOKK-XXXX-XXXX-XXXX"></label><button class="g-go">${T('Open maadi', 'Open')}</button>${me.contact ? `<p><a class="g-link" target="_blank" rel="noopener" href="https://wa.me/${me.contact}?text=${encodeURIComponent(T(`Namaste, nanage LOKK Album Maker key beku. Hesaru: ${me.name}, account: ${shown(me.email)}`, `Hello, please send my LOKK Album Maker key. Name: ${me.name}, account: ${shown(me.email)}`))}">${T('Key bandilva? WhatsApp-alli keLi', 'No key yet? Ask on WhatsApp')}</a></p>` : ''}
      <p>${esc(shown(me.email))}</p><div class="g-foot">${phoneOf(me.email) ? `<button type="button" class="g-link" data-g="num">${T('Number badalaayisi', 'Change number')}</button>` : ''}<button type="button" class="g-link" data-g="out">Log out</button></div>`;
  }
  async function sendKey(f) {
    const go = f.querySelector('.g-go'), k = f.key.value.trim(); if (go.disabled) return; if (k.replace(/[^a-z0-9]/gi, '').length < 16) { tell(T('Key poorti haaki: LOKK-XXXX-XXXX-XXXX', 'Enter the whole key: LOKK-XXXX-XXXX-XXXX')); return f.key.focus(); }
    go.disabled = true; tell('');
    try { const { state } = await rpc('album_key', { p_key: k }); if (state === 'ok') { await check(); return enter(); } tell(state === 'wait' ? T('Tumba sari tappaagide. 1 gante bittu try maadi.', 'Too many wrong keys. Try again in an hour.') : T('Ee key nimma account-ge sariyilla. Nodi matte haaki.', 'This key is not right for your account. Check it and try again.')); }
    catch (x) { if (x.code === 'unpaid') return shop(); tell(say(x)); }
    go.disabled = false;
  }
  /* ---------- two steps for the owner: the password and a code from an app on the phone ---------- */
  let fac = null, after = '', back = '';
  const codeField = () => `<label>${T('App-alli kaaNo 6 number code', 'The 6-digit code in the app')}<input name="code" class="g-key" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="7" placeholder="123456"></label>`;
  const card = (m, h) => { mode = m; page(); const f = el.querySelector('form'); f.innerHTML = h; const i = f.querySelector('input'); if (i) i.focus(); }, msg = () => `<div class="g-msg${note[1]}" role="alert">${esc(note[0])}</div>`;
  const codePage = () => card('code', `<h2>${T('Phone code haaki', 'Enter the phone code')}</h2><p>${T('Phone-alli Google Authenticator app open maadi, code alle kaaNutte. SMS baralla.', 'Open Google Authenticator on your phone, the code is there. No SMS comes.')}</p>${msg()}${codeField()}<button class="g-go">${T('Open maadi', 'Open')}</button>
      <div class="g-foot"><button type="button" class="g-link" data-g="lost">${T('Phone illa? Backup code haaki', 'No phone? Use the backup code')}</button><button type="button" class="g-link" data-g="out">Log out</button></div>`);
  const lostPage = () => card('lost', `<h2>${T('Backup code haaki', 'Enter the backup code')}</h2><p>${T('2-step ON maadidaaga bareditta code. Ondu sari matra work aagutte, aamele hosa phone serisi.', 'The code you wrote down when you set up the two steps. It works once, then you add your new phone.')}</p>${msg()}
      <label>Backup code<input name="code" class="g-key" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="40" placeholder="BACK-XXXX-XXXX-XXXX"></label><button class="g-go">${T('Open maadi', 'Open')}</button><div class="g-foot"><button type="button" class="g-link" data-g="back">${T('Vaapas', 'Back')}</button></div>`);
  async function setupPage() {
    try {
      if (!fac) { const t = await token(), u = await call('/auth/v1/user', { token: t }); for (const x of u.factors || []) if (x.status !== 'verified') await call('/auth/v1/factors/' + x.id, { method: 'DELETE', token: t });
        fac = await call('/auth/v1/factors', { token: t, body: { factor_type: 'totp', friendly_name: 'phone ' + Date.now(), issuer: 'LOKK Album Maker' } }); }
    } catch (x) { if (typeof toast === 'function') toast(say(x)); return; }
    card('setup', `<h2>${T('2-step login ON maadi', 'Turn on two-step login')}</h2><p>${T('1. Phone-alli <b>Google Authenticator</b> app install maadi.<br>2. App-alli <b>+</b> otti, ee QR code scan maadi.', '1. Install <b>Google Authenticator</b> on your phone.<br>2. In the app press <b>+</b> and scan this QR code.')}</p>
      <img class="g-qr" alt="QR code" src="data:image/svg+xml,${encodeURIComponent(fac.totp.qr_code.replace(/^data:image\/svg\+xml;utf-8,/, ''))}"><p class="g-safe">${T('Scan aagade idre ee key type maadi', 'If it does not scan, type this key')}: <b class="g-secret">${esc(fac.totp.secret.replace(/(.{4})/g, '$1 ').trim())}</b></p>${msg()}${codeField()}<button class="g-go">${T('ON maadi', 'Turn on')}</button>
      <div class="g-foot"><button type="button" class="g-link" data-g="back">${T('Aamele maadtini', 'Later')}</button></div>`);
  }
  const savePage = () => card('saved', `<h2>${T('Backup code bareditkoLLi', 'Write down the backup code')}</h2><p>${T('Phone kaLedre idondre daari. Ee code matte kaaNisalla. Paper-alli baredu safe aagi idi, yaarigu kodabedi.', 'If you lose the phone, this is the only way in. It is not shown again. Keep it on paper and give it to nobody.')}</p><div class="g-back">${esc(back)}</div>${msg()}<button class="g-go">${T('Bareditkonde, mugisi', 'I wrote it down')}</button>`);
  async function sendStep(f) {
    const go = f.querySelector('.g-go'); if (go.disabled) return; const t0 = f.code ? f.code.value.trim() : '', num = t0.replace(/\s/g, '');
    if (mode === 'saved') { back = ''; await check().catch(() => {}); return enter(); }
    if (mode !== 'lost' && !/^\d{6}$/.test(num)) { tell(T('6 number code haaki.', 'Enter the 6 digits.')); return f.code.focus(); }
    if (mode === 'lost' && t0.replace(/[^a-z0-9]/gi, '').length < 16) { tell(T('Code poorti haaki: BACK-XXXX-XXXX-XXXX', 'Enter the whole code: BACK-XXXX-XXXX-XXXX')); return f.code.focus(); }
    go.disabled = true; tell('');
    try {
      if (mode === 'lost') {
        const { state } = await rpc('album_backup', { p_code: t0 });
        if (state !== 'ok') { tell(state === 'wait' ? T('Tumba sari tappaagide. 1 gante bittu try maadi.', 'Too many wrong codes. Try again in an hour.') : T('Backup code tappagide.', 'The backup code is not right.')); go.disabled = false; return; }
        sessionStorage.removeItem('lokk-step');
      } else {
        const t = await token(), id = mode === 'setup' ? fac.id : ((await call('/auth/v1/user', { token: t })).factors || []).filter(x => x.status === 'verified').map(x => x.id)[0], c = await call(`/auth/v1/factors/${id}/challenge`, { token: t, body: {} });
        take(await call(`/auth/v1/factors/${id}/verify`, { token: t, body: { challenge_id: c.id, code: num } })); keep();
        if (mode === 'setup') { fac = null; note = ['', '']; back = await rpc('album_backup_new'); return savePage(); }
      }
      if (after === 'new') { after = ''; mode = 'new'; note = ['', '']; return page(); }
      await check(); return enter();
    } catch (x) { tell(say(x)); if (f.code) { f.code.value = ''; f.code.focus(); } }
    go.disabled = false;
  }
  async function newBack() { try { back = await rpc('album_backup_new'); note = ['', '']; savePage(); } catch (x) { toast(say(x)); } }
  const steps = { code: codePage, lost: lostPage, setup: setupPage, saved: savePage };
  async function shopTap(b) {
    if (b.dataset.g === 'out') return logout(); b.disabled = true; tell('');
    try {
      if (b.dataset.g === 'buy') { location.href = (await pay({ do: 'buy', plan: b.dataset.plan, back: web() })).url; return; }
      await pay({ do: 'check' }).catch(x => { if (x.code !== 'pay_off') throw x; }); await check(); return enter();
    } catch (x) { tell(x.code === 'unpaid' ? T('Payment innu bandilla. Duddu cut aagidre 1-2 nimisha bittu matte check maadi.', 'The payment has not arrived. If money was taken, check again in a minute or two.') : say(x)); }
    b.disabled = false;
  }
  function tell(m, ok) { note = [m, ok ? ' ok' : '']; const b = el.querySelector('.g-msg'); b.className = 'g-msg' + note[1]; b.textContent = m; }
  /* human check (Cloudflare Turnstile), used when C.human holds its public key; the account server refuses logins without it */
  /* the WhatsApp number of LOKK DIGITAL for a forgotten password; the owner changes it under "Owner number" */
  let help = '';
  const askHelp = () => call('/rest/v1/rpc/album_help', { body: {} }).then(n => { help = /^\d{10,15}$/.test(n) ? n : ''; goText(); }).catch(() => {});
  function goText() { const f = el && el.querySelector('form'), b = f && f.querySelector('.g-go'); if (mode !== 'forgot' || !b || !f.email) return; const wa = !!(help && mobile(f.email.value.trim())); b.classList.toggle('wa', wa); b.textContent = wa ? T('WhatsApp-alli hosa password keLi', 'Ask for a new password on WhatsApp') : T('Link kaLsi', 'Send link'); }
  let human = '';
  function captcha() {
    const d = el && el.querySelector('.g-human'); human = ''; if (!d) return;
    if (!window.turnstile) { if (!document.querySelector('#tsjs')) { const s = document.createElement('script'); s.id = 'tsjs'; s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; s.onload = captcha; document.head.append(s); } return; }
    d.innerHTML = ''; window.turnstile.render(d, { sitekey: C.human, theme: 'light', size: 'flexible', callback: t => { human = t; }, 'expired-callback': () => { human = ''; } });
  }
  function tap(e) {
    const b = e.target.closest('[data-g],[data-gl]'); if (!b) return;
    if (b.dataset.gl) { localStorage.setItem('lokk-lang', b.dataset.gl); note = ['', '']; return steps[mode] ? steps[mode]() : mode === 'pay' ? shop() : mode === 'key' ? keyPage() : mode === 'num' ? numPage() : page(); }
    if (['buy', 'paid', 'out'].includes(b.dataset.g)) return shopTap(b);
    if (b.dataset.g === 'num') { note = ['', '']; return numPage(); }
    if (b.dataset.g === 'lost') { note = ['', '']; return lostPage(); }
    if (b.dataset.g === 'back') return location.reload();
    if (b.dataset.g === 'eye') { const i = b.previousElementSibling, s = i.type === 'password'; i.type = s ? 'text' : 'password'; b.textContent = s ? T('Mucchu', 'Hide') : T('Torsu', 'Show'); return; }
    mode = b.dataset.g; note = ['', '']; page(); const i = el.querySelector('form input'); if (i) i.focus();
  }
  async function send(e) {
    e.preventDefault(); if (mode === 'pay') return; if (steps[mode]) return sendStep(e.target); if (mode === 'key') return sendKey(e.target); if (mode === 'num') return sendNum(e.target); const f = e.target, v = n => (f[n] ? f[n].value : ''), typed = v('email').trim().toLowerCase(), num = mobile(typed), email = num ? `m${num}@mobile.invalid` : typed, pass = v('pass'), name = v('name').trim(), go = f.querySelector('.g-go'); if (go.disabled) return;
    const bad = (n, m) => { tell(m); f[n].focus(); };
    if (mode === 'up' && name.length < 2) return bad('name', T('Nimma hesaru haaki.', 'Enter your name.'));
    if (f.email && num === '') return bad('email', T('Mobile number 10 digits sariyaagi haaki.', 'Check the 10-digit mobile number.'));
    if (mode === 'forgot' && num) {   // no SMS exists: the person asks from their own WhatsApp, the owner answers with "Hosa password"
      if (num === help) return bad('email', T('Idu LOKK DIGITAL number. Owner aadre nimma Gmail haaki.', 'This is the number of LOKK DIGITAL. If you are the owner, enter your Gmail.'));
      if (!help) { askHelp(); return tell(T('Mobile number account-ge LOKK DIGITAL hosa password kodtaare. Avarige WhatsApp maadi.', 'For a mobile number account LOKK DIGITAL gives a new password. Send them a message.')); }
      window.open(`https://wa.me/${help}?text=` + encodeURIComponent(T(`Namaste, nanna LOKK Album Maker password maretide. Account number: ${shown(email)}. Hosa password kaLisi.`, `Hello, I forgot my LOKK Album Maker password. Account number: ${shown(email)}. Please send me a new one.`)), '_blank', 'noopener');
      return tell(T('WhatsApp-alli message ready ide, Send otti. Hosa password nimma WhatsApp-ge barutte.', 'The message is ready in WhatsApp, press Send. The new password comes to your WhatsApp.'), 1);
    }
    if (f.email && !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(email)) return bad('email', T('Mobile number athava Gmail sariyaagi haaki.', 'Check the mobile number or Gmail.'));
    if (mode === 'up' && !num && !/@(gmail|googlemail)\.com$/.test(email)) return bad('email', T('Mobile number athava Gmail beku.', 'Use a mobile number or a Gmail address.'));
    if ((mode === 'up' || mode === 'new') && (pass.length < 8 || !/[a-z]/i.test(pass) || !/\d/.test(pass))) return bad('pass', T('Password 8 aksharakkinta jaasti, letters + numbers irali.', 'Use 8 or more characters, with letters and numbers.'));
    if (mode === 'in' && !pass) return bad('pass', T('Password haaki.', 'Enter your password.'));
    if (v('website')) return;   // only a bot fills this in
    if (C.human && mode !== 'new' && !human) return tell(T('"Naanu manushya" check mugiyali, aamele otti.', 'Wait for the human check to finish.'));
    const sec = human ? { gotrue_meta_security: { captcha_token: human } } : {};
    go.disabled = true; tell('');
    try {
      if (mode === 'forgot') { await call('/auth/v1/recover?redirect_to=' + encodeURIComponent(web()), { body: { email, ...sec } }); mode = 'in'; note = [T('Link kaLisidivi. Nimma Gmail nodi.', 'Link sent. Check your Gmail.'), ' ok']; return page(); }
      if (mode === 'new') { await call('/auth/v1/user', { method: 'PUT', body: { password: pass }, token: await token() }); await check(); return enter(); }
      if (mode === 'up' && num) await account({ do: 'join', name, phone: num, pass });   // then straight to the key page
      const j = mode === 'up' && !num ? await call('/auth/v1/signup?redirect_to=' + encodeURIComponent(web()), { body: { email, password: pass, data: { name }, ...sec } }) : await call('/auth/v1/token?grant_type=password', { body: { email, password: pass, ...sec } });
      if (!j.access_token) { if (j.identities && !j.identities.length) throw new Err('user_already_exists', 400); mode = 'in'; note = [T('Account ready. Nimma Gmail-ge bandiro link click maadi, aamele log in maadi.', 'Almost done. Open the link sent to your Gmail, then log in.'), ' ok']; return page(); }
      me = null; take(j); await check(); enter();
    } catch (x) { if (closed(x)) return note = ['', ''], known(), wall(); captcha(); if (mode !== 'new') me = null; tell(say(x)); if (x.code === 'phone_exists' || x.code === 'user_already_exists') { const t = note; mode = 'in'; page(); tell(t[0]); } } finally { go.disabled = false; }
  }
  const home = () => location.origin + location.pathname;
  const web = () => location.protocol === 'lokk:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'https://lokiiee003-ship-it.github.io/lokk-album-maker/' : home();   // links in e-mails open the website, also from the Windows program
  const known = () => { localStorage.setItem('lokk-known', '1'); keep(); };
  function enter() { known(); if (!localStorage.getItem(FIRST)) localStorage.setItem(FIRST, me.id); el.classList.add('open'); setTimeout(() => location.reload(), 950); }

  /* ---------- start ---------- */
  const when = f => document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', f) : f();
  const ready = new Promise(res => {
    if (free) return res();
    const start = async () => {
      const h = new URLSearchParams(location.hash.slice(1)); if (h.has('access_token') || h.has('error_code')) history.replaceState(null, '', home());
      if (h.has('access_token')) {   // came from a link in an e-mail
        try { const t = h.get('access_token'), user = await call('/auth/v1/user', { token: t }); me = null; take({ user, access_token: t, refresh_token: h.get('refresh_token'), expires_in: +h.get('expires_in') || 3600 }); page(); if (h.get('type') === 'recovery') { try { await check(); } catch (x) { if (x.code === 'code') { after = 'new'; return codePage(); } if (!closed(x)) throw x; } mode = 'new'; return page(); } await check(); return enter(); }
        catch (x) { if (closed(x)) return known(), wall(); me = null; mode = 'in'; note = [say(x), '']; return page(); }
      }
      if (h.has('error_code')) note = [T('Aa link hale-daagide. Matte try maadi.', 'That link is no longer valid. Try again.'), ''];
      const m = sessionStorage.getItem('lokk-msg'); if (m) { note = [m, '']; sessionStorage.removeItem('lokk-msg'); }
      if (!me) return page();
      if (/[?&]paid/.test(location.search)) { history.replaceState(null, '', home()); me.ok = 0; await pay({ do: 'check' }).catch(() => {}); }
      const bad = x => x.code === 'blocked' || (x.status >= 400 && x.status < 500 && x.status !== 429 && x.status !== 408);
      const test = async () => { try { await check(); if (inside && me.role === 'owner' && me.step === 'none' && !el && !sessionStorage.getItem('lokk-step')) { sessionStorage.setItem('lokk-step', '1'); setupPage(); } return true; } catch (x) { if (closed(x)) { if (el) { wall(); return false; } try { await Project.save(); } catch (e) { /* not open yet */ } if (inside) location.reload(); else wall(); return false; } if (bad(x)) { try { await Project.save(); } catch (e) { /* not open yet */ } out(x.code === 'blocked' ? say(x) : T('Matte log in maadi.', 'Please log in again.')); return false; } return null; } };
      let inside = false;
      if (Date.now() - (me.ok || 0) < DAY && !shut()) { inside = true; when(user); res(); test(); }   // checked within a day: open at once, look again behind it
      else { const r = await test(); if (r === false) return; if (r === null && Date.now() - (me.ok || 0) > 7 * DAY) { note = [say(new Err('offline')), '']; mode = 'in'; me = null; return page(); } if (shut()) return wall(); inside = true; when(user); res(); }
      setInterval(test, 15 * 60e3);
    };
    start();   // this file is the first thing in the page, so that nobody waits for the big files to see the login
  });
  /* another tab logged out or changed the account */
  if (!free) addEventListener('storage', e => { if (e.key === KEY) { const n = e.newValue && JSON.parse(e.newValue); if ((n && n.id) !== (me && me.id)) location.reload(); else if (n) Object.assign(me, n); } });

  /* ---------- account button in the tool ---------- */
  function user() {
    const b = document.createElement('button'); b.id = 'meBtn'; b.title = shown(me.email); b.setAttribute('aria-label', 'Account'); b.textContent = (me.name || me.email)[0].toUpperCase(); document.querySelector('.top').append(b);
    const m = document.createElement('div'); m.id = 'meMenu'; m.hidden = true; document.body.append(m);
    if (me.role === 'owner') { look(b); setInterval(look, 2 * 60e3, b); }
    b.onclick = () => { m.innerHTML = `<b>${esc(me.name)}</b><span>${esc(shown(me.email))}${me.role === 'owner' ? ' · Owner' : ''}</span>${me.charging && me.role !== 'owner' ? `<span>${T('Kone dina', 'Until')}: ${day(me.till2)}</span><button data-me="more">${T('Plan extend maadi', 'Extend plan')}</button>` : ''}${me.role === 'owner' ? `<button data-me="mine">${T('Owner number', 'Owner number')}${me.contact ? ': +' + esc(me.contact) : ''}</button><button data-me="users">Users, keys${waiting ? ` (${waiting})` : ''}</button><button data-me="money">Prices, payments</button>${me.step === 'ok' ? `<button data-me="newback">${T('2-step ON · hosa backup code', 'Two steps ON · new backup code')}</button>` : `<button data-me="step">${T('2-step login ON maadi', 'Turn on two-step login')}</button>`}` : ''}${phoneOf(me.email) ? `<button data-me="num">${T('Number badalaayisi', 'Change number')}</button>` : ''}<button data-me="pass">${T('Password badalaayisi', 'Change password')}</button><button data-me="out">Log out</button>`; m.hidden = !m.hidden; };
    document.addEventListener('click', e => { if (!m.contains(e.target) && e.target !== b) m.hidden = true; });
    m.onclick = e => { const k = e.target.dataset.me; if (!k) return; m.hidden = true; k === 'out' ? logout() : k === 'users' ? users() : k === 'money' ? money() : k === 'mine' ? mine() : k === 'step' ? (Project.save().catch(() => {}), note = ['', ''], setupPage()) : k === 'newback' ? (Project.save().catch(() => {}), newBack()) : k === 'num' ? (Project.save().catch(() => {}), note = ['', ''], numPage()) : k === 'pass' ? (Project.save().catch(() => {}), mode = 'new', note = ['', ''], page()) : (Project.save().catch(() => {}), shop()); };
  }
  const day = d => d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '–';
  /* the owner hears of everybody who logged in and waits for a key */
  let waiting = 0, seen = null; const waits = u => u.role !== 'owner' && !u.blocked && !u.used_at;
  async function look(b, list) {
    if (!list) { if (document.hidden && seen) return; try { list = await rpc('album_people'); } catch (x) { return; } }
    const w = list.filter(waits); waiting = w.length; b.dataset.n = waiting || ''; const fresh = w.filter(u => !(seen || new Set()).has(u.id)); seen = new Set([...(seen || []), ...w.map(u => u.id)]);
    if (fresh.length) toast(T(`${fresh.map(u => u.name || shown(u.email)).slice(0, 3).join(', ')} login aagidaare — avara key ready (Users, keys)`, `${fresh.map(u => u.name || shown(u.email)).slice(0, 3).join(', ')} logged in. Their key is ready (Users, keys)`), 7000);
  }
  async function users() {
    const m = document.querySelector('#modal'); let list; try { list = await rpc('album_people'); } catch (x) { return toast(say(x)); }
    look(document.querySelector('#meBtn'), list.map(u => (seen && seen.add(u.id), u)));
    const text = u => T(`Namaste ${u.name}, LOKK Album Maker key: ${u.key}\nAlbum Maker open maadi, log in aagi, ee key haaki.`, `Hello ${u.name}, your LOKK Album Maker key: ${u.key}\nOpen Album Maker, log in and enter this key.`);
    m.innerHTML = `<div class="box wide"><div class="head"><b>Users, keys (${list.length})</b><span class="sp"></span><button data-u="close">✕</button></div><p class="hint">${T('Obbobbarige bere bere key. Aa key avara account-alli matra work aagutte.', 'Everybody has a different key. It works only in their own account.')}</p><table class="utable"><tr><th>${T('Hesaru', 'Name')}</th><th>Mobile / Gmail</th><th>Key</th><th></th><th>${T('Kone sari', 'Last seen')}</th><th>${T('Pay varegu', 'Paid until')}</th><th></th></tr>
      ${list.map(u => `<tr><td>${esc(u.name)}</td><td>${esc(shown(u.email))}</td><td>${u.key ? `<code>${esc(u.key)}</code><br><small class="${waits(u) ? 'wait' : ''}">${u.used_at ? T('Use aagide', 'Used') + ' ' + day(u.used_at) : T('Innu haakilla', 'Not entered yet')}</small>` : ''}</td><td class="kb">${u.key ? `<button data-u="${u.id}" data-k="copy">Copy</button><button data-u="${u.id}" data-k="wa">WhatsApp</button><button data-u="${u.id}" data-k="new" title="${T('Hosa key — hale key nintu hogutte', 'A new key; the old one stops')}">${T('Hosa key', 'New key')}</button><button data-u="${u.id}" data-k="pass" title="${T('Password maretavarige', 'For somebody who forgot it')}">${T('Hosa password', 'New password')}</button>` : ''}</td><td>${day(u.last_seen)}</td><td>${day(u.paid_until)}</td><td>${u.role === 'owner' ? 'Owner' : `<button data-u="${u.id}" data-on="${u.blocked ? '' : 1}">${u.blocked ? T('Matte bidi', 'Unblock') : 'Block'}</button>`}</td></tr>`).join('')}</table></div>`;
    m.hidden = false; m.onclick = async e => {
      const b = e.target.closest('[data-u]'); if (e.target === m || (b && b.dataset.u === 'close')) { m.hidden = true; return; } if (!b) return; const u = list.find(x => x.id === b.dataset.u), k = b.dataset.k;
      if (k === 'copy') { try { await navigator.clipboard.writeText(text(u)); toast(T('Key copy aaythu', 'Key copied')); } catch (x) { toast(u.key, 9000); } return; }
      if (k === 'wa') { window.open(`https://wa.me/${phoneOf(u.email)}?text=` + encodeURIComponent(text(u)), '_blank', 'noopener'); return; }
      if (k === 'pass') {
        b.disabled = true; try { const { pass } = await account({ do: 'password', who: u.id }, await token()), t = T(`LOKK Album Maker hosa password: ${pass}\nLog in aada mele badalaayisi.`, `Your new LOKK Album Maker password: ${pass}\nChange it after you log in.`);
          const c = b.parentNode; c.innerHTML = `<code>${esc(pass)}</code><br><button data-p="copy">Copy</button><button data-p="wa">WhatsApp</button>`;
          c.onclick = async z => { const q = z.target.dataset.p; if (!q) return; z.stopPropagation(); if (q === 'copy') { try { await navigator.clipboard.writeText(t); toast(T('Password copy aaythu', 'Password copied')); } catch (x) { toast(pass, 9000); } } else window.open(`https://wa.me/${phoneOf(u.email)}?text=` + encodeURIComponent(t), '_blank', 'noopener'); };
        } catch (x) { b.disabled = false; toast(say(x)); } return;
      }
      b.disabled = true; try { await (k === 'new' ? rpc('album_key_new', { who: u.id }) : rpc('album_block', { who: u.id, stop: !!b.dataset.on })); users(); } catch (x) { b.disabled = false; toast(say(x)); }
    };
  }
  /* the owner's own number: users who wait for a key get a WhatsApp button to it */
  function mine() {
    const m = document.querySelector('#modal');
    m.innerHTML = `<div class="box"><div class="head"><b>${T('Owner number', 'Owner number')}</b><span class="sp"></span><button data-u="close">✕</button></div>
      <p class="hint">${T('Key beku antha users ee number-ge WhatsApp maadtaare. Neevu matra idanna badalaayisabahudu, yaavaga bekadru.', 'Users who need a key message this number on WhatsApp. Only you can change it, at any time.')}</p>
      <div class="uset"><label>${T('Mobile number', 'Mobile number')}<input id="pN" type="text" inputmode="tel" maxlength="20" placeholder="98765 43210" value="${esc((me.contact || '').slice(2))}"></label><button data-u="save" class="primary">Save</button></div></div>`;
    m.hidden = false; const i = m.querySelector('#pN'); i.focus();
    const save = async b => {
      const t = i.value.trim(), n = t ? mobile(t) : ''; if (t && !n) return toast(T('Mobile number 10 digits sariyaagi haaki.', 'Check the 10-digit mobile number.'));
      b.disabled = true; try { await rpc('album_contact', { p_number: n }); me.contact = n; keep(); m.hidden = true; toast(n ? T(`Owner number save aaythu: +${n}`, `Owner number saved: +${n}`) : T('Number tegedidivi', 'Number removed')); } catch (x) { b.disabled = false; toast(say(x)); }
    };
    i.onkeydown = e => { if (e.key === 'Enter') save(m.querySelector('[data-u=save]')); };
    m.onclick = e => { const b = e.target.closest('[data-u]'); if (e.target === m || (b && b.dataset.u === 'close')) { m.hidden = true; return; } if (b) save(b); };
  }
  async function money() {
    const m = document.querySelector('#modal'); let d; try { d = await rpc('album_owner'); } catch (x) { return toast(say(x)); }
    const P = Object.fromEntries(d.plans.map(p => [p.id, p.paise / 100])), sum = d.payments.filter(p => p.status === 'paid').reduce((a, p) => a + p.paise, 0);
    m.innerHTML = `<div class="box wide"><div class="head"><b>Prices, payments</b><span class="sp"></span><button data-u="close">✕</button></div>
      <div class="uset"><label>${T('30 dina ₹', '30 days ₹')}<input type="number" min="0" id="pM" value="${P.month}"></label><label>${T('1 varsha ₹', '1 year ₹')}<input type="number" min="0" id="pY" value="${P.year}"></label><label>${T('Free dina', 'Free days')}<input type="number" min="0" max="60" id="pT" value="${d.settings.trial_days}"></label>
      <label class="ck"><input type="checkbox" id="pC" ${d.settings.charging ? 'checked' : ''}> ${T('Subscription beku', 'Subscription needed')}</label><button data-u="save">Save</button></div>
      <h3>Payments · ${rs(sum)}</h3>${d.payments.length ? `<table class="utable">${d.payments.map(p => `<tr><td>${day(p.paid_at)}</td><td>${esc(p.email)}</td><td>${p.plan === 'year' ? '1 year' : '30 days'}</td><td>${rs(p.paise)}</td><td>${p.status}</td><td>${esc(p.payment_id)}</td></tr>`).join('')}</table>` : `<p class="hint">${T('Innu payment bandilla.', 'No payments yet.')}</p>`}
      <h3>${T('Users-ge banda errors (7 dina)', 'Errors users had (7 days)')}</h3>${d.errors.length ? `<table class="utable">${d.errors.map(x => `<tr><td>${esc(x.message)}</td><td>v${esc(x.version)}</td><td>${x.n}×</td><td>${day(x.at)}</td></tr>`).join('')}</table>` : `<p class="hint">${T('Yenu illa, ella sari ide.', 'None. All is well.')}</p>`}</div>`;
    m.hidden = false; m.onclick = async e => { const b = e.target.closest('[data-u]'); if (e.target === m || (b && b.dataset.u === 'close')) { m.hidden = true; return; } if (!b) return;
      const n = i => Math.round(+m.querySelector(i).value * 100) || 0; b.disabled = true;
      try { await rpc('album_prices', { p_charging: m.querySelector('#pC').checked, p_trial: +m.querySelector('#pT').value || 0, p_month: n('#pM'), p_year: n('#pY') }); toast(T('Save aaythu', 'Saved')); money(); }
      catch (x) { b.disabled = false; toast(x.code === '22023' ? T('Modalu bele haaki', 'Enter a price first') : say(x)); } };
  }
  /* errors go to the owner's page: the text of the error only, never album data */
  if (!free) { const sent = new Set(), V = (document.currentScript.src.match(/v=(\d+)/) || [])[1] || '?', bug = t => { t = String(t || '').replace(/(https?|blob):\S+\//g, '').slice(0, 300); if (!me || !t || sent.has(t) || sent.size > 9) return; sent.add(t); rpc('album_report', { p_message: t, p_version: V }).catch(() => {}); };
    addEventListener('error', e => { if (e.message) bug(`${e.message} @${(e.filename || '').split('/').pop().split('?')[0]}:${e.lineno}`); }); addEventListener('unhandledrejection', e => bug(e.reason && (e.reason.message || e.reason))); }
  return { ready, suffix };
})();
