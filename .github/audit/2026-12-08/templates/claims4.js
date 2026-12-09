const { open, rect, chromium } = require('./lib'); const fs = require('fs');
(async () => { const b = await chromium.launch(); const out = {}; const log = (k, v) => { out[k] = v; console.log(k, JSON.stringify(v).slice(0, 1500)); };
  for (const id of ['chat-vue', 'chat']) for (const [vw, vh] of [[320, 640], [390, 844], [1440, 900]]) {
    const { ctx, page } = await open(b, id, '/', vw, vh);
    const m = await page.evaluate(() => { const vw = innerWidth; const btns = [...document.querySelectorAll('button')].filter(e => /ring-1/.test(e.className) && e.getBoundingClientRect().width > 0); return { n: btns.length, items: btns.map(e => { const r = e.getBoundingClientRect(); const p = e.parentElement.getBoundingClientRect(); let c = e.parentElement; while (c && getComputedStyle(c).overflowX === 'visible') c = c.parentElement; const cr = c?.getBoundingClientRect(); return { t: e.innerText.trim().slice(0, 40), l: Math.round(r.left), r: Math.round(r.right), w: Math.round(r.width), h: Math.round(r.height), beyondVw: Math.max(0, Math.round(r.right - vw)), beyondClip: cr ? Math.max(0, Math.round(r.right - cr.right)) : null }; }), pageSW: document.documentElement.scrollWidth, scrollers: [...document.querySelectorAll('*')].filter(x => x.scrollWidth > x.clientWidth + 2 && getComputedStyle(x).overflowX !== 'visible' && x.getBoundingClientRect().width > 200).map(s => [s.scrollWidth, s.clientWidth, getComputedStyle(s).overflowX, (s.className || '').toString().slice(0, 50)]).slice(0, 3) }; });
    await page.screenshot({ path: `shots/claims/${id}_suggest_${vw}.png` }); log(`${id}_suggest_${vw}`, m);
    if (vw !== 320) { // send message
      const reqs = []; page.on('response', r => { const u = r.url(); if (/api|chat|completions|openai|anthropic/i.test(u) && r.request().method() !== 'GET') reqs.push(r.status() + ' ' + r.request().method() + ' ' + u.slice(0, 100)); });
      const ta = page.locator('textarea').first(); await ta.fill('Привет! Ответь одним словом: работает?'); await page.keyboard.press('Enter'); await page.waitForTimeout(12000);
      const s = await page.evaluate(() => ({ url: location.pathname, text: document.querySelector('main')?.innerText.replace(/\s+/g, ' ').slice(0, 500) || document.body.innerText.replace(/\s+/g, ' ').slice(-400), msgs: document.querySelectorAll('article,[data-role],[class*=message]').length }));
      await page.screenshot({ path: `shots/claims/${id}_sent_${vw}.png` }); log(`${id}_send_${vw}`, { ...s, reqs: reqs.slice(0, 6), cons: page.cons.slice(0, 3) });
    }
    await ctx.close();
  }
  // EDITOR
  for (const [vw, vh] of [[1440, 900], [390, 844], [320, 640]]) {
    const { ctx, page } = await open(b, 'editor', '/', vw, vh);
    const m = await page.evaluate(() => { const vw = innerWidth; const hdr = document.querySelector('header'); const all = [...hdr.querySelectorAll('button,a')].map(e => { const r = e.getBoundingClientRect(); let c = e.parentElement, clip = null; while (c && c !== hdr.parentElement) { const s = getComputedStyle(c); if (s.overflowX !== 'visible') { clip = c.getBoundingClientRect(); break; } c = c.parentElement; } const visible = r.width > 0 && r.left >= (clip ? clip.left - 1 : 0) && r.right <= (clip ? clip.right + 1 : vw + 1); return { t: (e.innerText || e.getAttribute('aria-label') || '?').trim().slice(0, 22), l: Math.round(r.left), r: Math.round(r.right), w: Math.round(r.width), h: Math.round(r.height), visible }; }).filter(x => x.w > 0);
      const sc = [...hdr.querySelectorAll('*')].filter(x => x.scrollWidth > x.clientWidth + 2 && getComputedStyle(x).overflowX !== 'visible').map(s => [s.scrollWidth, s.clientWidth, getComputedStyle(s).overflowX, (s.className || '').toString().slice(0, 70)]);
      return { headerH: Math.round(hdr.getBoundingClientRect().height), total: all.length, hidden: all.filter(a => !a.visible).map(a => a.t + '@' + a.l + '-' + a.r), visible: all.filter(a => a.visible).map(a => a.t + ' ' + a.w + 'x' + a.h), scrollers: sc, scrollbarVisible: null }; });
    await page.screenshot({ path: `shots/claims/editor_header_${vw}.png`, clip: { x: 0, y: 0, width: vw, height: Math.min(vh, 400) } });
    // toolbar(s) outside header
    m.toolbars = await page.evaluate(() => [...document.querySelectorAll('[role=toolbar]')].map(t => { const r = t.getBoundingClientRect(); return { l: Math.round(r.left), r: Math.round(r.right), top: Math.round(r.top), sw: t.scrollWidth, cw: t.clientWidth, ov: getComputedStyle(t).overflowX, n: t.querySelectorAll('button').length, beyond: [...t.querySelectorAll('button')].filter(b => b.getBoundingClientRect().right > innerWidth || b.getBoundingClientRect().left < 0).length, small: [...t.querySelectorAll('button')].filter(b => b.getBoundingClientRect().height < 40 || b.getBoundingClientRect().width < 40).length }; }));
    // slash command
    const ed = page.locator('[contenteditable=true]').first(); await ed.click({ position: { x: 40, y: 40 } }).catch(() => {}); await page.keyboard.press('Control+End'); await page.keyboard.press('Enter'); await page.keyboard.type('/'); await page.waitForTimeout(700);
    m.slash = await page.evaluate(() => { const els = [...document.querySelectorAll('[role=listbox],[role=menu],[data-reka-popper-content-wrapper]')].filter(e => e.getBoundingClientRect().width > 0); return els.slice(0, 1).map(e => { const r = e.getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom), vw: innerWidth, vh: innerHeight, n: e.querySelectorAll('[role=option],[role=menuitem],button').length, text: e.innerText.replace(/\s+/g, ' ').slice(0, 80) }; }); });
    await page.screenshot({ path: `shots/claims/editor_slash_${vw}.png` });
    await page.keyboard.press('Escape'); await page.keyboard.press('Backspace');
    // select text -> bubble toolbar
    await page.keyboard.type('Проверка выделения'); await page.keyboard.press('Shift+Home'); await page.waitForTimeout(600);
    m.bubble = await page.evaluate(() => [...document.querySelectorAll('[role=toolbar],[data-reka-popper-content-wrapper],.tippy-box,[class*=bubble]')].filter(e => e.getBoundingClientRect().width > 0).map(e => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom), e.querySelectorAll('button').length]; }).slice(0, 4));
    await page.screenshot({ path: `shots/claims/editor_select_${vw}.png` });
    m.cons = page.cons.slice(0, 3); log(`editor_${vw}`, m); await ctx.close();
  }
  fs.writeFileSync('claims4.json', JSON.stringify(out, null, 1)); await b.close(); })();
