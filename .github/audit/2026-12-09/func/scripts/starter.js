const { open, shot, save, sleep } = require('./lib');
(async () => {
  const out = {};
  for (const id of ['starter', 'starter-vue']) for (const vp of ['desktop', 'mobile']) {
    const { browser, page, net, errs } = await open(vp);
    const base = `https://${id}.templates.bx-shef.by`;
    const r = out[`${id}-${vp}`] = {};
    await page.goto(base + '/', { waitUntil: 'networkidle' });
    r.title = await page.title(); r.h1 = await page.locator('h1').first().innerText();
    r.links = await page.$$eval('a[href]', as => as.map(a => ({ t: a.innerText.trim().slice(0, 40), h: a.href, target: a.target })));
    r.buttons = await page.$$eval('button', bs => bs.map(b => (b.innerText.trim() || b.getAttribute('aria-label') || '').slice(0, 40)));
    r.htmlClassBefore = await page.evaluate(() => document.documentElement.className);
    await shot(page, `${id}-${vp}-home`);
    for (const p of ['/intake', '/mock-first', '/llms.txt', '/nonexistent-xyz']) {
      const resp = await page.goto(base + p, { waitUntil: 'networkidle' }).catch(e => null);
      r['GET ' + p] = { status: resp && resp.status(), h1: await page.locator('h1').first().innerText().catch(() => null), body: (await page.locator('body').innerText()).slice(0, 200) };
      if (p === '/intake' || p === '/nonexistent-xyz') await shot(page, `${id}-${vp}${p.replace('/', '-')}`);
    }
    if (id === 'starter-vue') {
      await page.goto(base + '/mock-first', { waitUntil: 'networkidle' });
      const btn = page.getByRole('button', { name: 'Подтвердить готовность' });
      r.intake = { disabledInitially: await btn.isDisabled(), status0: await page.locator('[role=status]').first().innerText() };
      const boxes = page.getByRole('checkbox');
      r.intake.checkboxes = await boxes.count();
      await boxes.nth(0).click(); await boxes.nth(1).click();
      r.intake.status2 = await page.locator('[role=status]').first().innerText(); r.intake.disabledAt2 = await btn.isDisabled();
      await boxes.nth(2).click();
      r.intake.status3 = await page.locator('[role=status]').first().innerText(); r.intake.disabledAt3 = await btn.isDisabled();
      const n0 = net.length; await btn.click(); await sleep(500);
      r.intake.statusAfter = await page.locator('[role=status]').first().innerText(); r.intake.netOnSubmit = net.slice(n0);
      r.intake.inputs = await page.locator('input:not([type=checkbox]),textarea').count();
      await btn.scrollIntoViewIfNeeded(); await shot(page, `${id}-${vp}-mock-first-done`);
      await page.reload({ waitUntil: 'networkidle' });
      r.intake.statusAfterReload = await page.locator('[role=status]').first().innerText();
    }
    r.errs = errs; r.net = net.filter(n => !n.u.includes('templates.bx-shef.by/_')).slice(0, 30);
    await browser.close();
  }
  save('starter', out); console.log(JSON.stringify(out, (k, v) => k === 'links' ? v.map(l => l.t + ' -> ' + l.h) : v, 1));
})();
