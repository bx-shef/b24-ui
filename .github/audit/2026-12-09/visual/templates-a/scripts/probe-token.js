const { chromium, SITES, ctx, open } = require('./lib');
(async () => {
  const b = await chromium.launch();
  for (const id of ['dashboard', 'dashboard-vue']) {
    const c = await ctx(b, 'd', 'light'); const p = await c.newPage();
    await open(p, SITES[id].base + '/customers');
    console.log(id, await p.evaluate(() => {
      const h = document.documentElement, s = getComputedStyle(h);
      const a = document.querySelector('nav a[aria-current=page]'); const as = getComputedStyle(a);
      const probe = document.createElement('div'); probe.style.color = 'var(--ui-color-accent-main-primary)'; document.body.appendChild(probe);
      return { htmlStyle: h.getAttribute('style'), htmlClass: h.className, bodyClass: document.body.className,
        blue500: s.getPropertyValue('--color-blue-500'), zinc500: s.getPropertyValue('--color-zinc-500'), accent: s.getPropertyValue('--ui-color-accent-main-primary'), base3: s.getPropertyValue('--ui-color-base-3'),
        selContent: as.getPropertyValue('--ui-color-design-selection-content'), itemColor: as.getPropertyValue('--menu-item-color'), itemBg: as.getPropertyValue('--menu-item-background'), itemBgAct: as.getPropertyValue('--menu-item-background-active'), aColor: as.color, aBg: as.backgroundColor, aCls: a.className,
        probeColor: getComputedStyle(probe).color, parentColor: getComputedStyle(a.parentElement).color };
    }));
    // remove inline override and re-measure
    console.log(' after removing inline override:', await p.evaluate(() => { const h = document.documentElement; h.style.removeProperty('--ui-color-accent-main-primary'); h.style.removeProperty('--ui-color-base-3'); const a = document.querySelector('nav a[aria-current=page]'); const as = getComputedStyle(a); return { accent: getComputedStyle(h).getPropertyValue('--ui-color-accent-main-primary'), aColor: as.color, aBg: as.backgroundColor }; }));
    await p.waitForTimeout(300);
    await p.screenshot({ path: __dirname + `/../shots/${id}/customers-d-light-WITHOUT-inline-override.png` });
    await c.close();
  }
  await b.close();
})();
