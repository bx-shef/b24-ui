const { open, chromium } = require('./lib'); const fs = require('fs');
const src = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const PLAN = { starter: ['/'], 'starter-vue': ['/', '/intake'], dashboard: ['/', '/customers', '/inbox', '/settings'], 'dashboard-vue': ['/', '/customers', '/inbox', '/settings'], docs: ['/', '/getting-started', '/essentials/prose-components', '/essentials/code-blocks'], landing: ['/', '/offers', '/project'], saas: ['/', '/pricing', '/signup', '/blog', '/docs/getting-started'], chat: ['/', '/share'], 'chat-vue': ['/'], calendar: ['/month/2026-12-08', '/week/2026-12-08', '/day/2026-12-08', '/year/2026-12-08'], editor: ['/'] };
(async () => { const b = await chromium.launch(); const out = {};
  for (const id in PLAN) for (const p of PLAN[id]) for (const th of ['light', 'dark']) {
    const { ctx, page } = await open(b, id, p, 1440, 900, th);
    try { await page.evaluate(src); const r = await page.evaluate(async () => { const r = await axe.run(document, { resultTypes: ['violations'] }); return { dark: document.documentElement.className, v: r.violations.filter(v => ['serious', 'critical'].includes(v.impact)).map(v => ({ id: v.id, impact: v.impact, n: v.nodes.length, ex: v.nodes.slice(0, 2).map(n => n.target.join(' ').slice(0, 90) + ' :: ' + (n.any[0]?.message || n.all[0]?.message || n.none[0]?.message || '').slice(0, 110)) })) }; });
      out[`${id}|${p}|${th}`] = r; console.log(`${id}|${p}|${th}`, r.dark.slice(0, 12), r.v.map(v => `${v.id}(${v.impact[0]})x${v.n}`).join(' '));
    } catch (e) { console.log('ERR', id, p, e.message.slice(0, 80)); }
    await ctx.close(); fs.writeFileSync('axe.json', JSON.stringify(out, null, 1));
  }
  await b.close(); })();
