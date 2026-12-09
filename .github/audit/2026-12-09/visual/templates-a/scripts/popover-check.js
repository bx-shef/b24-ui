const { chromium, ROOT, SITES, ctx, open } = require('./lib');
(async () => {
  const b = await chromium.launch();
  for (const id of ['dashboard', 'dashboard-vue']) for (const theme of ['light', 'dark']) {
    const c = await ctx(b, 'd', theme); const p = await c.newPage();
    await open(p, SITES[id].base + '/');
    await p.locator('button', { hasText: /\d{4}/ }).first().click();
    await p.waitForTimeout(2500);
    await p.screenshot({ path: `${ROOT}/shots/${id}/states/date-range-settled-d-${theme}.png` });
    console.log(id, theme, JSON.stringify(await p.evaluate(() => { const el = document.querySelector('[data-radix-popper-content-wrapper], [data-reka-popper-content-wrapper]'); if (!el) return 'no popper'; const ch = el.firstElementChild; const s = getComputedStyle(ch); const chain = []; let n = ch; while (n && n !== document.body) { const cs = getComputedStyle(n); if (+cs.opacity < 1) chain.push([n.tagName, n.className.slice(0, 60), cs.opacity]); n = n.parentElement; } return { cls: ch.className, bg: s.backgroundColor, op: s.opacity, anim: s.animationName, chain, r: ch.getBoundingClientRect().toJSON() }; })));
    await c.close();
  }
  await b.close();
})();
