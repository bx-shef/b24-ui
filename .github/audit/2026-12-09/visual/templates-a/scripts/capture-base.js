// node scripts/capture-base.js [site]  — базовые снимки всех страниц, 4 экрана × 2 темы
const { chromium, ROOT, SITES, VPS, slug, ctx, open, themeOf } = require('./lib');
const fs = require('fs');
(async () => {
  const only = process.argv[2];
  const b = await chromium.launch();
  const log = [];
  for (const [id, s] of Object.entries(SITES)) {
    if (only && only !== id) continue;
    fs.mkdirSync(`${ROOT}/shots/${id}`, { recursive: true });
    for (const theme of ['light', 'dark']) for (const vp of Object.keys(VPS)) {
      const c = await ctx(b, vp, theme);
      const p = await c.newPage();
      let first = true;
      for (const r of s.routes) {
        try {
          await open(p, s.base + r, { dismiss: !first });
          if (first) { await p.screenshot({ path: `${ROOT}/shots/${id}/firstvisit-${vp}-${theme}.png` }); await open(p, s.base + r); first = false; }
          const m = await p.evaluate(() => ({ cls: document.documentElement.className, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, sh: document.documentElement.scrollHeight, title: document.title, h1: [...document.querySelectorAll('h1')].map(h => h.innerText).slice(0, 3) }));
          const f = `${ROOT}/shots/${id}/${slug(r)}-${vp}-${theme}.png`;
          await p.screenshot({ path: f, fullPage: m.sh < 12000 });
          log.push({ id, r, vp, theme, ...m, overflowX: m.sw > m.cw });
        } catch (e) { log.push({ id, r, vp, theme, err: e.message.slice(0, 200) }); }
      }
      await c.close();
    }
    console.log('done', id);
  }
  fs.writeFileSync(`${ROOT}/data/base-${only || 'all'}.json`, JSON.stringify(log, null, 1));
  await b.close();
})();
