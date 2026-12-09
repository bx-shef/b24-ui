const { open, shot, save, sleep } = require('./lib');
const ids = process.argv[2] ? [process.argv[2]] : ['dashboard', 'dashboard-vue'];
const vps = process.argv[3] ? [process.argv[3]] : ['desktop', 'mobile'];
(async () => {
  for (const id of ids) { const out = {}; for (const vp of vps) {
    const out0 = 0; const { browser, page, net, errs } = await open(vp); const base = `https://${id}.templates.bx-shef.by`;
    const r = out[vp] = {}; const S = n => shot(page, `${id}-${vp}-${n}`);
    const step = async (name, fn) => { try { r[name] = await fn(); require('fs').writeFileSync(require('path').join(__dirname,'..','data', id + '-' + vp + '.partial.json'), JSON.stringify(r, null, 1)); } catch (e) { r[name] = { ERROR: String(e).split('\n')[0].slice(0, 250) }; await S('ERR-' + name).catch(() => {}); await page.keyboard.press('Escape').catch(() => {}); } };
    const home = async () => page.evaluate(() => {
      const bt = document.body.innerText; const mm = bt.match(/КЛИЕНТЫ\s+([^\n]+)\s+([^\n]+)\s+КОНВЕРСИИ\s+([^\n]+)\s+([^\n]+)\s+ВЫРУЧКА\s+([^\n]+)\s+([^\n]+)\s+ЗАКАЗЫ\s+([^\n]+)\s+([^\n]+)/i); const cards = mm ? mm.slice(1).join(' ') : null;
      const paths = [...document.querySelectorAll('svg path')].map(p => (p.getAttribute('d') || '')).sort((a, b) => b.length - a.length);
      const pts = paths[0] ? (paths[0].match(/[MLC]/g) || []).length : 0;
      const tot = [...document.querySelectorAll('p')].find(p => /BYN|Br|₽|\$/.test(p.innerText) && p.className.includes('text-3xl'));
      const rows = [...document.querySelectorAll('table tbody tr')].map(t => t.innerText.replace(/\s+/g, ' ').trim());
      const btns = [...document.querySelectorAll('button')].filter(b => b.offsetParent).map(b => b.innerText.trim()).filter(t => /\d{4}|По |Дням|Неделям|Месяцам/i.test(t));
      return { cards, chartPathCmds: pts, total: tot && tot.innerText, sales: rows.slice(0, 5), filterBtns: btns };
    });
    // HOME
    page.setDefaultTimeout(6000);
    await page.goto(base + '/customers', { waitUntil: 'load' }); await sleep(3500);
    await step('cookieToast', async () => { const txt = page.getByText(/файлы cookie|cookie/i).first(); const n = await txt.count(); if (!n) return { present: 0 }; const t = txt.locator('xpath=ancestor::li[1]'); const bb = await t.boundingBox().catch(() => null); await S('cookie-toast');
      const covered = await page.evaluate(() => [...document.querySelectorAll('button,a,input')].filter(e => e.offsetParent && !e.closest('li[role=status],ol')).map(e => { const r = e.getBoundingClientRect(); const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return top && !e.contains(top) && !top.contains(e) && top.closest('ol,li[role=status]') ? (e.getAttribute('aria-label') || e.innerText || e.placeholder || '').trim().replace(/\n/g, ' ').slice(0, 30) : null; }).filter(Boolean));
      const res = { present: n, box: bb, viewport: page.viewportSize(), coveredControls: covered }; await sleep(6000); res.stillAfter6s = await txt.count(); await page.getByRole('button', { name: 'Отклонить' }).first().click(); await sleep(800); res.afterDecline = await page.getByText(/файлы cookie/i).count(); await page.reload({ waitUntil: 'load' }); await sleep(2500); res.afterReload = await page.getByText(/файлы cookie/i).count(); return res; });
    save(id + '-' + vp, r);
    await page.goto(base + '/', { waitUntil: 'load' }); await sleep(3000);
    await step('home0', home); await S('home-0');
    await step('demoNoticeOnHome', async () => (await page.locator('body').innerText()).match(/[^\n]*(демо|демонстрац|пример)[^\n]*/gi));
    await step('periodWeekly', async () => {
      const b = page.locator('button:visible').filter({ hasText: /^по дням$/i }).first(); await b.click(); await sleep(500);
      const opts = await page.$$eval('[role=option]', o => o.map(x => x.innerText.trim())); await S('home-period-open');
      await page.locator('[role=option]').filter({ hasText: /неделям/i }).first().click(); await sleep(1500);
      return { opts, after: await home() };
    });
    await step('range7days', async () => {
      const b = page.locator('button:visible').filter({ hasText: /\d{4}/ }).first(); await b.click(); await sleep(700); await S('home-range-open');
      const presets = await page.$$eval('button', bs => bs.filter(b => b.offsetParent && /Последн/.test(b.innerText)).map(b => b.innerText.trim()));
      await page.locator('button:visible').filter({ hasText: 'Последние 7 дней' }).first().click(); await sleep(1500);
      const a = await home(); await page.keyboard.press('Escape'); await sleep(300); return { presets, after: a };
    });
    await step('rangeYear', async () => {
      const b = page.locator('button:visible').filter({ hasText: /\d{4}/ }).first(); await b.click(); await sleep(700);
      await page.locator('button:visible').filter({ hasText: 'Последний год' }).first().click(); await sleep(1500);
      const a = await home(); await page.keyboard.press('Escape'); await sleep(300); await S('home-year'); return a;
    });
    await step('sameRangeAgain', async () => { // reselect: 7 days twice to see whether numbers are stable for identical filter
      const pick = async l => { await page.locator('button:visible').filter({ hasText: /\d{4}/ }).first().click(); await sleep(600); await page.locator('button:visible').filter({ hasText: l }).first().click(); await sleep(1200); const a = await home(); await page.keyboard.press('Escape'); await sleep(300); return a; };
      const a = await pick('Последние 30 дней'); await pick('Последние 14 дней'); const b = await pick('Последние 30 дней');
      return { first: { cards: a.cards, total: a.total }, second: { cards: b.cards, total: b.total }, identical: JSON.stringify([a.cards, a.total]) === JSON.stringify([b.cards, b.total]) };
    });
    await step('notifications', async () => { await page.locator('button[aria-label="Уведомления"]:visible').first().click(); await sleep(1200); const t = (await page.locator('[role=dialog]').innerText()).slice(0, 200); await S('home-notifications'); await page.keyboard.press('Escape'); return t; });
    // CUSTOMERS
    await page.goto(base + '/customers', { waitUntil: 'load' }); await sleep(3000);
    const rows = async () => page.$$eval('table tbody tr', t => t.map(x => x.innerText.replace(/\s+/g, ' ').trim()));
    const footer = async () => (await page.locator('body').innerText()).match(/[^\n]*(выбран|из \d+)[^\n]*/gi);
    await step('cust0', async () => ({ n: (await rows()).length, first3: (await rows()).slice(0, 3), footer: await footer(), storage: await page.evaluate(() => Object.keys(localStorage)) })); await S('customers-0');
    await step('custSearch', async () => { const i = page.locator('input[placeholder="Найти по адресу…"]'); await i.fill('client.31'); await sleep(800); const a = await rows(); await i.fill('zzzz-нет'); await sleep(800); const none = await rows(); await S('customers-search-empty'); await i.fill(''); await sleep(500); return { gmail: a.length, gmailAllMatch: a.every(x => /client\.31/i.test(x)), sample: a.slice(0, 2), noneRows: none }; });
    await step('custSort', async () => { const b = page.locator('th button:visible').filter({ hasText: 'Эл. почта' }).first(); const before = (await rows()).map(x => (x.match(/\S+@\S+/) || [''])[0]); await b.click(); await sleep(700); const a1 = (await rows()).map(x => (x.match(/\S+@\S+/) || [''])[0]); await b.click(); await sleep(700); const a2 = (await rows()).map(x => (x.match(/\S+@\S+/) || [''])[0]); const sorted = a => a.every((v, i) => !i || a[i - 1].localeCompare(v) <= 0); const sortedD = a => a.every((v, i) => !i || a[i - 1].localeCompare(v) >= 0); await S('customers-sorted'); return { before: before.slice(0, 3), click1: a1.slice(0, 3), click1Asc: sorted(a1), click1Desc: sortedD(a1), click2: a2.slice(0, 3), click2Asc: sorted(a2), click2Desc: sortedD(a2) }; });
    await step('custStatus', async () => { const b = page.locator('button[role=combobox]:visible').filter({ hasText: /^Все$/ }).first(); await b.click(); await sleep(500); const opts = await page.$$eval('[role=option]', o => o.map(x => x.innerText.trim())); await page.locator('[role=option]').filter({ hasText: 'Отписан' }).first().click(); await sleep(800); const a = await rows(); await S('customers-status'); const res = { opts, n: a.length, allUnsub: a.every(x => /Отписан/.test(x)), sample: a.slice(0, 2) };
      await page.locator('button[role=combobox]:visible').filter({ hasText: /Отписан/ }).first().click(); await sleep(400); await page.locator('[role=option]').filter({ hasText: /^Все$/ }).first().click(); await sleep(600); return res; });
    await step('custPaging', async () => { const p1 = (await rows())[0]; const b = page.locator('button[aria-label="Страница 2"]:visible, button:visible:text-is("2")').first(); await b.click(); await sleep(800); const p2 = (await rows())[0]; const f = await footer(); await page.locator('button[aria-label="Страница 1"]:visible, button:visible:text-is("1")').first().click(); await sleep(500); return { p1, p2, changed: p1 !== p2, footer: f }; });
    await step('custSelect', async () => { const cb = page.locator('tbody [role=checkbox]:visible'); const n = await cb.count(); await cb.nth(2).click(); await sleep(400); const f1 = await footer(); const del = await page.locator('button:visible').filter({ hasText: /^Удалить/ }).first().innerText().catch(() => null); await page.locator('thead [role=checkbox]:visible').first().click(); await sleep(400); const f2 = await footer(); await S('customers-selected'); await page.locator('thead [role=checkbox]:visible').first().click(); await sleep(300); return { checkboxes: n, afterOne: f1, delBtn: del, afterAll: f2 }; });
    await step('custAdd', async () => { await page.locator('button:visible').filter({ hasText: 'Новый клиент' }).first().click(); await sleep(700);
      await page.locator('[role=dialog] button[type=submit]').click(); await sleep(600); const val = await page.locator('[role=dialog]').innerText(); await S('customers-add-validation');
      await page.locator('[role=dialog] input').nth(0).fill('Аудит Проверкин'); await page.locator('[role=dialog] input').nth(1).fill('audit-check@example.com'); const n0 = net.length; await page.locator('[role=dialog] button[type=submit]').click(); await sleep(1000);
      const a = await rows(); await S('customers-added'); await page.locator('input[placeholder="Найти по адресу…"]').fill('audit-check'); await sleep(700); const found = await rows(); await page.locator('input[placeholder="Найти по адресу…"]').fill('');
      await page.reload({ waitUntil: 'load' }); await sleep(3000); const afterReload = (await rows()).filter(x => /audit-check/.test(x));
      return { validation: val.replace(/\n+/g, ' | ').slice(0, 200), firstRow: a[0], foundBySearch: found, netOnCreate: net.slice(n0).filter(n => n.m !== 'GET').map(n => n.m + ' ' + n.u), afterReload, storage: await page.evaluate(() => Object.keys(localStorage)) }; });
    await step('custRowActions', async () => { const row = page.locator('tbody tr').filter({ hasText: 'audit-check' }).first(); await row.locator('button').last().click(); await sleep(600); const items = await page.$$eval('[role=menuitem]', m => m.map(x => x.innerText.trim())); await S('customers-row-menu');
      await page.locator('[role=menuitem]').filter({ hasText: 'Карточка клиента' }).click(); await sleep(700); const card = (await page.locator('[role=dialog]').innerText()).replace(/\n+/g, ' | '); await page.keyboard.press('Escape'); await sleep(400);
      await row.locator('button').last().click(); await sleep(500); await page.locator('[role=menuitem]').filter({ hasText: 'Оплаты клиента' }).click(); await sleep(700); const pay = (await page.locator('[role=dialog]').innerText()).replace(/\n+/g, ' | '); await page.keyboard.press('Escape'); await sleep(400);
      await row.locator('button').last().click(); await sleep(500); await page.locator('[role=menuitem]').filter({ hasText: 'Удалить клиента' }).click(); await sleep(900); const dlg = await page.locator('[role=dialog],[role=alertdialog]').count(); if (dlg) { await S('customers-delete-confirm'); await page.locator('[role=dialog] button,[role=alertdialog] button').filter({ hasText: /Удалить/ }).first().click().catch(() => {}); await sleep(700); }
      const left = (await rows()).filter(x => /audit-check/.test(x)); await page.reload({ waitUntil: 'load' }); await sleep(2500); return { items, card, pay, confirmDialog: dlg, leftAfterDelete: left.length, leftAfterReload: (await rows()).filter(x => /audit-check/.test(x)).length }; });
    // INBOX
    await page.goto(base + '/inbox', { waitUntil: 'load' }); await sleep(3000); await S('inbox-0');
    await step('inbox', async () => { const list = page.locator('[role=listbox] > *, [data-slot=body] button, main button').filter({ hasText: /Уточнение|Согласование|Доставка|Эскиз|замер/i }); const items = await page.$$eval('div,button', es => es.filter(e => e.offsetParent && e.children.length <= 6 && /^(?:.|\n){20,220}$/.test(e.innerText) && e.querySelector(':scope > div') && getComputedStyle(e).cursor === 'pointer').map(e => e.innerText.replace(/\n+/g, ' | ').slice(0, 90)).slice(0, 6));
      const first = page.locator('*:visible').filter({ hasText: /^.{0,200}$/s }).locator('xpath=//*[self::div or self::button][contains(@class,"cursor-pointer")]').first();
      const cn = 0; const target = page.getByText(/Уточнение размер|Согласование образца|Самовывоз/).first();
      const subj = (await target.innerText()).replace(/\n+/g, ' | ').slice(0, 80); await target.click(); await sleep(1000); await S('inbox-opened');
      const ta = page.locator('textarea:visible').first(); const hasTa = await ta.count(); let reply = null;
      if (hasTa) { const n0 = net.length; await ta.fill('Аудит: проверочный ответ'); await S('inbox-reply-typed'); const send = page.locator('button[type=submit]:visible, button:visible').filter({ hasText: /Отправить/ }).first(); await send.click(); await sleep(1200); const body = await page.locator('body').innerText(); await S('inbox-reply-sent');
        reply = { net: net.slice(n0).filter(n => n.m !== 'GET').map(n => n.m + ' ' + n.u), shownInThread: /Аудит: проверочный ответ/.test(body), toast: (body.match(/[^\n]*(демопереписк|отправлен|Ответ)[^\n]*/gi) || []).slice(0, 4), taAfter: await ta.inputValue().catch(() => null) };
        await page.reload({ waitUntil: 'load' }); await sleep(2500); await page.getByText(/Уточнение размер|Согласование образца|Самовывоз/).first().click().catch(() => {}); await sleep(900); reply.afterReload = /Аудит: проверочный ответ/.test(await page.locator('body').innerText()); }
      return { items, candidates: cn, subj, hasTextarea: hasTa, reply, storage: await page.evaluate(() => Object.keys(localStorage)) }; });
    // SETTINGS
    await page.goto(base + '/settings', { waitUntil: 'load' }); await sleep(2500);
    await step('settings', async () => { const name = page.locator('input[name=name]:visible, input[type=text]:visible').first(); const before = await name.inputValue(); await name.fill('Аудит Имя'); const n0 = net.length; await page.locator('button[type=submit]:visible').first().click(); await sleep(1000); const body = await page.locator('body').innerText(); await S('settings-saved'); const toast = (body.match(/[^\n]*(сохран|обновл|демо)[^\n]*/gi) || []).slice(0, 4);
      await page.reload({ waitUntil: 'load' }); await sleep(2500); const after = await page.locator('input[name=name]:visible, input[type=text]:visible').first().inputValue(); return { before, toast, net: net.slice(n0).filter(n => n.m !== 'GET').map(n => n.m + ' ' + n.u), afterReload: after, persisted: after === 'Аудит Имя' }; });
    await page.goto(base + '/settings/notifications', { waitUntil: 'load' }); await sleep(2500);
    await step('settingsNotif', async () => { const sw = page.locator('button[role=switch]:visible'); const n = await sw.count(); const b = await sw.first().getAttribute('aria-checked'); await sw.first().click(); await sleep(500); const a = await sw.first().getAttribute('aria-checked'); await page.reload({ waitUntil: 'load' }); await sleep(2500); const c = await page.locator('button[role=switch]:visible').first().getAttribute('aria-checked'); return { switches: n, before: b, afterClick: a, afterReload: c }; });
    await page.goto(base + '/settings/members', { waitUntil: 'load' }); await sleep(2500);
    await step('settingsMembers', async () => { const cnt = async () => (await page.locator('body').innerText()).split('\n').filter(l => /@/.test(l)).length; const c0 = await cnt(); await page.locator('button:visible').filter({ hasText: 'Пригласить' }).first().click(); await sleep(700); const dlg = (await page.locator('[role=dialog]').innerText()).replace(/\n+/g, ' | ').slice(0, 200); await S('members-invite'); const inputs = page.locator('[role=dialog] input'); const ni = await inputs.count(); for (let i = 0; i < ni; i++) { const t = await inputs.nth(i).getAttribute('type'); await inputs.nth(i).fill(t === 'email' || i === ni - 1 ? 'audit-member@example.com' : 'Аудит Участник'); } await page.locator('[role=dialog] button[type=submit], [role=dialog] button').filter({ hasText: /Пригласить|Добавить|Создать|Отправить/ }).last().click(); await sleep(900); const c1 = await cnt(); const has = /audit-member|Аудит Участник/.test(await page.locator('body').innerText()); await S('members-added'); return { dlg, inputs: ni, before: c0, after: c1, appears: has }; });
    await page.goto(base + '/settings/security', { waitUntil: 'load' }); await sleep(2500);
    await step('settingsSecurity', async () => { const pw = page.locator('input[type=password]:visible'); await pw.nth(0).fill('старыйПароль1'); await pw.nth(1).fill('новыйПароль2'); const n0 = net.length; await page.locator('button[type=submit]:visible').first().click(); await sleep(900); const body = await page.locator('body').innerText(); await S('security-submit'); const res = { toast: (body.match(/[^\n]*(парол|Демонстрац)[^\n]*/gi) || []).slice(0, 5), net: net.slice(n0).filter(n => n.m !== 'GET').map(n => n.m + ' ' + n.u) };
      await page.locator('button:visible').filter({ hasText: /Сбросить/ }).first().click(); await sleep(700); const dlg = await page.locator('[role=dialog],[role=alertdialog]').count(); if (dlg) { await S('security-reset-confirm'); await page.locator('[role=dialog] button,[role=alertdialog] button').filter({ hasText: /Сбросить/ }).last().click().catch(() => {}); await sleep(1500); } res.resetDialog = dlg; res.storageAfterReset = await page.evaluate(() => Object.fromEntries(Object.keys(localStorage).filter(k => /added|profile|sent|clients|members/.test(k)).map(k => [k, localStorage.getItem(k).slice(0, 80)]))); return res; });
    await step('search', async () => { await page.goto(base + '/', { waitUntil: 'load' }); await sleep(2000); await page.keyboard.press('Control+k'); await sleep(800); const i = page.locator('[role=dialog] input').first(); if (!(await i.count())) return { opened: 0 }; await i.fill('клиент'); await sleep(800); const o = await page.$$eval('[role=option]', x => x.map(y => y.innerText.replace(/\n/g, ' ').slice(0, 50)).slice(0, 8)); await S('search'); return { opened: 1, options: o }; });
    r.errs = errs.slice(0, 8); r.nonGet = net.filter(n => n.m !== 'GET').map(n => n.m + ' ' + n.u);
    r.apiGets = [...new Set(net.filter(n => /\/api\//.test(n.u) && !/_nuxt_icon/.test(n.u)).map(n => n.u.replace(base, '') + ' ' + n.s))];
    await browser.close();
  save(id + '-' + vp, r); } console.log('saved', id); }
})();
