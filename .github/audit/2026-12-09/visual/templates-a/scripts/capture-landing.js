// Landing: секции появляются при прокрутке — перед полным снимком страница прокручивается до конца
const { chromium, ROOT, SITES, VPS, slug, ctx, open } = require('./lib');
(async () => {
  const b = await chromium.launch(); const s = SITES.landing;
  for (const theme of ['light', 'dark']) for (const vp of Object.keys(VPS)) {
    const c = await ctx(b, vp, theme); const p = await c.newPage();
    for (const r of s.routes) {
      await open(p, s.base + r);
      const h = await p.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < h; y += 300) { await p.evaluate(y => window.scrollTo(0, y), y); await p.waitForTimeout(120); }
      await p.waitForTimeout(800); await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(500);
      await p.screenshot({ path: `${ROOT}/shots/landing/${slug(r)}-${vp}-${theme}.png`, fullPage: true });
    }
    await c.close();
  }
  await b.close();
})();
