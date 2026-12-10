const { chromium } = require('playwright');
const fs = require('fs');
const R = require('./routes.json');
const extra = { 'starter-vue': ['/intake'], landing: ['/renovation'], chat: ['/share'] };
const VPS = [[1440, 900], [390, 844], [320, 640]];
const only = process.argv[2] ? process.argv[2].split(',') : null;
function probe() {
  const vw = window.innerWidth, de = document.documentElement;
  const vis = el => { const s = getComputedStyle(el); if (s.visibility === 'hidden' || s.display === 'none' || +s.opacity === 0) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const sel = el => { let s = el.tagName.toLowerCase(); if (el.id) s += '#' + el.id; const c = (el.getAttribute('class') || '').trim().split(/\s+/).slice(0, 4).join('.'); if (c) s += '.' + c; return s.slice(0, 110); };
  const ownText = el => [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent.trim()).join(' ').trim();
  const clipAnc = el => { let p = el.parentElement; while (p && p !== document.body) { const s = getComputedStyle(p); if (s.overflowX !== 'visible') return { el: p, mode: s.overflowX }; if (s.position === 'fixed') return null; p = p.parentElement; } return null; };
  const res = { vw, scrollW: de.scrollWidth, bodyScrollW: document.body.scrollWidth, pageOverflow: de.scrollWidth > vw + 1, htmlClass: de.className, bodyBg: getComputedStyle(document.body).backgroundColor, scheme: getComputedStyle(de).colorScheme, docH: de.scrollHeight, offenders: [], clippedHidden: [], smallText: [], edgeText: [], smallTargets: [], h: {}, textLen: document.body.innerText.length, truncated: [] };
  const all = [...document.body.querySelectorAll('*')];
  let nSmall = 0, nTap = 0;
  for (const el of all) {
    if (!vis(el)) continue; const r = el.getBoundingClientRect(); const txt = ownText(el); const cs = getComputedStyle(el);
    if (r.right > vw + 1 || r.left < -1) {
      const ca = clipAnc(el);
      if (!ca && cs.position !== 'fixed') { if (res.offenders.length < 6 && ![...el.children].some(c => { const cr = c.getBoundingClientRect(); return cr.right > vw + 1 || cr.left < -1; })) res.offenders.push({ s: sel(el), l: Math.round(r.left), r: Math.round(r.right), t: (el.innerText || '').slice(0, 40) }); }
      else if (ca && ca.mode === 'hidden' && txt && r.left < vw && r.right > 0 && res.clippedHidden.length < 6) res.clippedHidden.push({ s: sel(el), l: Math.round(r.left), r: Math.round(r.right), t: txt.slice(0, 40), by: sel(ca.el) });
      else if (!ca && cs.position === 'fixed' && res.offenders.length < 6 && txt) res.offenders.push({ s: sel(el), l: Math.round(r.left), r: Math.round(r.right), t: txt.slice(0, 40), fixed: 1 });
    }
    if (txt) {
      const fs = parseFloat(cs.fontSize); if (fs < 12) { nSmall++; if (res.smallText.length < 5) res.smallText.push({ s: sel(el), fs, t: txt.slice(0, 30) }); }
      if (r.left >= 0 && r.left <= 1 || (r.right >= vw - 1 && r.right <= vw)) { if (res.edgeText.length < 5 && cs.textAlign !== 'center') res.edgeText.push({ s: sel(el), l: Math.round(r.left), r: Math.round(r.right), t: txt.slice(0, 30) }); }
      if (el.scrollWidth > el.clientWidth + 1 && cs.overflowX === 'hidden' && cs.textOverflow !== 'ellipsis' && cs.whiteSpace === 'nowrap' && res.truncated.length < 5) res.truncated.push({ s: sel(el), t: txt.slice(0, 40), sw: el.scrollWidth, cw: el.clientWidth });
    }
    if (el.matches('button,a[href],input:not([type=hidden]),select,textarea,[role=button],[role=tab],[role=switch],[role=checkbox]') && cs.display !== 'inline' && r.top < de.scrollHeight) {
      if (r.width < 40 || r.height < 40) { nTap++; if (res.smallTargets.length < 8) res.smallTargets.push({ s: sel(el), w: Math.round(r.width), h: Math.round(r.height), t: (el.innerText || el.getAttribute('aria-label') || '').slice(0, 25) }); }
    }
  }
  res.nSmallText = nSmall; res.nSmallTargets = nTap;
  for (const t of ['h1', 'h2', 'h3']) res.h[t] = [...new Set([...document.querySelectorAll(t)].filter(vis).map(e => getComputedStyle(e).fontSize + '/' + getComputedStyle(e).fontWeight))];
  return res;
}
(async () => {
  const browser = await chromium.launch();
  const out = fs.existsSync('matrix.json') ? JSON.parse(fs.readFileSync('matrix.json')) : {};
  const jobs = [];
  for (const id of Object.keys(R)) {
    if (only && !only.includes(id)) continue;
    let routes = R[id].routes.filter(r => typeof r.status === 'number' && !/\.(json|txt|xml)$/.test(r.path)).map(r => r.path);
    if (id === 'calendar') routes = ['/day/2026-12-08', '/week/2026-12-08', '/month/2026-12-08', '/year/2026-12-08', '/list/2026-12-08'];
    routes = [...new Set([...routes, ...(extra[id] || [])])].slice(0, 25);
    for (const p of routes) for (const vp of VPS) for (const theme of ['light', 'dark']) jobs.push({ id, p, vp, theme });
  }
  console.log('jobs', jobs.length);
  async function run(j) {
    const origin = `https://${j.id}.templates.bx-shef.by`;
    const ctx = await browser.newContext({ viewport: { width: j.vp[0], height: j.vp[1] }, deviceScaleFactor: 1, colorScheme: j.theme, isMobile: j.vp[0] < 500, hasTouch: j.vp[0] < 500 });
    const page = await ctx.newPage();
    const cons = [], failed = [], bad = [];
    page.on('console', m => { if (m.type() === 'error') cons.push(m.text().slice(0, 200)); });
    page.on('pageerror', e => cons.push('PAGEERROR ' + String(e).slice(0, 200)));
    page.on('requestfailed', r => failed.push(r.url().slice(0, 120) + ' ' + (r.failure()?.errorText || '')));
    page.on('response', r => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url().slice(0, 120)); });
    let status = 0, res = {};
    try { const r = await page.goto(origin + j.p, { waitUntil: 'networkidle', timeout: 30000 }); status = r.status(); } catch (e) { status = 'ERR ' + e.message.slice(0, 50); }
    await page.waitForTimeout(700);
    try { res = await page.evaluate(probe); } catch (e) { res = { err: String(e).slice(0, 100) }; }
    const key = `${j.id}|${j.p}|${j.vp[0]}|${j.theme}`;
    const f = `shots/matrix/${j.id}${j.p.replace(/\//g, '_')}_${j.vp[0]}_${j.theme}.jpg`;
    try { await page.screenshot({ path: f, fullPage: true, type: 'jpeg', quality: 55 }); } catch {}
    out[key] = { status, cons, failed, bad, shot: f, ...res };
    await ctx.close();
  }
  let n = 0;
  await Promise.all([0, 1, 2, 3].map(async () => { while (jobs.length) { const j = jobs.shift(); try { await run(j); } catch (e) { console.log('fail', j.id, j.p, e.message.slice(0, 80)); } if (++n % 40 === 0) { console.log(n); fs.writeFileSync('matrix.json', JSON.stringify(out)); } } }));
  fs.writeFileSync('matrix.json', JSON.stringify(out));
  await browser.close();
})();
