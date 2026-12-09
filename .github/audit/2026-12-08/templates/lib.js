const { chromium } = require('playwright');
exports.open = async (browser, id, p, vw, vh, theme = 'light', accept = true) => {
  const ctx = await browser.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: 1, colorScheme: theme, isMobile: vw < 500, hasTouch: vw < 500 });
  if (id === 'landing') await ctx.addInitScript(t => { try { localStorage.setItem('landing-color-scheme', t); } catch {} }, theme);
  const page = await ctx.newPage(); page.cons = [];
  page.on('console', m => { if (m.type() === 'error') page.cons.push(m.text().slice(0, 200)); }); page.on('pageerror', e => page.cons.push('PAGEERROR ' + String(e).slice(0, 200)));
  try { await page.goto(`https://${id}.templates.bx-shef.by${p}`, { waitUntil: 'networkidle', timeout: 25000 }); } catch {}
  await page.waitForTimeout(700);
  if (accept) { const acc = page.getByRole('button', { name: 'Принять' }); if (await acc.count().catch(() => 0)) { await acc.first().click().catch(() => {}); await page.waitForTimeout(400); } }
  return { ctx, page };
};
exports.rect = (page, sel) => page.evaluate(s => [...document.querySelectorAll(s)].filter(e => e.getBoundingClientRect().width > 0).map(e => { const r = e.getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height), sw: e.scrollWidth, cw: e.clientWidth, t_: (e.innerText || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 40) }; }), sel);
exports.chromium = chromium;
