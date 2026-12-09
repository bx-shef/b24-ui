const { open, shot, sleep } = require('./lib');
(async () => {
  for (const id of ['dashboard', 'dashboard-vue']) {
    const { browser, page } = await open('desktop'); const base = `https://${id}.templates.bx-shef.by`;
    for (const p of ['/', '/customers', '/inbox', '/settings', '/settings/members', '/settings/notifications', '/settings/security']) {
      const resp = await page.goto(base + p, { waitUntil: 'load' }); await sleep(2500);
      const els = await page.$$eval('main button, main input, main select, main textarea, main [role=combobox], main [role=tab], main a', es => es.filter(e => e.offsetParent).map(e => `${e.tagName.toLowerCase()}${e.type ? '[' + e.type + ']' : ''}:${(e.getAttribute('aria-label') || e.placeholder || e.innerText || e.name || '').trim().replace(/\n/g, ' ').slice(0, 30)}`));
      console.log(`\n## ${id} ${p} ${resp.status()} h1=${await page.locator('h1').first().innerText().catch(() => '-')}\n` + [...new Set(els)].slice(0, 70).join(' | '));
      await shot(page, `${id}-desktop-discover${p.replace(/\//g, '-')}`);
    }
    await browser.close();
  }
})();
