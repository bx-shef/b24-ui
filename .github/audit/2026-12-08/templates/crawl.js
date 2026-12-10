const { chromium } = require('playwright');
const fs = require('fs');
const demos = ['starter','starter-vue','dashboard','dashboard-vue','docs','landing','saas','chat','chat-vue','calendar','editor'];
(async () => {
  const browser = await chromium.launch();
  const out = {};
  async function crawl(id) {
    const origin = `https://${id}.templates.bx-shef.by`;
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const seen = new Map(); // path -> {status, depth, from}
    const queue = [{ p: '/', d: 0, from: 'root' }];
    try { const sm = await (await ctx.request.get(origin + '/sitemap.xml')).text(); for (const m of sm.matchAll(/<loc>([^<]+)<\/loc>/g)) { try { const u = new URL(m[1]); if (u.origin === origin) queue.push({ p: u.pathname, d: 1, from: 'sitemap' }); else queue.push({p: m[1], d: 99, from:'sitemap-foreign'}); } catch {} } } catch {}
    const ext = new Set();
    while (queue.length && seen.size < 60) {
      const { p, d, from } = queue.shift();
      if (seen.has(p)) continue;
      if (d === 99) { seen.set(p, {status:'foreign', depth:d, from}); continue; }
      let status = 0, title = '', final = '';
      try {
        const r = await page.goto(origin + p, { waitUntil: 'networkidle', timeout: 30000 });
        status = r ? r.status() : 0; 
      } catch (e) { status = 'ERR ' + e.message.slice(0, 60); }
      await page.waitForTimeout(400);
      try { title = await page.title(); final = new URL(page.url()).pathname; } catch {}
      const h1 = await page.evaluate(() => (document.querySelector('h1')?.innerText || '').slice(0, 80)).catch(() => '');
      seen.set(p, { status, depth: d, from, title, final, h1 });
      if (d < 3 && typeof status === 'number' && status < 400) {
        // open possible mobile/hidden menus not needed on desktop; collect all anchors
        const links = await page.evaluate(() => [...document.querySelectorAll('a[href]')].map(a => a.href)).catch(() => []);
        for (const l of links) { try { const u = new URL(l); if (u.origin === origin) { if (/\.(png|jpg|webp|svg|xml|txt|json|md|ico|pdf)$/i.test(u.pathname)) { if(!seen.has(u.pathname)) queue.push({p:u.pathname,d:4,from:p}); continue; } if (!seen.has(u.pathname)) queue.push({ p: u.pathname, d: d + 1, from: p }); } else ext.add(u.origin + u.pathname); } catch {} }
      }
    }
    // 404 probe
    const r404 = await ctx.request.get(origin + '/__no_such_page__'); 
    out[id] = { routes: [...seen].map(([p, v]) => ({ path: p, ...v })), notFoundStatus: r404.status(), external: [...ext].slice(0, 80), queueLeft: queue.length };
    await ctx.close();
    console.log(id, seen.size);
  }
  const q = [...demos];
  await Promise.all([0,1,2,3].map(async () => { while (q.length) await crawl(q.shift()); }));
  fs.writeFileSync('routes.json', JSON.stringify(out, null, 1));
  await browser.close();
})();
