const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path');
const measure = require('./measure.js');
const ROOT = path.resolve(__dirname, '..');
const VIEWPORTS = { d1440: [1440, 900], t768: [768, 1024], m390: [390, 844], m320: [320, 640] };
const THEMES = ['light', 'dark'];

async function docsTrigger(page, heading, text, nth = 0, _retry = false) {
  const h = await page.evaluateHandle(([heading, text, nth]) => {
    const hs = [...document.querySelectorAll('main h2, main h3')];
    const start = hs.find(x => x.textContent.trim().replace(/\s+/g, ' ').startsWith(heading));
    if (!start) return null;
    const idx = hs.indexOf(start); const next = hs[idx + 1];
    const btns = [...document.querySelectorAll('main button')].filter(b => (start.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) && (!next || (next.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_PRECEDING)) && b.offsetParent);
    const m = btns.filter(b => text ? b.textContent.trim().startsWith(text) : (b.getAttribute('aria-haspopup') === 'dialog' && b.textContent.trim()));
    return m[nth] || null;
  }, [heading, text, nth]);
  const el = h.asElement(); if (!el) throw new Error('trigger not found: ' + heading + ' / ' + text);
  try { await el.scrollIntoViewIfNeeded(); await page.waitForTimeout(250); await el.click(); }
  catch (e) { if (_retry) throw e; await page.waitForTimeout(800); return docsTrigger(page, heading, text, nth, true); }
}
async function dismissCookies(page) {
  for (const name of ['Принять', 'Принять все', 'Accept']) { const b = page.getByRole('button', { name, exact: true }); if (await b.count().catch(() => 0)) { await b.first().click({ timeout: 1500 }).catch(() => {}); break; } }
}
async function closeAll(page) {
  for (let i = 0; i < 4; i++) { const n = await page.evaluate(() => [...document.querySelectorAll('[role="dialog"],[role="alertdialog"]')].filter(e => e.getBoundingClientRect().width > 0).length); if (!n) return true; await page.keyboard.press('Escape'); await page.waitForTimeout(450); }
  return false;
}
async function run(scenarios, { viewports = Object.keys(VIEWPORTS), themes = THEMES, outName, dsf = 1, shotDir = 'shots', only } = {}) {
  const browser = await chromium.launch();
  const results = [];
  for (const vp of viewports) for (const theme of themes) {
    const [w, h] = VIEWPORTS[vp];
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: theme, deviceScaleFactor: dsf, hasTouch: w < 768, isMobile: false, locale: 'ru-RU' });
    const page = await ctx.newPage(); page.setDefaultTimeout(8000); let curUrl = null;
    for (const sc of scenarios) {
      if (only && !only.test(sc.id)) continue;
      if (sc.when && !sc.when({ w, h, vp, theme })) continue;
      const rec = { id: sc.id, product: sc.product, component: sc.component, type: sc.type, url: sc.url, vp, w, h, theme };
      try {
        if (curUrl !== sc.url || sc.fresh || !(await closeAll(page))) {
          await page.goto(sc.url, { waitUntil: 'networkidle', timeout: 60000 }).catch(() => {});
          await page.waitForTimeout(900); await dismissCookies(page); curUrl = sc.url;
        }
        await sc.open(page, { w, h, vp, theme });
        await page.waitForTimeout(sc.wait || 700);
        const m = await page.evaluate(measure);
        if (!m) throw new Error('no dialog after open');
        Object.assign(rec, m);
        const file = `${shotDir}/${sc.id}__${vp}-${theme}.png`;
        fs.mkdirSync(path.join(ROOT, shotDir), { recursive: true });
        await page.screenshot({ path: path.join(ROOT, file) }); rec.shot = file;
        if (sc.after) await sc.after(page, rec);
        console.log('ok ', vp, theme, sc.id, m.placement, m.dialog.rect.w + 'x' + m.dialog.rect.h, 'btnBottom=' + (m.actions ? m.actions.toDialogBottom + ' in ' + m.actions.in : '-'));
      } catch (e) { rec.error = String(e.message).split('\n')[0].slice(0, 200); console.log('ERR', vp, theme, sc.id, rec.error); curUrl = null; }
      results.push(rec); if (outName) fs.writeFileSync(path.join(ROOT, 'data', outName), JSON.stringify(results, null, 1));
    }
    await ctx.close();
  }
  await browser.close();
  if (outName) fs.writeFileSync(path.join(ROOT, 'data', outName), JSON.stringify(results, null, 1));
  return results;
}
module.exports = { run, docsTrigger, VIEWPORTS, THEMES, ROOT, measure, dismissCookies, closeAll };
