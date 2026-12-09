const { open, rect, chromium } = require('./lib'); const fs = require('fs');
const dlg = page => page.evaluate(() => [...document.querySelectorAll('[role=dialog]')].filter(e => e.getBoundingClientRect().width > 0).map(d => { const r = d.getBoundingClientRect(); const vw = innerWidth, vh = innerHeight; const inner = [...d.querySelectorAll('button,input,textarea,[role=combobox]')].map(e => { const q = e.getBoundingClientRect(); return { t: (e.innerText || e.getAttribute('aria-label') || e.getAttribute('placeholder') || e.tagName).trim().slice(0, 22), l: Math.round(q.left), r: Math.round(q.right), t_: Math.round(q.top), b: Math.round(q.bottom), w: Math.round(q.width), h: Math.round(q.height) }; }).filter(q => q.w > 0);
  return { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom), vw, vh, offLeft: Math.max(0, Math.round(-r.left)), offRight: Math.max(0, Math.round(r.right - vw)), offBottom: Math.max(0, Math.round(r.bottom - vh)), offTop: Math.max(0, Math.round(-r.top)), sh: d.scrollHeight, ch: d.clientHeight, ovY: getComputedStyle(d).overflowY, hasSubmit: inner.some(i => /Готово|Сохранить|Создать/.test(i.t)), innerBeyond: inner.filter(i => i.r > vw || i.l < 0 || i.b > vh || i.t_ < 0).map(i => i.t + ':' + i.l + '-' + i.r + '/' + i.t_ + '-' + i.b), small: inner.filter(i => i.w < 40 || i.h < 40).length + '/' + inner.length, text: d.innerText.replace(/\s+/g, ' ').slice(0, 70) }; }));
(async () => { const b = await chromium.launch(); const out = {};
  for (const [vw, vh] of [[390, 844], [320, 640]]) for (const view of ['month', 'week', 'day']) {
    const k = `cal_${view}_${vw}`; const o = out[k] = {};
    let { ctx, page } = await open(b, 'calendar', `/${view}/2026-12-08`, vw, vh);
    const chips = await page.evaluate(() => [...document.querySelectorAll('button,[role=button]')].filter(e => /Планёрка|Тренировка|План монтажа|Проработка|Встреча|Обед|Пробежка/.test(e.innerText) && e.getBoundingClientRect().width > 0).map(e => { const r = e.getBoundingClientRect(); const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: Math.round(r.width), h: Math.round(r.height), t: e.innerText.trim().slice(0, 20), topEl: top ? (top === e || e.contains(top) ? 'self' : top.tagName + '.' + (top.className || '').toString().slice(0, 50)) : null }; }).filter(c => c.y > 150 && c.y < innerHeight - 20));
    o.nChips = chips.length; o.chipSizes = [...new Set(chips.map(c => c.w + 'x' + c.h))].slice(0, 4); o.topEl = [...new Set(chips.map(c => c.topEl))].slice(0, 3);
    o.events = [];
    for (const c of [chips[0], chips[Math.floor(chips.length / 2)], chips[chips.length - 1]].filter(Boolean)) {
      await page.touchscreen.tap(c.x, c.y); await page.waitForTimeout(600); const d = await dlg(page); o.events.push({ chip: c.t, at: Math.round(c.x) + ',' + Math.round(c.y), d });
      if (d.length) await page.screenshot({ path: `shots/claims/${k}_event_${o.events.length}.png` });
      await page.keyboard.press('Escape'); await page.waitForTimeout(300); if ((await dlg(page)).length) { await page.touchscreen.tap(vw - 5, 60); await page.waitForTimeout(300); }
    }
    // try edit: open first chip, find edit button
    if (chips[0]) { await page.touchscreen.tap(chips[0].x, chips[0].y); await page.waitForTimeout(500); const eb = page.locator('[role=dialog] button').filter({ hasText: /Изменить|Редакт/ }).first(); o.editBtn = await eb.count(); const names = await page.evaluate(() => [...document.querySelectorAll('[role=dialog] button')].map(e => (e.innerText || e.getAttribute('aria-label') || '?').trim().slice(0, 20))); o.dlgButtons = names.slice(0, 12);
      const ed = page.locator('[role=dialog] button[aria-label*="зменить"], [role=dialog] button[aria-label*="едакт"]').first(); if (await ed.count()) { await ed.click(); await page.waitForTimeout(600); o.editor = await dlg(page); await page.screenshot({ path: `shots/claims/${k}_editor.png` }); }
      await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await page.waitForTimeout(300); }
    // header controls
    o.header = await page.evaluate(() => [...document.querySelectorAll('header button, header a, main button')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.top < 120; }).map(e => { const r = e.getBoundingClientRect(); return (e.innerText || e.getAttribute('aria-label') || '?').trim().slice(0, 14) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height); }).slice(0, 14));
    await page.screenshot({ path: `shots/claims/${k}_page.png` });
    await ctx.close();
  }
  fs.writeFileSync('claims2.json', JSON.stringify(out, null, 1)); for (const k in out) console.log(k, JSON.stringify(out[k]).slice(0, 1500)); await b.close(); })();
