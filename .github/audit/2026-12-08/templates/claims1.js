const { open, rect, chromium } = require('./lib'); const fs = require('fs');
(async () => { const b = await chromium.launch(); const out = {};
  for (const id of ['dashboard', 'dashboard-vue']) for (const [vw, vh] of [[1440, 900], [390, 844], [320, 640]]) {
    const k = `${id}_${vw}`; const o = out[k] = {};
    let { ctx, page } = await open(b, id, '/', vw, vh, 'light', false);
    // toast overlap
    o.toast = await page.evaluate(() => { const t = [...document.querySelectorAll('[role=status],[data-state=open][role=alert],li[data-state=open]')].find(e => /cookie/.test(e.innerText)); if (!t) return null; const r = t.getBoundingClientRect();
      const hit = [...document.querySelectorAll('button,a[href],h1,[role=combobox]')].filter(e => !t.contains(e)).map(e => ({ e, r: e.getBoundingClientRect() })).filter(x => x.r.width > 0 && x.r.left < r.right && x.r.right > r.left && x.r.top < r.bottom && x.r.bottom > r.top).map(x => (x.e.innerText || x.e.getAttribute('aria-label') || x.e.tagName).trim().slice(0, 30));
      return { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom), covers: hit, hasClose: !!t.querySelector('button[aria-label]') }; });
    await page.screenshot({ path: `shots/claims/${k}_toast.png` });
    await page.waitForTimeout(6000); o.toastStillAfter6s = await page.evaluate(() => /cookie/.test(document.body.innerText));
    await ctx.close();
    ({ ctx, page } = await open(b, id, '/', vw, vh, 'light', true));
    o.toolbar = await page.evaluate(() => { const vw = innerWidth; const btn = [...document.querySelectorAll('button')].find(e => /20\d\d/.test(e.innerText)); const sel = [...document.querySelectorAll('button,[role=combobox]')].find(e => /По дням|По Дням|По неделям/i.test(e.innerText)); const rr = e => { if (!e) return null; const r = e.getBoundingClientRect(); return { l: Math.round(r.left), r: Math.round(r.right), w: Math.round(r.width), text: e.innerText.trim() }; };
      let tb = btn; while (tb && !(tb.scrollWidth > tb.clientWidth + 1) && tb.parentElement) tb = tb.parentElement; const lbl = btn?.querySelector('.truncate');
      return { vw, date: rr(btn), dateLabelTrunc: lbl ? [lbl.scrollWidth, lbl.clientWidth] : null, period: rr(sel), periodClippedPx: sel ? Math.max(0, Math.round(sel.getBoundingClientRect().right - vw)) : null, scroller: tb && tb !== document.documentElement ? { cls: (tb.className || '').toString().slice(0, 80), sw: tb.scrollWidth, cw: tb.clientWidth, ov: getComputedStyle(tb).overflowX } : null }; });
    await page.screenshot({ path: `shots/claims/${k}_toolbar.png`, clip: { x: 0, y: 0, width: vw, height: 200 } });
    const btn = page.locator('button').filter({ hasText: /20\d\d/ }).first(); await btn.click(); await page.waitForTimeout(500);
    o.datePopover = await page.evaluate(() => { const d = document.querySelector('[role=dialog]'); if (!d) return null; const r = d.getBoundingClientRect(); const heads = [...d.querySelectorAll('th,[role=columnheader]')].map(e => Math.round(e.getBoundingClientRect().right)); const cells = [...d.querySelectorAll('[role=gridcell]')].map(e => e.getBoundingClientRect()); return { l: Math.round(r.left), r: Math.round(r.right), w: Math.round(r.width), vw: innerWidth, headRights: heads.slice(0, 7), cellsBeyond: cells.filter(c => c.right > innerWidth + 0.5).length, maxCellRight: Math.round(Math.max(...cells.map(c => c.right))) }; });
    await page.screenshot({ path: `shots/claims/${k}_datepopover.png` });
    await ctx.close();
  }
  fs.writeFileSync('claims1.json', JSON.stringify(out, null, 1)); console.log(JSON.stringify(out, null, 0).replace(/"dashboard/g, '\n"dashboard')); await b.close(); })();
