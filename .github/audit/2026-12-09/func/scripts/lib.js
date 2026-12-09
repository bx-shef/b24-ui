const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(__dirname, '..');
async function open(viewport = 'desktop', opts = {}) {
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  const vp = viewport === 'mobile' ? { width: 390, height: 844 } : { width: 1440, height: 900 };
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, locale: 'ru-RU', ignoreHTTPSErrors: false, isMobile: viewport === 'mobile', hasTouch: viewport === 'mobile', ...opts });
  const page = await ctx.newPage();
  const net = []; const errs = [];
  page.on('request', r => { if (['xhr', 'fetch', 'websocket'].includes(r.resourceType()) || r.method() !== 'GET') net.push({ m: r.method(), u: r.url(), t: r.resourceType(), body: (r.postData() || '').slice(0, 300) }); });
  page.on('response', r => { const q = net.find(n => n.u === r.url() && n.s === undefined); if (q) q.s = r.status(); });
  page.on('websocket', ws => net.push({ m: 'WS', u: ws.url() }));
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); });
  page.on('pageerror', e => errs.push('PAGEERROR ' + String(e).slice(0, 300)));
  return { browser, ctx, page, net, errs };
}
const shot = (page, name, full = false) => page.screenshot({ path: path.join(ROOT, 'shots', name + '.png'), fullPage: full });
const save = (name, obj) => fs.writeFileSync(path.join(ROOT, 'data', name + '.json'), JSON.stringify(obj, null, 2));
const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = { open, shot, save, sleep, ROOT };
