const { open, chromium } = require('./lib');
(async () => { const b = await chromium.launch();
  for (const [id, p, th] of [['dashboard', '/', 'light'], ['dashboard', '/', 'dark'], ['dashboard', '/customers', 'light'], ['dashboard-vue', '/', 'light'], ['dashboard-vue', '/inbox', 'light'], ['chat', '/', 'light']]) {
    const { ctx, page } = await open(b, id, p, 1440, 900, th);
    const m = await page.evaluate(() => { const a = document.querySelector('nav a[aria-current=page], aside a[aria-current=page], a[aria-current=page]'); if (!a) return 'no aria-current'; const chain = []; let e = a; for (let i = 0; i < 3 && e; i++) { const cs = getComputedStyle(e); chain.push({ tag: e.tagName, cls: (e.className || '').toString().slice(0, 260), bg: cs.backgroundColor, bgImg: cs.backgroundImage.slice(0, 40), color: cs.color }); e = e.parentElement; }
      const lab = a.querySelector('[data-slot=linkLabel],[data-slot=linkLabelWrapper]') || a; const before = getComputedStyle(a, '::before'); const r = a.getBoundingClientRect();
      return { text: a.innerText.trim(), href: a.getAttribute('href'), labColor: getComputedStyle(lab).color, before: before.content + ' ' + before.backgroundColor, rect: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)], chain, attrs: [...a.attributes].filter(x => x.name.startsWith('data-')).map(x => x.name + '=' + x.value).join(' ') }; });
    console.log(id, p, th, JSON.stringify(m).slice(0, 1500)); const r = m.rect; if (r) await page.screenshot({ path: `shots/claims/nav_active_${id}${p.replace('/', '_')}_${th}.png`, clip: { x: 0, y: 0, width: 260, height: 480 } });
    await ctx.close(); }
  await b.close(); })();
