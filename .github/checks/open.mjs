// Opens the site in a real browser: the login page must come up, the tool must stay closed, nothing may break.
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
const type = { html: 'text/html', js: 'text/javascript', css: 'text/css', jpg: 'image/jpeg', png: 'image/png', svg: 'image/svg+xml', woff2: 'font/woff2', wasm: 'application/wasm', json: 'application/json' };
const srv = createServer(async (q, r) => { const p = decodeURIComponent(new URL(q.url, 'http://x').pathname).slice(1) || 'index.html'; try { if (p.includes('..')) throw 0; const b = await readFile(p); r.writeHead(200, { 'Content-Type': type[p.split('.').pop()] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); } });
await new Promise(ok => srv.listen(8099, '127.0.0.1', ok));
const b = await chromium.launch(), fail = [];
for (const [name, viewport] of [['computer', { width: 1440, height: 810 }], ['phone', { width: 375, height: 812 }]]) {
  const page = await b.newPage({ viewport }), errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('response', r => { if (r.status() === 404) errs.push('404 ' + r.url()); });
  await page.goto('http://127.0.0.1:8099/', { waitUntil: 'load' }); await page.waitForTimeout(1500);
  if (!await page.locator('#gate .g-go').isVisible()) errs.push('no login page');
  if (await page.locator('.app').isVisible()) errs.push('the tool is open without login');
  if (await page.evaluate(() => document.querySelector('#gate').scrollWidth > innerWidth)) errs.push('page is wider than the screen');
  await page.locator('.g-go').click(); if (!(await page.locator('.g-msg').textContent())) errs.push('empty form is accepted');
  console.log(name, errs.length ? errs : 'ok'); fail.push(...errs); await page.close();
}
// the tool itself starts
const page = await b.newPage({ viewport: { width: 1440, height: 810 } }); page.on('pageerror', e => fail.push('tool: ' + e.message));
await page.goto('http://127.0.0.1:8099/?nologin', { waitUntil: 'load' }); await page.waitForFunction(() => DB.ok(), null, { timeout: 30000 }).catch(() => fail.push('tool does not start'));
if (!await page.locator('.app').isVisible()) fail.push('tool is not visible'); console.log('tool', fail.length ? fail : 'ok');
await b.close(); srv.close(); process.exit(fail.length ? 1 : 0);
