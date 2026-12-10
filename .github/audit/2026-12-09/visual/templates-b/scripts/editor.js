const { launch, ctx, themeInfo, shot } = require('./lib');
const fs = require('fs');
const base = 'https://editor.templates.bx-shef.by/';
const step = async (k, name, fn) => { try { await fn(); } catch (e) { console.log(k, 'STEP FAIL', name, e.message.split('\n')[0]); } };
(async () => {
  const b = await launch(); const data = {};
  for (const [vp, theme] of [['d', 'light'], ['d', 'dark'], ['t', 'light'], ['m', 'light'], ['m', 'dark'], ['s', 'dark']]) {
    const c = await ctx(b, vp, theme); const p = await c.newPage(); const k = `E-${vp}-${theme}`;
    const S = (n, o = {}) => p.screenshot({ path: shot(`${k}-${n}.png`), ...o });
    await p.goto(base, { waitUntil: 'load' }); await p.waitForTimeout(3000);
    data[k] = { theme: await themeInfo(p) };
    await S('00-top'); await S('00-full', { fullPage: true });
    data[k].m = await p.evaluate(() => {
      const r = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y + scrollY), w: Math.round(b.width), h: Math.round(b.height) }; };
      const cs = (e, ps) => { if (!e) return null; const s = getComputedStyle(e); const o = {}; ps.forEach(q => o[q] = s[q]); return o; };
      const T = ['fontSize', 'lineHeight', 'fontWeight', 'color', 'marginTop', 'marginBottom', 'fontFamily'];
      const pm = document.querySelector('.tiptap'); const q = s => pm.querySelector(s);
      return { pm: { r: r(pm), s: cs(pm, ['paddingTop', 'paddingLeft', 'maxWidth', 'backgroundColor']) }, bodyBg: getComputedStyle(document.body).backgroundColor, bodyFont: getComputedStyle(document.body).fontFamily,
        h1: { r: r(q('h1')), t: cs(q('h1'), T) }, h2: { r: r(q('h2')), t: cs(q('h2'), T) }, h3: { r: r(q('h3')), t: cs(q('h3'), T) }, p: { r: r(q('p')), t: cs(q('p'), T) },
        pre: { r: r(q('pre')), t: cs(q('pre'), [...T, 'backgroundColor', 'paddingTop', 'paddingLeft', 'borderTopColor', 'borderTopWidth', 'borderRadius']) }, code: cs(q('p code'), [...T, 'backgroundColor', 'borderTopColor', 'borderTopWidth', 'borderTopStyle', 'paddingLeft']),
        table: { r: r(q('table')), s: cs(q('table'), ['borderCollapse', 'width', 'marginTop']), th: cs(q('th'), [...T, 'paddingTop', 'paddingLeft', 'borderTopWidth', 'borderBottomWidth', 'backgroundColor', 'textAlign']), td: cs(q('td'), [...T, 'paddingTop', 'paddingLeft', 'borderTopWidth', 'borderBottomWidth']), cells: [...pm.querySelectorAll('tr:nth-child(3) td')].map(r) },
        task: (() => { const ul = q('ul[data-type="taskList"]'); const li = ul?.querySelector('li'); return { ul: cs(ul, ['listStyleType', 'paddingLeft']), li: { r: r(li), s: cs(li, ['display', 'listStyleType']) }, label: r(li?.querySelector('label')), div: r(li?.querySelector('div')), input: { r: r(li?.querySelector('input')), s: cs(li?.querySelector('input'), ['appearance', 'width', 'accentColor']) } }; })(),
        blockquote: cs(q('blockquote'), [...T, 'borderLeftColor', 'borderLeftWidth', 'fontStyle', 'paddingLeft']),
        header: (() => { const h = document.querySelector('header') || document.querySelector('[data-slot="header"]'); return { r: r(h), bg: h && getComputedStyle(h).backgroundColor, btns: [...(h?.querySelectorAll('button,a') || [])].map(x => ({ a: (x.getAttribute('aria-label') || x.innerText || '').trim().slice(0, 24), r: r(x), dis: x.disabled, c: getComputedStyle(x).color, op: getComputedStyle(x).opacity })) }; })(),
        docW: document.documentElement.scrollWidth, winW: innerWidth };
    });
    // выделение текста → всплывающая панель
    await step(k, 'bubble', async () => {
      const para = p.locator('.tiptap p').first(); await para.scrollIntoViewIfNeeded();
      const box = await para.boundingBox();
      await p.mouse.move(box.x + 5, box.y + 12); await p.mouse.down(); await p.mouse.move(box.x + Math.min(260, box.width - 10), box.y + 12, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(900);
      await S('01-bubble');
      data[k].bubble = await p.evaluate(() => { const tb = [...document.querySelectorAll('[role=toolbar]')].filter(e => e.getBoundingClientRect().width > 0).map(e => { const b = e.getBoundingClientRect(); return { r: { x: b.x | 0, y: b.y | 0, w: b.width | 0, h: b.height | 0 }, bg: getComputedStyle(e).backgroundColor, sh: getComputedStyle(e).boxShadow.slice(0, 80), items: [...e.querySelectorAll('button,[role=separator]')].map(x => { const q = x.getBoundingClientRect(); return { a: x.getAttribute('role') === 'separator' ? '|' : (x.getAttribute('aria-label') || x.innerText || x.title || '?').trim().slice(0, 20), x: q.x | 0, w: q.width | 0, h: q.height | 0 }; }) }; }); return tb; });
      const tb = p.locator('[role=toolbar]').last();
      await tb.locator('button', { hasText: 'Улучшить' }).click(); await p.waitForTimeout(500); await S('02-bubble-ai-menu'); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
      await tb.locator('button', { hasText: 'Преобразовать' }).click(); await p.waitForTimeout(500); await S('03-bubble-transform-menu'); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
      const bold = tb.locator('button').nth(2); await bold.hover(); await p.waitForTimeout(900); await S('04-bubble-tooltip');
      await bold.click(); await p.waitForTimeout(300); await S('05-bubble-bold-active');
      await bold.click();
    });
    await step(k, 'link', async () => {
      const tb = p.locator('[role=toolbar]').last(); const n = await tb.locator('button').count();
      await tb.locator('button').nth(n - 2).click(); await p.waitForTimeout(600); await S('06-link-popover');
      await p.keyboard.type('https://b24-ui.bx-shef.by'); await p.waitForTimeout(300); await S('07-link-filled');
      data[k].link = await p.evaluate(() => { const i = document.querySelector('input[name=url]'); const pop = i.closest('[data-slot="content"]') || i.closest('[role=dialog]'); const r = e => { const b = e.getBoundingClientRect(); return { x: b.x | 0, y: b.y | 0, w: b.width | 0, h: b.height | 0 }; }; return { pop: pop && r(pop), input: r(i), btns: [...(pop || document).querySelectorAll('button[title]')].map(x => ({ t: x.title, r: r(x), bg: getComputedStyle(x).backgroundColor })) }; });
      await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    });
    await step(k, 'slash', async () => {
      const last = p.locator('.tiptap > p').last(); await last.scrollIntoViewIfNeeded(); await last.click(); await p.keyboard.press('End'); await p.keyboard.press('Enter'); await p.waitForTimeout(300); await S('08-empty-line');
      await p.keyboard.type('/'); await p.waitForTimeout(800); await S('09-slash-menu');
      data[k].slash = await p.evaluate(() => { const m = [...document.querySelectorAll('[role=listbox],[role=menu]')].find(e => e.getBoundingClientRect().height > 0); if (!m) return null; const b = m.getBoundingClientRect(); return { r: { x: b.x | 0, y: b.y | 0, w: b.width | 0, h: b.height | 0 }, items: [...m.querySelectorAll('[role=option],[role=menuitem]')].length, vh: innerHeight }; });
      await p.keyboard.type('таб'); await p.waitForTimeout(500); await S('10-slash-filter');
      await p.keyboard.press('Escape'); await p.keyboard.press('Backspace'); await p.keyboard.press('Backspace'); await p.keyboard.press('Backspace'); await p.keyboard.press('Backspace');
    });
    await step(k, 'handle', async () => {
      const h = p.locator('.tiptap h2').first(); await h.scrollIntoViewIfNeeded(); await p.waitForTimeout(300); const box = await h.boundingBox();
      await p.mouse.move(box.x + 40, box.y + box.height / 2, { steps: 4 }); await p.waitForTimeout(700); await S('11-drag-handle');
      data[k].handle = await p.evaluate(() => [...document.querySelectorAll('button')].filter(b => /handle|cursor-grab/.test(b.className) || b.closest('[data-slot="handle"],.drag-handle')).map(b => { const q = b.getBoundingClientRect(); return { x: q.x | 0, y: q.y | 0, w: q.width | 0, h: q.height | 0, vis: getComputedStyle(b).opacity }; }));
      const btns = p.locator('.drag-handle button, [data-drag-handle] button'); const cnt = await btns.count(); data[k].handleCount = cnt;
      if (cnt >= 2) { await btns.nth(1).click(); await p.waitForTimeout(600); await S('12-handle-menu'); const tr = p.getByRole('menuitem', { name: 'Преобразовать' }); if (await tr.count()) { await tr.hover(); await p.waitForTimeout(600); await S('13-handle-submenu'); } await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); }
    });
    await step(k, 'table', async () => {
      const cell = p.locator('.tiptap td').first(); await cell.scrollIntoViewIfNeeded(); const a = await cell.boundingBox(); const c2 = await p.locator('.tiptap td').nth(1).boundingBox();
      await p.mouse.move(a.x + 5, a.y + 8); await p.mouse.down(); await p.mouse.move(c2.x + 10, c2.y + 8, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(800); await S('14-table-toolbar');
    });
    await step(k, 'image', async () => {
      const img = p.locator('.tiptap img').first(); await img.scrollIntoViewIfNeeded(); await img.click(); await p.waitForTimeout(800); await S('15-image-toolbar');
      const up = p.locator('.tiptap [data-slot="base"], .tiptap [role=button]').first(); 
      const dz = p.getByText('Загрузите изображение').first(); await dz.scrollIntoViewIfNeeded(); await dz.hover(); await p.waitForTimeout(400); await S('16-upload-hover');
    });
    await step(k, 'empty', async () => {
      await p.locator('.tiptap').click(); await p.keyboard.press('Control+a'); await p.keyboard.press('Delete'); await p.waitForTimeout(600); await p.evaluate(() => scrollTo(0, 0)); await p.mouse.move(5, 500); await p.waitForTimeout(300); await S('17-empty-doc');
      await p.keyboard.type('@'); await p.waitForTimeout(700); await S('18-mention'); await p.keyboard.press('Escape'); await p.keyboard.press('Backspace');
      await p.keyboard.type(':sm'); await p.waitForTimeout(700); await S('19-emoji'); await p.keyboard.press('Escape');
      const add = p.locator('header button', { hasText: 'Добавить' }).first(); if (await add.count()) { await p.keyboard.press('Control+a'); await p.keyboard.press('Delete'); await add.click(); await p.waitForTimeout(600); await S('20-header-add-image'); }
    });
    await c.close();
  }
  { // совместная комната без сервера
    const c = await ctx(b, 'd', 'light'); const p = await c.newPage(); await p.goto(base + '?room=audit-view', { waitUntil: 'load' }); await p.waitForTimeout(4000); await p.screenshot({ path: shot('E-d-light-21-room.png') }); data.room = (await p.locator('body').innerText()).slice(0, 300); await c.close(); }
  fs.writeFileSync(__dirname + '/../data/editor.json', JSON.stringify(data, null, 1));
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
