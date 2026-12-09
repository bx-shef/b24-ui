// Production chat / chat-vue без кода доступа. Авторизация не обходится.
const { launch, ctx, themeInfo, shot } = require('./lib');
const fs = require('fs');
const apps = { chat: 'https://chat.templates.bx-shef.by', chatvue: 'https://chat-vue.templates.bx-shef.by' };
const step = async (k, name, fn) => { try { await fn(); } catch (e) { console.log(k, 'STEP FAIL', name, e.message.split('\n')[0]); } };
(async () => {
  const b = await launch(); const data = {};
  for (const [app, base] of Object.entries(apps)) for (const [vp, theme, doSend] of [['d', 'light', true], ['d', 'dark', false], ['m', 'dark', true], ['m', 'light', false], ['s', 'light', false], ['t', 'dark', false]]) {
    const c = await ctx(b, vp, theme); const p = await c.newPage(); p.setDefaultTimeout(6000); const k = `P-${app}-${vp}-${theme}`;
    const S = (n, o = {}) => p.screenshot({ path: shot(`${k}-${n}.png`), ...o });
    await p.goto(base + '/', { waitUntil: 'load' }); await p.waitForTimeout(2500);
    data[k] = { theme: await themeInfo(p) };
    await S('00-empty');
    data[k].m = await p.evaluate(() => {
      const r = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) }; };
      const cs = (e, ps) => { if (!e) return null; const s = getComputedStyle(e); const o = {}; ps.forEach(q => o[q] = s[q]); return o; };
      const h1 = document.querySelector('h1'); const ta = document.querySelector('textarea'); const form = ta.closest('form') || ta.closest('[data-slot="root"]');
      const chips = [...h1.parentElement.querySelectorAll(':scope > div:last-child button')];
      const side = document.querySelector('[id^="dashboard-sidebar"]');
      const panelWrap = [...document.querySelectorAll('div')].find(d => /ring-default/.test(d.className) && /rounded-lg/.test(d.className));
      return { h1: { r: r(h1), s: cs(h1, ['fontSize', 'lineHeight', 'fontWeight', 'color']) }, container: { r: r(h1.parentElement), s: cs(h1.parentElement, ['gap', 'paddingLeft', 'paddingRight', 'maxWidth']) },
        form: { r: r(form), s: cs(form, ['backgroundColor', 'borderTopColor', 'borderTopWidth', 'borderRadius', 'boxShadow', 'paddingTop', 'paddingBottom', 'paddingLeft', 'outlineColor']) }, ta: { r: r(ta), s: cs(ta, ['fontSize', 'lineHeight', 'color', 'paddingLeft', 'paddingTop']), ph: getComputedStyle(ta, '::placeholder').color },
        formBtns: [...form.querySelectorAll('button')].map(x => ({ a: x.getAttribute('aria-label') || x.innerText.trim(), r: r(x), bg: getComputedStyle(x).backgroundColor, c: getComputedStyle(x).color, bw: getComputedStyle(x).borderTopWidth, bc: getComputedStyle(x).borderTopColor })),
        chips: chips.map(x => ({ t: x.innerText.trim(), r: r(x), s: cs(x, ['fontSize', 'height', 'color', 'backgroundColor', 'borderRadius', 'boxShadow', 'borderTopColor', 'borderTopWidth']) })).slice(0, 8),
        side: side && { r: r(side), bg: getComputedStyle(side).backgroundColor, items: [...side.querySelectorAll('a,button')].slice(0, 6).map(x => ({ t: (x.innerText || x.getAttribute('aria-label') || '').trim().slice(0, 20), r: r(x), bg: getComputedStyle(x).backgroundColor, c: getComputedStyle(x).color, fs: getComputedStyle(x).fontSize })) },
        panel: panelWrap && { r: r(panelWrap), s: cs(panelWrap, ['backgroundColor', 'boxShadow', 'borderRadius', 'marginTop', 'marginLeft', 'marginRight']) }, bodyBg: getComputedStyle(document.body).backgroundColor, docW: document.documentElement.scrollWidth, winW: innerWidth };
    });
    await step(k, 'access', async () => { const key = p.locator('button[aria-label="Доступ к модели"], button[aria-label="Настройки подключения к модели"]').first(); await key.click(); await p.waitForTimeout(700); await S('01-access-modal');
      data[k].modal = await p.evaluate(() => { const d = document.querySelector('[role=dialog]'); const r = e => { const b = e.getBoundingClientRect(); return { x: b.x | 0, y: b.y | 0, w: b.width | 0, h: b.height | 0 }; }; return { r: r(d), text: d.innerText.slice(0, 200), els: [...d.querySelectorAll('h2,label,input,button,p')].map(e => ({ tag: e.tagName, t: (e.innerText || e.getAttribute('aria-label') || '').slice(0, 30), r: r(e), fs: getComputedStyle(e).fontSize, fw: getComputedStyle(e).fontWeight })) }; });
      if (await p.locator('[role=dialog] input').count()) { await p.locator('[role=dialog] input').focus(); await p.waitForTimeout(200); await S('01b-access-focus'); }
      await p.keyboard.press('Escape'); await p.waitForTimeout(500); });
    const ta = p.locator('textarea').first();
    await step(k, 'focus', async () => { await ta.click(); await p.waitForTimeout(300); await S('02-prompt-focus'); await ta.fill('Проверка отправки без кода доступа'); await p.waitForTimeout(300); await S('03-typed'); });
    await step(k, 'promptmenu', async () => { const plus = p.locator('textarea').locator('xpath=ancestor::form[1]|ancestor::*[@data-slot="root"][1]').first().locator('button').first(); await plus.click(); await p.waitForTimeout(500); await S('04-prompt-menu'); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
      await p.locator('button[role=combobox]').first().click(); await p.waitForTimeout(500); await S('05-model-select'); await p.keyboard.press('Escape'); await p.waitForTimeout(300); });
    if (doSend) await step(k, 'send', async () => { await ta.click(); await p.keyboard.press('Enter'); await p.waitForTimeout(1200); await S('06-send-1s'); await p.waitForTimeout(5000); await S('07-send-6s'); data[k].afterSend = { url: p.url(), dialog: await p.locator('[role=dialog]').count(), alerts: await p.evaluate(() => [...document.querySelectorAll('[role=alert],[role=status],[data-slot="error"]')].map(e => e.innerText.trim()).filter(Boolean).join(' | ').slice(0, 300)) };
      if (await p.locator('[role=dialog]').count()) { await p.keyboard.press('Escape'); await p.waitForTimeout(400); await S('08-after-close'); } });
    await step(k, 'sidebar', async () => {
      if (vp === 'd') { await p.locator('[id^="dashboard-sidebar"] button').first().click(); await p.waitForTimeout(600); await S('09-sidebar-collapsed'); await p.locator('[id^="dashboard-sidebar"] button').first().click(); await p.waitForTimeout(400);
        await p.locator('[id^="dashboard-sidebar"] a, [id^="dashboard-sidebar"] button').filter({ hasText: 'Поиск' }).first().hover(); await p.waitForTimeout(300); await S('10-sidebar-hover');
        await p.locator('[id^="dashboard-sidebar"] a, [id^="dashboard-sidebar"] button').filter({ hasText: 'Поиск' }).first().click(); await p.waitForTimeout(700); await S('11-search'); await p.keyboard.type('абв'); await p.waitForTimeout(600); await S('12-search-none'); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
        await p.getByRole('button', { name: 'О шаблоне' }).click(); await p.waitForTimeout(500); await S('13-about'); await p.keyboard.press('Escape');
      } else { await p.locator('header button, [data-slot="header"] button').first().click(); await p.waitForTimeout(700); await S('09-sidebar-open'); }
    });
    await c.close();
  }
  fs.writeFileSync(__dirname + '/../data/chatprod.json', JSON.stringify(data, null, 1));
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
