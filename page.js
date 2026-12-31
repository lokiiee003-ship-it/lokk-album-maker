/* The tool itself is a Windows program now. This page only finishes the links that come by e-mail: a confirmed address and a new password. */
(() => {
  const URL_ = 'https://ixoglgtvchxjgjtdjxol.supabase.co', KEY = 'sb_publishable_YOw8DPuIhPn8DcrCVhYHmw_9-oZVb4O';   // the public key, made to be seen
  const h = new URLSearchParams(location.hash.slice(1)), card = document.getElementById('card'); let token = h.get('access_token');
  if (location.hash) history.replaceState(null, '', location.pathname);
  const show = (title, kn, en) => { card.innerHTML = '<h1></h1><p></p><p class="en"></p>'; const [a, b, c] = card.children; a.textContent = title; b.textContent = kn; c.textContent = en; };
  const call = async (path, method, body) => { let r; try { r = await fetch(URL_ + path, { method, headers: { apikey: KEY, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) }); } catch { throw { code: 'offline' }; }
    const j = await r.json().catch(() => ({})); if (!r.ok) throw { code: j.error_code || String(r.status) }; return j; };
  const words = { offline: 'Internet illa. Matte try maadi. / No internet, try again.', same_password: 'Hale password-e haakidira. Bere password haaki. / That is the old password.', weak_password: 'Innu strong password haaki. / Use a stronger password.', bad_jwt: 'Link hale-daagide. Software-alli matte "Password maretira?" otti. / This link is too old.', '401': 'Link hale-daagide. Software-alli matte "Password maretira?" otti. / This link is too old.', '403': 'Link hale-daagide. Software-alli matte "Password maretira?" otti. / This link is too old.' };
  if (h.has('error_code')) return show('Link hale-daagide', 'Ee link innu work aagalla. Software-alli matte try maadi.', 'This link no longer works. Try again in the program.');
  if (!token) return;
  if (h.get('type') !== 'recovery') { call('/auth/v1/logout?scope=local', 'POST', {}).catch(() => {}); return show('Gmail confirm aaythu ✓', 'Eega LOKK Album Maker software open maadi, log in aagi.', 'Your Gmail is confirmed. Open the LOKK Album Maker program and log in.'); }
  card.innerHTML = '<h1>Hosa password haaki</h1><p class="en">Set a new password</p><p class="msg" role="alert"></p><form novalidate><label>Hosa password (8+ letters mattu numbers)<input name="pass" type="password" autocomplete="new-password" maxlength="72"></label><button>Save maadi</button></form>';
  const f = card.querySelector('form'), m = card.querySelector('.msg'), b = card.querySelector('button');
  call('/auth/v1/user', 'GET').catch(x => { m.textContent = words[x.code] || 'Error ' + x.code; });
  f.onsubmit = async e => {
    e.preventDefault(); const p = f.pass.value; m.textContent = '';
    if (p.length < 8 || !/[a-z]/i.test(p) || !/\d/.test(p)) { m.textContent = '8 aksharakkinta jaasti, letters + numbers irali. / 8 or more characters, letters and numbers.'; return f.pass.focus(); }
    b.disabled = true;
    try {
      await call('/functions/v1/album-newpass', 'POST', { pass: p });   // the link is enough; the phone code is asked at the login
      show('Password badalaayithu ✓', 'Eega LOKK Album Maker software open maadi, hosa password-inda log in aagi.', 'Password changed. Open the LOKK Album Maker program and log in with it.');
    } catch (x) { m.textContent = words[x.code] || 'Error ' + x.code; b.disabled = false; }
  };
})();
