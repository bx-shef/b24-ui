// Локальная сборка chat / chat-vue с подставным провайдером (scripts/fake-provider.mjs). Снимки помечены L-.
const { launch, ctx, themeInfo, shot } = require('./lib');
const fs = require('fs');
const apps = { chatvue: 'http://127.0.0.1:4641', chat: 'http://127.0.0.1:4643' };
const only = process.argv[2];
const step = async (name, fn) => { try { await fn(); } catch (e) { console.log('STEP FAIL', name, e.message.split('\n')[0]); } };
(async () => {
  const b = await launch(); const data = {};
  for (const [app, base] of Object.entries(apps)) { if (only && only !== app) continue;
    for (const [vp, theme] of [['d', 'light'], ['d', 'dark'], ['m', 'light'], ['m', 'dark'], ['s', 'dark'], ['t', 'light']]) {
      const c = await ctx(b, vp, theme); const p = await c.newPage(); const k = `L-${app}-${vp}-${theme}`;
      const S = (n, o = {}) => p.screenshot({ path: shot(`${k}-${n}.png`), ...o });
      p.on('console', m => m.type() === 'error' && console.log(k, 'console:', m.text().slice(0, 150)));
      await p.goto(base + '/', { waitUntil: 'load' }); await p.waitForTimeout(1500);
      data[k] = { theme: await themeInfo(p) };
      await S('00-empty');
      await step('access', async () => {
        const key = p.locator('button[aria-label="Доступ к модели"], button[aria-label="Настройки подключения к модели"]').first();
        await key.click(); await p.waitForTimeout(600); await S('01-access-modal');
        if (app === 'chatvue') { // ошибка кода
          await p.locator('input[type=password]').fill('wrong'); await p.keyboard.press('Enter'); await p.waitForTimeout(800); await S('02-access-wrong');
        }
        await p.locator('input[type=password]').fill('local-demo'); await p.keyboard.press('Enter'); await p.waitForTimeout(800);
        if (await p.getByRole('dialog').count()) { await p.getByRole('button', { name: 'Готово' }).click().catch(() => {}); await p.waitForTimeout(400); }
      });
      const ta = p.locator('textarea').first();
      const send = async (t, wait = 2500) => { await ta.fill(t); await p.waitForTimeout(150); await p.keyboard.press('Enter'); await p.waitForTimeout(wait); };
      await step('typed', async () => { await ta.fill('Для чего нужен Bitrix24 UI?'); await p.waitForTimeout(300); await S('03-typed'); });
      await step('answer', async () => { await send('Для чего нужен Bitrix24 UI?', 5000); await S('04-answer'); await S('04-answer-full', { fullPage: true });
        data[k].conv = await p.evaluate(() => {
          const r = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.x | 0, y: b.y | 0, w: b.width | 0, h: b.height | 0 }; };
          const cs = (e, ps) => { if (!e) return null; const s = getComputedStyle(e); const o = {}; ps.forEach(q => o[q] = s[q]); return o; };
          const arts = [...document.querySelectorAll('article')];
          return { arts: arts.map(a => ({ cls: a.className.slice(0, 120), r: r(a), content: (() => { const c = a.querySelector('[data-slot="content"]'); return { r: r(c), s: cs(c, ['backgroundColor', 'color', 'paddingTop', 'paddingLeft', 'paddingRight', 'paddingBottom', 'borderRadius', 'fontSize', 'lineHeight', 'boxShadow', 'borderTopColor', 'borderTopWidth']) }; })(), p: cs(a.querySelector('p'), ['fontSize', 'lineHeight', 'color', 'marginTop', 'marginBottom']), pre: (() => { const e = a.querySelector('pre'); return e && { r: r(e), s: cs(e, ['backgroundColor', 'fontSize', 'lineHeight', 'paddingTop', 'paddingLeft', 'borderRadius', 'borderTopColor', 'borderTopWidth', 'fontFamily']) }; })(), table: (() => { const e = a.querySelector('table'); return e && { r: r(e), th: cs(e.querySelector('th'), ['fontSize', 'paddingTop', 'paddingLeft', 'backgroundColor', 'borderBottomColor', 'borderBottomWidth', 'color', 'fontWeight']), td: cs(e.querySelector('td'), ['fontSize', 'paddingTop', 'paddingLeft', 'borderBottomColor', 'borderBottomWidth', 'color']) }; })(), code: cs(a.querySelector('p code, li code, blockquote code'), ['fontSize', 'backgroundColor', 'color', 'paddingLeft', 'borderRadius']) })),
            prompt: (() => { const t = document.querySelector('textarea'); const root = t.closest('form') || t.closest('[data-slot="root"]'); return { r: r(root), s: cs(root, ['backgroundColor', 'borderTopColor', 'borderTopWidth', 'borderRadius', 'boxShadow', 'paddingTop', 'paddingLeft']), ta: cs(t, ['fontSize', 'lineHeight', 'color']), btns: [...root.querySelectorAll('button')].map(b => ({ a: b.getAttribute('aria-label') || b.innerText, r: r(b), bg: getComputedStyle(b).backgroundColor })) }; })(),
            panelBg: cs(document.querySelector('[id^="dashboard-panel"]') || document.querySelector('main'), ['backgroundColor']), bodyBg: getComputedStyle(document.body).backgroundColor,
            sidebar: (() => { const s = document.querySelector('[id^="dashboard-sidebar"]') || document.querySelector('aside'); return s && { r: r(s), bg: getComputedStyle(s).backgroundColor }; })() };
        });
      });
      await step('hover-actions', async () => { const a = p.locator('article').last(); await a.hover(); await p.waitForTimeout(400); await S('05-assistant-hover'); const u = p.locator('article').first(); await u.hover(); await p.waitForTimeout(400); await S('05-user-hover'); });
      await step('stream', async () => { await ta.fill('поток: расскажи ещё раз'); await p.keyboard.press('Enter'); await p.waitForTimeout(700); await S('06-submitted'); await p.waitForTimeout(2500); await S('07-streaming'); await p.waitForTimeout(600);
        // очередь / стоп
        await ta.fill('ещё вопрос в очередь'); await p.waitForTimeout(200); await S('08-streaming-typed');
        const stop = p.locator('button[aria-label*="станов"], button[aria-label*="Stop"]').first(); if (await stop.count()) { await stop.click(); await p.waitForTimeout(600); await S('09-stopped'); }
        await ta.fill(''); });
      await step('weather', async () => { await p.goto(base + '/', { waitUntil: 'load' }); await p.waitForTimeout(1200); const t2 = p.locator('textarea').first(); await t2.fill('Какая погода в Минске?'); await p.keyboard.press('Enter'); await p.waitForTimeout(1900); await S('10-weather-pending'); await p.waitForTimeout(3500); await S('11-weather-done'); });
      await step('chart', async () => { const t2 = p.locator('textarea').first(); await t2.fill('Построй график продаж'); await p.keyboard.press('Enter'); await p.waitForTimeout(1900); await S('12-chart-pending'); await p.waitForTimeout(4000); await S('13-chart-done'); });
      await step('error', async () => { const t2 = p.locator('textarea').first(); await t2.fill('вызови ошибку провайдера'); await p.keyboard.press('Enter'); await p.waitForTimeout(4000); await S('14-error');
        data[k].errorText = await p.evaluate(() => [...document.querySelectorAll('[role=alert],[data-slot="error"],li[role=status],[class*=toast]')].map(e => e.innerText).join(' | ').slice(0, 400)); });
      await step('sidebar', async () => {
        if (vp !== 'd' && vp !== 't') { const burger = p.locator('button[aria-label*="еню"], button[aria-label*="панел"], button[aria-label*="idebar"]').first(); await burger.click(); await p.waitForTimeout(600); await S('15-sidebar-open'); }
        else await S('15-sidebar');
        const item = p.locator('a[href^="/chat/"]').first(); await item.hover(); await p.waitForTimeout(400); await S('16-sidebar-hover');
        await p.locator('[aria-label="Действия с чатом"]').first().click({ force: true }); await p.waitForTimeout(500); await S('17-chat-actions');
        await p.getByRole('menuitem', { name: 'Переименовать' }).click(); await p.waitForTimeout(600); await S('18-rename-modal');
        await p.keyboard.press('Escape'); await p.waitForTimeout(400);
        if (vp !== 'd' && vp !== 't' && !(await item.isVisible())) { await p.locator('button[aria-label*="еню"], button[aria-label*="панел"], button[aria-label*="idebar"]').first().click(); await p.waitForTimeout(500); }
        await item.hover(); await p.locator('[aria-label="Действия с чатом"]').first().click({ force: true }); await p.waitForTimeout(400);
        await p.getByRole('menuitem', { name: 'Удалить' }).click(); await p.waitForTimeout(600); await S('19-delete-modal'); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
      });
      await step('search', async () => { await p.keyboard.press('Escape'); if (vp === 'd') { await p.getByText('Поиск', { exact: true }).first().click(); await p.waitForTimeout(600); await S('20-search'); await p.keyboard.type('обзор'); await p.waitForTimeout(500); await S('21-search-query'); await p.keyboard.press('Escape'); } });
      await step('promptmenu', async () => { await p.keyboard.press('Escape'); await p.waitForTimeout(300); const plus = p.locator('form button, [data-slot="footer"] button').first(); await plus.click(); await p.waitForTimeout(500); await S('22-prompt-menu'); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
        await p.locator('button[role=combobox]').first().click(); await p.waitForTimeout(500); await S('23-model-select'); await p.keyboard.press('Escape'); });
      await step('navbar', async () => { await p.waitForTimeout(300); if (vp === 'd') { const share = p.locator('button[aria-label*="оделит"], button:has-text("Поделиться")').first(); if (await share.count()) { await share.click(); await p.waitForTimeout(600); await S('24-share'); await p.keyboard.press('Escape'); } } });
      await c.close();
    }
  }
  fs.writeFileSync(__dirname + `/../data/chatlocal${only ? '-' + only : ''}.json`, JSON.stringify(data, null, 1));
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
