// Checks before every website update. Run here with: node .github/checks/check.mjs
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const files = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\0').filter(Boolean), bad = [];
const html = readFileSync('index.html', 'utf8');
// 1. every script can be read by the browser
for (const f of files.filter(f => /\.m?js$/.test(f))) try { execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' }); } catch (e) { bad.push(`${f}: ${String(e.stderr).split('\n').slice(0, 5).join(' ')}`); }
// 2. every file named in the page is there, all with the same version number
const vs = new Set();
for (const [, u] of html.matchAll(/(?:src|href)="([^"#]+)"/g)) { if (/^(https?:|data:)/.test(u)) { bad.push('outside address in the page: ' + u); continue; } const [p, q] = u.split('?'); if (!existsSync(p)) bad.push('missing file: ' + p); if (q) vs.add(q); }
if (vs.size !== 1) bad.push('more than one version number: ' + [...vs]);
// 3. no secret keys and no private packs on the public site
const keys = [/sb_secret_[\w-]{10,}/, /service_role["'\s:=]+ey/, /rzp_(live|test)_\w{8,}/, /AIza[\w-]{35}/, /sk-[\w-]{20,}/, /gh[pousr]_\w{30,}/, /-----BEGIN [A-Z ]*PRIVATE KEY/];
for (const f of files) { if (/^(private|_test)\//.test(f) || /^_t\./.test(f)) bad.push('must not be public: ' + f); if (/\.(js|mjs|html|css|json|toml|yml|bat|txt)$/.test(f) || f === '_headers') { const t = readFileSync(f, 'utf8'); for (const k of keys) if (f !== '.github/checks/check.mjs' && k.test(t)) bad.push(`secret key in ${f} (${k.source.slice(0, 14)})`); } }
// 4. the login must stay the first thing in the page, and the tool must wait for it
if (!/<body[^>]*>\s*<script src="login\/config\.js/.test(html)) bad.push('login is not first in the page');
if (!readFileSync('js/app.js', 'utf8').includes('Gate.ready.then(init)')) bad.push('the tool starts without login');
if (bad.length) { console.error('NOT OK\n' + bad.join('\n')); process.exit(1); }
console.log(`OK: ${files.length} files, ${[...vs][0]}`);
