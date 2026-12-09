// Второй проход Editor: крупные планы панели, меню, ручки; замер цвета иконок. dsf 2.
const { launch, ctx, shot } = require('./lib');
const fs = require('fs');
const base = 'https://editor.templates.bx-shef.by/';
(async () => {
  const b = await launch(); const data = {};
  for (const [vp, theme] of [['d', 'light'], ['d', 'dark'], ['m', 'light']]) {
    const c = await ctx(b, vp, theme, 2); const p = await c.newPage(); p.setDefaultTimeout(6000); const k = `E2-${vp}-${theme}`;
    const S = (n, o = {}) => p.screenshot({ path: shot(`${k}-${n}.png`), ...o });
    const step = async (name, fn) => { try { await fn(); } catch (e) { console.log(k, 'STEP FAIL', name, e.message.split('\n')[0]); await p.keyboard.press('Escape').catch(() => {}); } };
    await p.goto(base, { waitUntil: 'load' }); await p.waitForTimeout(3000);
    const W = vp === 'd' ? 1440 : 390;
    const select = async () => { const para = p.locator('.tiptap p').nth(2); await para.scrollIntoViewIfNeeded(); await p.waitForTimeout(300); const box = await para.boundingBox(); await p.mouse.move(box.x + 5, box.y + 12); await p.mouse.down(); await p.mouse.move(box.x + Math.min(200, box.width - 10), box.y + 12, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(900); return box; };
    await step('bubble', async () => {
      const box = await select();
      const clip = { x: 0, y: Math.max(0, box.y - 120), width: W, height: 300 };
      await S('01-bubble-zoom', { clip });
      data[k] = await p.evaluate(() => { const up = [...document.querySelectorAll('button')].find(b => b.innerText.trim() === 'Улучшить'); const tb = up.closest('[role=toolbar]') || up.parentElement.parentElement; const r = e => { const q = e.getBoundingClientRect(); return { x: Math.round(q.x), y: Math.round(q.y), w: Math.round(q.width), h: Math.round(q.height) }; };
        return { tb: r(tb), bg: getComputedStyle(tb).backgroundColor, border: getComputedStyle(tb).borderTopColor, shadow: getComputedStyle(tb).boxShadow.slice(0, 60), kids: [...tb.querySelectorAll('button, [data-slot="separator"], [role=separator]')].map(x => ({ t: x.tagName === 'BUTTON' ? (x.innerText.trim() || x.getAttribute('aria-label') || 'icon') : '|', r: r(x), c: getComputedStyle(x).color, icon: (() => { const s = x.querySelector('svg, span[class*="i-"], [class*=iconify]'); return s ? { w: Math.round(s.getBoundingClientRect().width), c: getComputedStyle(s).color } : null; })() })), sel: getComputedStyle(document.querySelector('.tiptap'), '::selection').backgroundColor }; });
      await p.locator('button:visible', { hasText: 'Улучшить' }).click(); await p.waitForTimeout(600); await S('02-ai-menu', { clip: { x: 0, y: Math.max(0, box.y - 120), width: W, height: 520 } }); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
      await select();
      const tr = p.locator('[role=toolbar] button:visible').nth(1); await tr.click(); await p.waitForTimeout(600); await S('03-transform-menu', { clip: { x: 0, y: Math.max(0, box.y - 120), width: W, height: 620 } });
      data[k + '-menuicons'] = await p.evaluate(() => { const m = document.querySelector('[role=menu]'); return m && [...m.querySelectorAll('[role=menuitem]')].slice(0, 6).map(i => { const s = i.querySelector('svg, span[class*="i-"], [class*=iconify]'); return { t: i.innerText.trim(), ic: s && getComputedStyle(s).color, iw: s && Math.round(s.getBoundingClientRect().width), tc: getComputedStyle(i).color, fs: getComputedStyle(i).fontSize }; }); });
      await p.keyboard.press('Escape'); await p.waitForTimeout(300);
      await select(); const bold = p.locator('[role=toolbar] button:visible').nth(2); await bold.hover(); await p.waitForTimeout(1000); await S('04-tooltip', { clip }); await bold.click(); await p.waitForTimeout(400); await p.mouse.move(10, 400); await p.waitForTimeout(300); await S('05-bold-active', { clip }); await bold.click();
    });
    await step('link', async () => { const box = await select(); const btns = p.locator('[role=toolbar] button:visible'); const n = await btns.count(); await btns.nth(n - 2).click(); await p.waitForTimeout(600); await p.keyboard.type('https://b24-ui.bx-shef.by'); await p.waitForTimeout(300); await S('07-link-zoom', { clip: { x: 0, y: Math.max(0, box.y - 120), width: W, height: 300 } }); await p.keyboard.press('Escape'); });
    await step('handle', async () => { const h = p.locator('.tiptap h2').first(); await h.scrollIntoViewIfNeeded(); await p.waitForTimeout(300); const box = await h.boundingBox(); await p.mouse.move(box.x + 40, box.y + box.height / 2, { steps: 4 }); await p.waitForTimeout(800);
      const drag = p.locator('button:visible').filter({ has: p.locator('[class*="drag"]') }).first();
      const cands = await p.evaluate((y) => [...document.querySelectorAll('button')].filter(b => { const q = b.getBoundingClientRect(); return q.width > 0 && Math.abs(q.y + q.height / 2 - y) < 30 && q.x < 330; }).map(b => { const q = b.getBoundingClientRect(); return { x: Math.round(q.x), y: Math.round(q.y), w: Math.round(q.width), h: Math.round(q.height), c: getComputedStyle(b).color }; }), box.y + box.height / 2);
      data[k + '-handle'] = { heading: box, cands };
      await S('11-handle-zoom', { clip: { x: 0, y: Math.max(0, box.y - 60), width: W, height: 160 } });
      if (cands.length >= 2) { await p.mouse.click(cands[1].x + cands[1].w / 2, cands[1].y + cands[1].h / 2); await p.waitForTimeout(700); await S('12-handle-menu', { clip: { x: 0, y: Math.max(0, box.y - 200), width: W, height: 520 } });
        data[k + '-handlemenu'] = await p.evaluate(() => [...document.querySelectorAll('[role=menu] [role=menuitem], [role=menu] [data-slot="label"]')].map(i => i.innerText.trim()));
        const tr = p.getByRole('menuitem', { name: 'Преобразовать' }); if (await tr.count()) { await tr.hover(); await p.waitForTimeout(700); await S('13-handle-submenu', { clip: { x: 0, y: Math.max(0, box.y - 200), width: W, height: 620 } }); } await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); } });
    await step('table', async () => { const cell = p.locator('.tiptap td').first(); await cell.scrollIntoViewIfNeeded(); await p.waitForTimeout(300); const a = await cell.boundingBox(); const c2 = await p.locator('.tiptap td').nth(1).boundingBox(); await p.mouse.move(a.x + 5, a.y + 8); await p.mouse.down(); await p.mouse.move(c2.x + 10, c2.y + 8, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(800); await S('14-table-zoom', { clip: { x: 0, y: Math.max(0, a.y - 320), width: W, height: 420 } }); });
    await step('image', async () => { const img = p.locator('.tiptap img').first(); await img.scrollIntoViewIfNeeded(); const bb = await img.boundingBox(); await p.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2); await p.waitForTimeout(800); await S('15-image-toolbar', { clip: { x: 0, y: Math.max(0, bb.y - 80), width: W, height: 300 } }); });
    await step('slash', async () => { const last = p.locator('.tiptap > p').last(); await last.scrollIntoViewIfNeeded(); await last.click(); await p.keyboard.press('End'); await p.keyboard.press('Enter'); await p.keyboard.type('/'); await p.waitForTimeout(800); await S('09-slash');
      data[k + '-slash'] = await p.evaluate(() => { const m = [...document.querySelectorAll('[role=listbox],[role=menu]')].find(e => e.getBoundingClientRect().height > 0); if (!m) return null; const q = m.getBoundingClientRect(); const it = [...m.querySelectorAll('[role=option],[role=menuitem]')]; const s = it[1]?.querySelector('svg, span[class*="i-"], [class*=iconify]'); return { r: { x: q.x | 0, y: q.y | 0, w: q.width | 0, h: q.height | 0 }, n: it.length, scrollH: m.scrollHeight, clientH: m.clientHeight, ic: s && getComputedStyle(s).color, tc: getComputedStyle(it[1]).color, fs: getComputedStyle(it[1]).fontSize, bg: getComputedStyle(m).backgroundColor }; }); await p.keyboard.press('Escape'); });
    if (vp === 'm') await step('header', async () => { await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(300); await S('00-header', { clip: { x: 0, y: 0, width: W, height: 120 } }); data[k + '-header'] = await p.evaluate(() => { const h = document.querySelector('header'); return [...h.querySelectorAll('button,a')].map(x => { const q = x.getBoundingClientRect(); return { a: (x.getAttribute('aria-label') || x.innerText || '').trim().slice(0, 20), x: Math.round(q.x), r: Math.round(q.right) }; }); }); });
    await c.close();
  }
  fs.writeFileSync(__dirname + '/../data/editor2.json', JSON.stringify(data, null, 1));
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
