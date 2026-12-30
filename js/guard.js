/* Site safety, loaded first.
   1. Strict content rules on the website: only this site's own scripts run; the only outside
      addresses the page may talk to are the account server (login), Google's Gemini API and Ollama on this computer.
   2. Other sites may not show this tool inside a frame of theirs.
   3. On this computer (file://) the private packs are loaded. */
(function () {
  var web = /^https?:$/.test(location.protocol);
  if (web) {
    var m = document.createElement('meta');
    m.httpEquiv = 'Content-Security-Policy';
    m.content = "default-src 'self'; frame-src https://challenges.cloudflare.com; script-src 'self' https://challenges.cloudflare.com 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; media-src 'self' blob: data:; " +
      "connect-src 'self' blob: data: https://ixoglgtvchxjgjtdjxol.supabase.co https://generativelanguage.googleapis.com http://127.0.0.1:11434 http://localhost:11434; worker-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'none'";
    document.head.appendChild(m);
    var r = document.createElement('meta'); r.name = 'referrer'; r.content = 'no-referrer'; document.head.appendChild(r);
  }
  if (window.top !== window.self) {
    try { window.top.location = window.self.location.href; } catch (e) { document.documentElement.style.display = 'none'; }
  }
  if (location.protocol === 'file:' || (window.LokkApp && window.LokkApp.own)) document.write('<script src="private/sheets-ready.js"><\/script><script src="private/elements-ready.js"><\/script>');
})();
console.log('%cLOKK Album Maker © 2026 LOKK DIGITAL. All rights reserved. Copying this code or its designs is not allowed.', 'color:#e31b23;font-weight:bold');
