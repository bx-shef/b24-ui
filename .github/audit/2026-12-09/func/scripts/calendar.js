const { open, shot, save, sleep } = require('./lib');
const base = 'https://calendar.templates.bx-shef.by';
const range = 'start=2026-12-07T00:00:00&end=2026-12-14T00:00:00';
const audit = async (page) => { const r = await page.request.get(`${base}/api/events?${range}`); const j = await r.json(); return { status: r.status(), total: j.length, audit: j.filter(e => /аудит/i.test(e.title)).map(e => ({ id: e.id, title: e.title, start: e.start, end: e.end })) }; };
(async () => {
  const out = {};
  for (const vp of ['desktop', 'mobile']) {
    const { browser, ctx, page, net, errs } = await open(vp, { timezoneId: 'Europe/Minsk' });
    const r = out[vp] = { steps: [] };
    const mut = () => net.filter(n => n.m !== 'GET' && n.m !== 'WS').map(n => `${n.m} ${n.u.replace(base, '')} ${n.s} ${n.body.slice(0, 160)}`);
    try {
      await page.goto(base + '/week/2026-12-09', { waitUntil: 'load' }); await page.waitForSelector('[data-event]', { timeout: 30000 }); await sleep(2000);
      r.url = page.url(); r.eventsShown = await page.locator('[data-event]').count();
      r.before = await audit(page);
      r.cookies = (await ctx.cookies()).map(c => ({ name: c.name, httpOnly: c.httpOnly, expires: c.expires > 0 ? new Date(c.expires * 1000).toISOString() : 'session' }));
      await shot(page, `calendar-${vp}-01-week`);
      // create
      const plus = page.locator('button[aria-label="Новое событие"]:visible').first();
      await plus.click(); await sleep(600);
      const quick = page.locator('input[placeholder="Замер завтра в 15:00"]');
      await quick.fill(`аудит замер ${vp} завтра в 15:00`); await shot(page, `calendar-${vp}-02-quick`);
      await quick.press('Enter'); await sleep(2000);
      await shot(page, `calendar-${vp}-03-draft-form`);
      r.draftForm = { titleInputs: await page.locator('form input[maxlength="100"]:visible').count(), text: (await page.locator('form:visible').last().innerText().catch(() => '')).slice(0, 200) };
      r.draftTitleValue = await page.locator('form input[maxlength="100"]:visible').first().inputValue().catch(() => null);
      await page.keyboard.press('Enter'); await sleep(2000);
      r.steps.push({ step: 'create', mut: mut(), api: await audit(page) });
      await shot(page, `calendar-${vp}-04-created`);
      const ev = () => page.locator('[data-event][aria-label^="аудит"], [data-event][aria-label^="Аудит"]').first();
      r.createdLabel = await ev().getAttribute('aria-label').catch(() => null);
      // reload persistence
      await page.reload({ waitUntil: 'load' }); await page.waitForSelector('[data-event]'); await sleep(2000);
      r.afterReload = { label: await ev().getAttribute('aria-label').catch(() => null), api: await audit(page) };
      // other visitor
      const other = await browser.newContext(); const op = await other.newPage();
      r.otherVisitor = await audit(op); await other.close();
      if (vp === 'desktop') {
        // drag move by -2h (up)
        let bb = await ev().boundingBox(); const hourPx = await page.evaluate(() => { const c = document.querySelector('[data-day-column]'); return c ? c.getBoundingClientRect().height / 24 : null; });
        r.hourPx = hourPx;
        await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await page.mouse.down();
        for (let i = 1; i <= 10; i++) { await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2 - (2 * hourPx * i) / 10); await sleep(40); }
        await shot(page, `calendar-${vp}-05-dragging`); await page.mouse.up(); await sleep(1500);
        r.steps.push({ step: 'drag -2h', label: await ev().getAttribute('aria-label').catch(() => null), mut: mut().slice(-2), api: await audit(page) });
        await page.keyboard.press('Escape'); await sleep(300);
        // resize +1h
        bb = await ev().boundingBox();
        await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height - 3); await page.mouse.down();
        for (let i = 1; i <= 10; i++) { await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height - 3 + (hourPx * i) / 10); await sleep(40); }
        await page.mouse.up(); await sleep(1500);
        r.steps.push({ step: 'resize +1h', label: await ev().getAttribute('aria-label').catch(() => null), mut: mut().slice(-2), api: await audit(page) });
        await page.keyboard.press('Escape'); await sleep(300);
        await shot(page, `calendar-${vp}-06-moved-resized`);
      }
      // edit title
      await ev().click(); await sleep(1000);
      await shot(page, `calendar-${vp}-07-edit-popover`);
      const title = page.locator('form input[maxlength="100"]:visible').first();
      r.editFormVisible = await title.count();
      if (r.editFormVisible) { await title.fill(`аудит правка ${vp}`); await title.press('Enter'); await sleep(1500); }
      r.steps.push({ step: 'edit title', mut: mut().slice(-2), api: await audit(page) });
      await page.keyboard.press('Escape'); await sleep(500);
      await page.reload({ waitUntil: 'load' }); await page.waitForSelector('[data-event]'); await sleep(2000);
      r.afterEditReload = await audit(page);
      // delete
      await ev().click(); await sleep(1000);
      const del = page.getByRole('button', { name: 'Удалить событие' });
      r.deleteBtn = await del.count();
      await shot(page, `calendar-${vp}-08-before-delete`);
      if (r.deleteBtn) { await del.first().click(); await sleep(1500); }
      r.afterDeleteUi = { dialogs: await page.locator('[role=dialog],[role=alertdialog]').count(), toasts: await page.$$eval('[role=status],[role=alert]', t => t.map(x => x.innerText.slice(0, 80)).filter(Boolean)) };
      r.steps.push({ step: 'delete', mut: mut().slice(-2), api: await audit(page) });
      await shot(page, `calendar-${vp}-09-after-delete`);
      // views
      r.views = {};
      for (const v of ['day', 'month', 'year']) { const resp = await page.goto(`${base}/${v}/2026-12-09`, { waitUntil: 'load' }); await sleep(1500); r.views[v] = { status: resp.status(), events: await page.locator('[data-event], [data-event-chip], button[aria-label*=","]').count() }; await shot(page, `calendar-${vp}-10-${v}`); }
      // search
      await page.goto(base + '/week/2026-12-09', { waitUntil: 'load' }); await sleep(1500);
      await page.keyboard.press('Control+k'); await sleep(800);
      const si = page.locator('[role=dialog] input, input[role=combobox]').first();
      r.search = { opened: await si.count() };
      if (r.search.opened) { await si.fill('замер'); await sleep(1200); r.search.options = await page.$$eval('[role=option]', o => o.map(x => x.innerText.replace(/\n/g, ' ').slice(0, 60)).slice(0, 6)); await shot(page, `calendar-${vp}-11-search`); }
    } catch (e) { r.error = String(e).slice(0, 400); await shot(page, `calendar-${vp}-ERROR`).catch(() => {}); }
    // cleanup guarantee
    const left = await audit(page).catch(() => null);
    if (left) for (const e of left.audit) { const d = await page.request.delete(`${base}/api/events/${e.id}`); (r.cleanup = r.cleanup || []).push(e.id + ' ' + d.status()); }
    r.final = await audit(page).catch(() => null); r.allMut = mut(); r.errs = errs.slice(0, 10);
    await browser.close();
  }
  save('calendar', out); console.log(JSON.stringify(out, null, 1));
})();
