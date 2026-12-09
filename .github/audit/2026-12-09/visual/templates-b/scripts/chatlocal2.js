// Второй проход по локальным сборкам: ошибка провайдера (долгое ожидание), меню ввода, модель, сайдбар, модалки, поиск, поделиться. dsf 2 для фрагментов.
const { launch, ctx, shot } = require('./lib');
const fs = require('fs');
const apps = { chatvue: 'http://127.0.0.1:4641', chat: 'http://127.0.0.1:4643' };
const only = process.argv[2];
(async () => {
  const b = await launch(); const data = {};
  for (const [app, base] of Object.entries(apps)) { if (only && only !== app) continue;
    for (const [vp, theme] of [['d', 'light'], ['d', 'dark'], ['m', 'light']]) {
      const c = await ctx(b, vp, theme, 2); const p = await c.newPage(); p.setDefaultTimeout(5000); const k = `L2-${app}-${vp}-${theme}`;
      const S = (n, o = {}) => p.screenshot({ path: shot(`${k}-${n}.png`), ...o });
      const step = async (name, fn) => { try { await fn(); } catch (e) { console.log(k, 'STEP FAIL', name, e.message.split('\n')[0]); await p.keyboard.press('Escape').catch(() => {}); } };
      await p.goto(base + '/', { waitUntil: 'load' }); await p.waitForTimeout(1500);
      await step('access', async () => { await p.locator('button[aria-label="Доступ к модели"], button[aria-label="Настройки подключения к модели"]').first().click(); await p.waitForTimeout(500); await p.locator('input[type=password]').fill('local-demo'); await p.keyboard.press('Enter'); await p.waitForTimeout(700); if (await p.getByRole('dialog').count()) await p.getByRole('button', { name: 'Готово' }).click(); await p.waitForTimeout(300); });
      const ta = p.locator('textarea').first();
      await step('promptmenu', async () => { const plus = p.locator('[aria-label="Модель"], [aria-label="Выбрать модель"]').first().locator('xpath=preceding::button[1]'); await plus.click(); await p.waitForTimeout(500); await S('22-prompt-menu');
        data[k + '-menu'] = await p.evaluate(() => { const m = document.querySelector('[role=menu]'); const r = e => { const q = e.getBoundingClientRect(); return { x: q.x | 0, y: q.y | 0, w: q.width | 0, h: q.height | 0 }; }; return { r: r(m), sw: m.scrollWidth, cw: m.clientWidth, items: [...m.querySelectorAll('[role^=menuitem]')].map(i => ({ t: i.innerText.trim().slice(0, 30), r: r(i), sw: i.scrollWidth, cw: i.clientWidth, kids: [...i.querySelectorAll('svg,kbd,[data-slot]')].map(x => (x.getAttribute('data-slot') || x.tagName) + '@' + (x.getBoundingClientRect().x | 0) + '+' + (x.getBoundingClientRect().width | 0)).join(' ') })) }; });
        await p.keyboard.press('Escape'); await p.waitForTimeout(300);
        await p.locator('[aria-label="Модель"], [aria-label="Выбрать модель"]').first().click(); await p.waitForTimeout(500); await S('23-model-select'); await p.keyboard.press('Escape'); await p.waitForTimeout(300); });
      await step('error', async () => { await ta.fill('вызови ошибку провайдера'); await p.keyboard.press('Enter'); await p.waitForTimeout(3000); await S('14a-error-3s'); await p.waitForTimeout(17000); await S('14b-error-20s');
        data[k + '-error'] = await p.evaluate(() => ({ url: location.pathname, text: document.querySelector('[id^="dashboard-panel"], main')?.innerText.slice(0, 500), alerts: [...document.querySelectorAll('[role=alert],[role=status],[data-slot="error"]')].map(e => e.innerText.trim()).filter(Boolean) }));
        const retry = p.locator('button[aria-label*="овтор"], button[aria-label*="eload"], button[aria-label*="etry"]').first(); data[k + '-error'].retryBtn = await retry.count(); if (await retry.count()) { await retry.hover(); await p.waitForTimeout(700); await S('14c-error-retry-hover'); } });
      await step('ok-msg', async () => { await p.goto(base + '/', { waitUntil: 'load' }); await p.waitForTimeout(1200); const t2 = p.locator('textarea').first(); await t2.fill('Для чего нужен Bitrix24 UI?'); await p.keyboard.press('Enter'); await p.waitForTimeout(6000); await S('04-answer');
        const tbl = p.locator('article table').first(); if (await tbl.count()) { const bb = await tbl.boundingBox(); await S('04c-table-zoom', { clip: { x: Math.max(0, bb.x - 20), y: Math.max(0, bb.y - 100), width: Math.min(bb.width + 40, 1000), height: bb.height + 220 } }); } });
      await step('navbar', async () => { data[k + '-navbar'] = await p.evaluate(() => { const h = document.querySelector('[id^="dashboard-panel"] [data-slot="header"], header'); return h ? { text: h.innerText.slice(0, 100), btns: [...h.querySelectorAll('button,a')].map(x => (x.getAttribute('aria-label') || x.innerText || '?').trim().slice(0, 30)) } : null; });
        const share = p.locator('button[aria-label*="оделит"], button[aria-label*="оступ к чату"], button[aria-label*="идимост"]').first(); if (await share.count()) { await share.click(); await p.waitForTimeout(600); await S('24-share'); await p.keyboard.press('Escape'); await p.waitForTimeout(300); }
        const title = p.locator('[id^="dashboard-panel"] [data-slot="header"] button').first(); await title.click(); await p.waitForTimeout(500); await S('25-title-menu'); await p.keyboard.press('Escape'); await p.waitForTimeout(300); });
      await step('sidebar', async () => {
        if (vp !== 'd') { await p.locator('[data-slot="header"] button, header button').first().click(); await p.waitForTimeout(700); await S('15-sidebar-open'); }
        data[k + '-side'] = await p.evaluate(() => [...document.querySelectorAll('a[href*="/chat/"]')].map(a => ({ t: a.innerText.trim().slice(0, 30), vis: a.getBoundingClientRect().width | 0, cur: a.getAttribute('aria-current'), bg: getComputedStyle(a).backgroundColor })).concat([...document.querySelectorAll('a[href="/"]')].map(a => ({ t: 'ROOT ' + a.innerText.trim().slice(0, 20), cur: a.getAttribute('aria-current'), bg: getComputedStyle(a).backgroundColor, act: a.getAttribute('data-active') }))));
        const item = p.locator('a[href*="/chat/"]:visible').first(); await item.hover(); await p.waitForTimeout(400); await S('16-sidebar-hover', vp === 'd' ? { clip: { x: 0, y: 0, width: 480, height: 420 } } : {});
        await p.locator('[aria-label="Действия с чатом"]:visible').first().click({ force: true }); await p.waitForTimeout(500); await S('17-chat-actions', vp === 'd' ? { clip: { x: 0, y: 0, width: 480, height: 420 } } : {});
        await p.getByRole('menuitem', { name: 'Переименовать' }).click(); await p.waitForTimeout(700); await S('18-rename-modal');
        data[k + '-rename'] = await p.evaluate(() => { const d = document.querySelector('[role=dialog]'); const r = e => { const q = e.getBoundingClientRect(); return { x: q.x | 0, y: q.y | 0, w: q.width | 0, h: q.height | 0 }; }; return { r: r(d), els: [...d.querySelectorAll('h2,label,input,button,p')].map(e => ({ tag: e.tagName, t: (e.innerText || e.getAttribute('aria-label') || '').slice(0, 24), r: r(e), bg: getComputedStyle(e).backgroundColor })) }; });
        await p.keyboard.press('Escape'); await p.waitForTimeout(500);
        if (vp !== 'd' && !(await item.isVisible().catch(() => false))) { await p.locator('[data-slot="header"] button, header button').first().click(); await p.waitForTimeout(600); }
        await p.locator('a[href*="/chat/"]:visible').first().hover(); await p.locator('[aria-label="Действия с чатом"]:visible').first().click({ force: true }); await p.waitForTimeout(400);
        await p.getByRole('menuitem', { name: 'Удалить' }).click(); await p.waitForTimeout(700); await S('19-delete-modal');
        data[k + '-delete'] = await p.evaluate(() => { const d = document.querySelector('[role=dialog],[role=alertdialog]'); const r = e => { const q = e.getBoundingClientRect(); return { x: q.x | 0, y: q.y | 0, w: q.width | 0, h: q.height | 0 }; }; return { r: r(d), els: [...d.querySelectorAll('h2,label,input,button,p')].map(e => ({ tag: e.tagName, t: (e.innerText || e.getAttribute('aria-label') || '').slice(0, 24), r: r(e), bg: getComputedStyle(e).backgroundColor })) }; });
        await p.keyboard.press('Escape'); await p.waitForTimeout(400); });
      await step('search', async () => { if (vp === 'd') { await p.locator('[id^="dashboard-sidebar"] :text-is("Поиск")').first().click(); await p.waitForTimeout(700); await S('20-search'); await p.keyboard.type('обзор'); await p.waitForTimeout(600); await S('21-search-query'); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
        await p.locator('[id^="dashboard-sidebar"] button').first().click(); await p.waitForTimeout(600); await S('26-sidebar-collapsed'); } });
      await c.close();
    }
  }
  fs.writeFileSync(__dirname + `/../data/chatlocal2${only ? '-' + only : ''}.json`, JSON.stringify(data, null, 1));
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
