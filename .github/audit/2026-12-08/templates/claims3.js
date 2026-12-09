const { open, rect, chromium } = require('./lib'); const fs = require('fs');
(async () => { const b = await chromium.launch(); const out = {}; const log = (k, v) => { out[k] = v; console.log(k, JSON.stringify(v).slice(0, 1300)); };
  // SAAS
  for (const [vw, vh] of [[390, 844], [320, 640], [1440, 900]]) {
    let { ctx, page } = await open(b, 'saas', '/pricing', vw, vh);
    const tabs = await rect(page, '[role=tab]'); const before = await page.evaluate(() => document.body.innerText.match(/\d[\d\s]*\s?(BYN|₽|руб)[^\n]{0,12}/g)?.slice(0, 4));
    if (tabs[1]) { await page.locator('[role=tab]').nth(1).click(); await page.waitForTimeout(400); }
    const after = await page.evaluate(() => document.body.innerText.match(/\d[\d\s]*\s?(BYN|₽|руб)[^\n]{0,12}/g)?.slice(0, 4));
    const cta = await page.evaluate(() => [...document.querySelectorAll('a[href*=signup]')].filter(e => e.getBoundingClientRect().width > 0).map(e => ({ t: e.innerText.trim(), href: e.getAttribute('href'), h: Math.round(e.getBoundingClientRect().height) })));
    await page.screenshot({ path: `shots/claims/saas_pricing_${vw}.png` });
    log(`saas_pricing_${vw}`, { tabs: tabs.map(t => t.t_ + ' ' + t.w + 'x' + t.h), before, after, cta });
    await ctx.close();
    for (const p of ['/signup?plan=' + encodeURIComponent('Бригада') + '&cycle=year', '/login']) {
      ({ ctx, page } = await open(b, 'saas', p, vw, vh));
      const m = await page.evaluate(() => { const back = [...document.querySelectorAll('a')].find(e => /На главную/.test(e.innerText)); const card = document.querySelector('form')?.closest('[class*=rounded]') || document.querySelector('form'); const br = back?.getBoundingClientRect(), cr = card?.getBoundingClientRect(); const ov = br && cr && br.left < cr.right && br.right > cr.left && br.top < cr.bottom && br.bottom > cr.top;
        const inter = ov ? Math.round((Math.min(br.bottom, cr.bottom) - Math.max(br.top, cr.top))) : 0;
        return { back: br && [Math.round(br.left), Math.round(br.top), Math.round(br.right), Math.round(br.bottom)], card: cr && [Math.round(cr.left), Math.round(cr.top), Math.round(cr.right), Math.round(cr.bottom)], overlap: ov, overlapPx: inter, vh: innerHeight, docH: document.documentElement.scrollHeight, canScroll: document.documentElement.scrollHeight > innerHeight, cardTopCut: cr ? cr.top < 0 : null, planText: (document.body.innerText.match(/Тариф[^\n]*/) || [''])[0], period: (document.body.innerText.match(/Период[^\n]*/) || [''])[0], fields: [...document.querySelectorAll('form input')].map(i => i.name + ':' + i.type + ':' + Math.round(i.getBoundingClientRect().height)) }; });
      await page.screenshot({ path: `shots/claims/saas${p.split('?')[0].replace('/', '_')}_${vw}.png` });
      // empty submit
      await page.locator('form button[type=submit]').first().click().catch(() => {}); await page.waitForTimeout(500);
      m.errorsEmpty = await page.evaluate(() => [...document.querySelectorAll('form [id*=error], form [role=alert], form .text-\\(--b24ui-color-air-primary-alert\\)')].map(e => e.innerText.trim()).filter(Boolean).slice(0, 6));
      m.invalidNative = await page.evaluate(() => [...document.querySelectorAll('form input')].filter(i => !i.checkValidity()).length);
      await page.screenshot({ path: `shots/claims/saas${p.split('?')[0].replace('/', '_')}_${vw}_empty.png` });
      const inputs = page.locator('form input'); const n = await inputs.count();
      for (let i = 0; i < n; i++) { const t = await inputs.nth(i).getAttribute('type'); const nm = (await inputs.nth(i).getAttribute('name')) || ''; if (t === 'checkbox') { await inputs.nth(i).check({ force: true }).catch(() => {}); continue; } await inputs.nth(i).fill(t === 'email' || /mail/.test(nm) ? 'test@example.test' : t === 'password' ? 'Passw0rd!123' : 'Иван Тест').catch(() => {}); }
      await page.locator('form button[type=submit]').first().click().catch(() => {}); await page.waitForTimeout(900);
      m.afterSubmit = await page.evaluate(() => (document.body.innerText.match(/Форма заполнена[^\n]*|подключите[^\n]*|успеш[^\n]*/i) || [''])[0]); m.url = page.url().replace('https://saas.templates.bx-shef.by', ''); m.cons = page.cons.slice(0, 2);
      log(`saas${p.split('?')[0]}_${vw}`, m); await ctx.close();
    }
  }
  // CHAT-VUE & CHAT suggestions
  for (const id of ['chat-vue', 'chat']) for (const [vw, vh] of [[320, 640], [390, 844]]) {
    const { ctx, page } = await open(b, id, '/', vw, vh);
    const m = await page.evaluate(() => { const vw = innerWidth; const btns = [...document.querySelectorAll('main button, [id=home] button')].filter(e => e.className.includes('rounded-full') && e.innerText.trim().length > 8); return { n: btns.length, items: btns.map(e => { const r = e.getBoundingClientRect(); const lab = [...e.querySelectorAll('*')].find(x => x.scrollWidth > x.clientWidth + 1 && x.innerText); const p = e.parentElement.getBoundingClientRect(); return { t: e.innerText.trim().slice(0, 34), l: Math.round(r.left), r: Math.round(r.right), w: Math.round(r.width), h: Math.round(r.height), beyondVw: Math.max(0, Math.round(r.right - vw)), beyondParent: Math.max(0, Math.round(r.right - p.right)), innerTrunc: lab ? [lab.scrollWidth, lab.clientWidth] : null }; }), pageSW: document.documentElement.scrollWidth, mainScroller: (() => { const s = [...document.querySelectorAll('*')].find(x => x.scrollWidth > x.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(x).overflowX) && x.getBoundingClientRect().width > 200); return s ? [s.scrollWidth, s.clientWidth, (s.className || '').toString().slice(0, 60)] : null; })() }; });
    await page.screenshot({ path: `shots/claims/${id}_suggest_${vw}.png` }); log(`${id}_suggest_${vw}`, m); await ctx.close();
  }
  fs.writeFileSync('claims3.json', JSON.stringify(out, null, 1)); await b.close(); })();
