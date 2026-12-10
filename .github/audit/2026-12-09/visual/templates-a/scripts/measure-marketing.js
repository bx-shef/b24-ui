// Замеры типографики, контейнеров и ключевых блоков SaaS и Landing (1440, светлая + тёмная для цветов)
const { chromium, ROOT, SITES, ctx, open } = require('./lib');
const fs = require('fs');
const grab = () => {
  const vis = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const info = e => { const s = getComputedStyle(e); const r = e.getBoundingClientRect(); return { tag: e.tagName, t: (e.innerText || e.value || e.placeholder || '').trim().replace(/\s+/g, ' ').slice(0, 50), x: Math.round(r.left), y: Math.round(r.top + scrollY), w: Math.round(r.width), h: Math.round(r.height), fs: s.fontSize, lh: s.lineHeight, fw: s.fontWeight, color: s.color, bg: s.backgroundColor, ta: s.textAlign, mt: s.marginTop, mb: s.marginBottom, bc: s.borderTopColor, bw: s.borderTopWidth, sh: s.boxShadow.slice(0, 60) }; };
  const q = sel => [...document.querySelectorAll(sel)].filter(vis).map(info);
  return { head: q('h1,h2,h3'), p: q('main p').slice(0, 40), btn: q('main button, main a[class*="ui-btn"], header a[class*="ui-btn"], header button').slice(0, 60), inputs: q('input:not([type=hidden]),textarea,select,[role=radiogroup],[role=radio],pre,code').slice(0, 30), sections: q('main section, main > div > div, main > div').slice(0, 40), containers: [...document.querySelectorAll('[class*="max-w-(--ui-container)"], [class*="container"]')].filter(vis).slice(0, 12).map(info), header: q('header').slice(0, 1), footer: q('footer').slice(0, 1), body: { bg: getComputedStyle(document.body).backgroundColor, sh: document.documentElement.scrollHeight } };
};
(async () => {
  const b = await chromium.launch(); const out = {};
  for (const id of [process.argv[2]]) for (const theme of ['light', 'dark']) {
    const c = await ctx(b, 'd', theme); const p = await c.newPage();
    for (const r of SITES[id].routes) {
      await open(p, SITES[id].base + r);
      const h = await p.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < h; y += 400) { await p.evaluate(y => window.scrollTo(0, y), y); await p.waitForTimeout(80); }
      await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(600);
      out[`${id}${r}|${theme}`] = await p.evaluate(grab);
    }
    await c.close();
  }
  fs.writeFileSync(ROOT + '/data/measures-' + process.argv[2] + '.json', JSON.stringify(out)); await b.close();
})();
