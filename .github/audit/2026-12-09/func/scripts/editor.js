const { open, shot, save, sleep } = require('./lib');
const path = require('path');
const base = 'https://editor.templates.bx-shef.by';
(async () => {
  const out = {};
  for (const vp of ['desktop', 'mobile']) {
    const { browser, page, net, errs } = await open(vp);
    const r = out[vp] = {};
    await page.goto(base + '/', { waitUntil: 'load' }); await page.waitForSelector('.ProseMirror', { timeout: 30000 }); await sleep(2500);
    r.headerButtons = await page.$$eval('header button, header a', bs => bs.map(b => (b.getAttribute('aria-label') || b.innerText.trim()).slice(0, 40)));
    r.docStart = (await page.locator('.ProseMirror').innerText()).slice(0, 300);
    r.fileInputs = await page.locator('input[type=file]').count();
    await shot(page, `editor-${vp}-01-initial`);
    // 1. persistence
    const ed = page.locator('.ProseMirror');
    await ed.locator('h1').first().click(); await page.keyboard.press('End'); await page.keyboard.type(' АУДИТ-МАРКЕР-' + vp);
    await sleep(1500);
    r.afterType = (await ed.innerText()).includes('АУДИТ-МАРКЕР');
    r.storage = await page.evaluate(async () => ({ ls: Object.keys(localStorage), ss: Object.keys(sessionStorage), idb: (indexedDB.databases ? (await indexedDB.databases()).map(d => d.name) : 'n/a'), cookies: document.cookie.split(';').map(c => c.split('=')[0].trim()) }));
    r.netAfterType = net.filter(n => n.m !== 'GET').map(n => n.m + ' ' + n.u + ' ' + n.s);
    await shot(page, `editor-${vp}-02-typed`);
    r.saveControls = await page.$$eval('button', bs => bs.map(b => (b.getAttribute('aria-label') || b.innerText.trim())).filter(t => /сохран|save|экспорт|скач|export|download/i.test(t)));
    await page.reload({ waitUntil: 'load' }); await page.waitForSelector('.ProseMirror'); await sleep(2500);
    r.afterReloadHasMarker = (await page.locator('.ProseMirror').innerText()).includes('АУДИТ-МАРКЕР');
    await shot(page, `editor-${vp}-03-after-reload`);
    // 2. upload (desktop only real upload)
    if (vp === 'desktop' && r.fileInputs > 0) {
      const fi = page.locator('input[type=file]').first();
      const n0 = net.length;
      const respP = page.waitForResponse(x => x.url().includes('/api/upload'), { timeout: 20000 }).catch(() => null);
      await fi.setInputFiles(path.join(__dirname, 'audit.png'));
      const resp = await respP; const ub = resp ? await resp.text().catch(e => 'ERR ' + e) : null; await sleep(2500);
      r.upload = { status: resp && resp.status(), body: ub && ub.slice(0, 200), net: net.slice(n0).map(n => n.m + ' ' + n.u + ' ' + n.s) };
      r.upload.imgs = await page.$$eval('.ProseMirror img', is => is.map(i => ({ src: i.getAttribute('src'), ok: i.complete && i.naturalWidth })));
      const img = page.locator('.ProseMirror img[src*="/images/"]').first();
      if (await img.count()) { await img.scrollIntoViewIfNeeded(); await shot(page, `editor-${vp}-04-uploaded`); }
      const url = r.upload.imgs.map(i => i.src).find(s => s && s.includes('/images/'));
      r.upload.url = url;
      await page.reload({ waitUntil: 'load' }); await page.waitForSelector('.ProseMirror'); await sleep(2500);
      r.upload.imgInDocAfterReload = await page.locator(`.ProseMirror img[src="${url}"]`).count();
      if (url) { const rr = await page.request.get(base + url); r.upload.directGet = { status: rr.status(), type: rr.headers()['content-type'], len: (await rr.body()).length }; }
      // wrong type
      const bad = await page.request.post(base + '/api/upload', { data: Buffer.from('not an image'), headers: { 'content-type': 'application/octet-stream' } });
      r.upload.badType = { status: bad.status(), body: (await bad.text()).slice(0, 200) };
    }
    // 3. AI
    const p = page.locator('.ProseMirror p').first();
    await p.click({ clickCount: 3 }); await sleep(800);
    await shot(page, `editor-${vp}-05-selection-bubble`);
    r.ai = {};
    const aiBtns = page.locator('button:has(.i-bx24-outline-copilot), button:has([class*=copilot])');
    r.ai.buttons = await aiBtns.count();
    r.ai.btnInfo = await aiBtns.evaluateAll(bs => bs.map(b => ({ label: b.getAttribute('aria-label') || b.innerText.trim(), title: b.title, disabled: b.disabled, vis: !!b.offsetParent })));
    for (let i = 0; i < r.ai.buttons; i++) {
      const b = aiBtns.nth(i); if (!(await b.isVisible())) continue;
      const n0 = net.length; await b.click({ force: true }).catch(e => r.ai.clickErr = String(e).slice(0, 100)); await sleep(800);
      r.ai.menu = await page.$$eval('[role=menuitem]', ms => ms.map(m => ({ t: m.innerText.trim().slice(0, 40), disabled: m.hasAttribute('data-disabled') || m.getAttribute('aria-disabled') === 'true' })));
      await shot(page, `editor-${vp}-06-ai-menu`);
      const first = page.locator('[role=menuitem]').first();
      if (await first.count()) { await first.click({ force: true }).catch(() => {}); await sleep(1000); }
      r.ai.netAfterClick = net.slice(n0).map(n => n.m + ' ' + n.u + ' ' + n.s);
      r.ai.toasts = await page.$$eval('[role=alert],[data-slot=toast],li[role=status]', ts => ts.map(t => t.innerText.slice(0, 100)));
      await page.keyboard.press('Escape'); break;
    }
    r.ai.popoverAI = await page.locator('button[aria-label="Настроить доступ к модели"]').count();
    // direct completion call without token
    const c = await page.request.post(base + '/api/completion', { data: { prompt: 'тест', mode: 'continue' } });
    r.ai.completionNoToken = { status: c.status(), body: (await c.text()).slice(0, 200) };
    // 4. room
    await page.goto(base + '/?room=my-room', { waitUntil: 'load' }); await sleep(3000);
    r.room = { text: (await page.locator('body').innerText()).slice(0, 300), ws: net.filter(n => n.m === 'WS').map(n => n.u), editorPresent: await page.locator('.ProseMirror').count() };
    await shot(page, `editor-${vp}-07-room`);
    r.errs = errs;
    await browser.close();
  }
  save('editor', out); console.log(JSON.stringify(out, null, 1));
})().catch(e => { console.error(e); process.exit(1); });
