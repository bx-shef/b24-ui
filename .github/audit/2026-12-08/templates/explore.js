const { chromium } = require('playwright');
const fs = require('fs');
const PLAN = {
  dashboard: ['/', '/customers', '/inbox', '/settings', '/settings/members', '/settings/notifications', '/settings/security'],
  'dashboard-vue': ['/', '/customers', '/inbox', '/settings', '/settings/members'],
  calendar: ['/month/2026-12-08', '/week/2026-12-08', '/day/2026-12-08', '/year/2026-12-08'],
  saas: ['/', '/pricing', '/login', '/signup', '/docs/getting-started', '/blog', '/changelog'],
  docs: ['/', '/getting-started', '/essentials/prose-components'],
  landing: ['/', '/offers', '/project'],
  chat: ['/', '/share'], 'chat-vue': ['/'], editor: ['/'], starter: ['/'], 'starter-vue': ['/', '/intake']
};
const CFG = [[1440, 900, 'light'], [390, 844, 'light'], [390, 844, 'dark']];
const only = process.argv[2] ? process.argv[2].split(',') : Object.keys(PLAN);
const OV = '[role=dialog],[role=menu],[role=listbox],[role=alertdialog],[data-reka-popper-content-wrapper]';
function listTriggers() {
  const vis = el => { const s = getComputedStyle(el); const r = el.getBoundingClientRect(); return s.visibility !== 'hidden' && s.display !== 'none' && r.width > 0 && r.height > 0; };
  const seen = new Set(), out = [];
  const els = [...document.querySelectorAll('button,[role=button],[role=combobox],[aria-haspopup],[role=tab],[role=switch]')];
  els.forEach((el, i) => { if (!vis(el) || el.closest('[role=dialog],[role=menu],[data-sonner-toaster],[role=region][aria-label*="otif"]') || el.disabled) return;
    const label = ((el.innerText || '').trim().replace(/\s+/g, ' ') || el.getAttribute('aria-label') || el.getAttribute('title') || '').slice(0, 40);
    const key = el.tagName + '|' + label + '|' + (el.getAttribute('role') || '');
    const kk = label ? key : key + '|' + (el.getAttribute('class') || '').slice(0, 60);
    if (seen.has(kk)) return; seen.add(kk); const r = el.getBoundingClientRect();
    el.setAttribute('data-aud', String(out.length)); out.push({ label, key: kk, w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.left), y: Math.round(r.top), noName: !label }); });
  return out;
}
function measureOverlays(OV) {
  const vw = window.innerWidth, vh = window.innerHeight;
  const vis = el => { const s = getComputedStyle(el); const r = el.getBoundingClientRect(); return s.visibility !== 'hidden' && s.display !== 'none' && r.width > 0 && r.height > 0 && +s.opacity > 0.1; };
  let els = [...document.querySelectorAll(OV)].filter(vis);
  els = els.filter(e => !els.some(o => o !== e && o.contains(e)));
  return els.map(el => { const r = el.getBoundingClientRect(); const role = el.getAttribute('role') || el.querySelector('[role]')?.getAttribute('role') || 'popper';
    const inner = [...el.querySelectorAll('*')].filter(vis);
    const out = inner.filter(c => { const cr = c.getBoundingClientRect(); return (cr.right > Math.min(r.right, vw) + 2 || cr.left < Math.max(r.left, 0) - 2) && [...c.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) || (cr.right > vw + 2); }).slice(0, 3).map(c => ({ t: (c.innerText || '').slice(0, 30), l: Math.round(c.getBoundingClientRect().left), r: Math.round(c.getBoundingClientRect().right) }));
    const small = inner.filter(c => c.matches('button,a[href],input,[role=menuitem],[role=option],[role=tab]')).map(c => c.getBoundingClientRect()).filter(c => c.width < 40 || c.height < 40).length;
    const btns = inner.filter(c => c.matches('button')).map(c => { const b = c.getBoundingClientRect(); return { t: (c.innerText || c.getAttribute('aria-label') || '').trim().slice(0, 18), x: Math.round(b.left), y: Math.round(b.top), w: Math.round(b.width), h: Math.round(b.height) }; }).slice(-6);
    const scrollable = [el, ...inner].some(c => c.scrollHeight > c.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(c).overflowY));
    const cs = getComputedStyle(el);
    return { role, modal: el.getAttribute('aria-modal'), l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height), offX: r.left < -1 || r.right > vw + 1, offY: r.top < -1 || r.bottom > vh + 1, scrollable, innerOut: out, small, btns, hasClose: !!el.querySelector('button[aria-label*="акры"],button[aria-label*="lose"]'), radius: cs.borderRadius, pad: cs.padding, title: (el.querySelector('h1,h2,h3,[id*=title]')?.innerText || '').slice(0, 40), focusIn: el.contains(document.activeElement), bodyLock: (document.body.getAttribute('data-scroll-locked') || '') + '|' + getComputedStyle(document.body).overflow + '|' + getComputedStyle(document.documentElement).overflow, text: (el.innerText || '').replace(/\s+/g, ' ').slice(0, 80) }; });
}
(async () => {
  const browser = await chromium.launch();
  const jobs = []; const results = fs.existsSync('explore.json') ? JSON.parse(fs.readFileSync('explore.json')) : {}; for (const id of only) for (const p of PLAN[id]) for (const c of CFG) if (!results[`${id}${p.replace(/\//g, '_')}_${c[0]}_${c[2]}`]) jobs.push({ id, p, c });

  async function run(j) {
    const [vw, vh, theme] = j.c; const origin = `https://${j.id}.templates.bx-shef.by`;
    const tag = `${j.id}${j.p.replace(/\//g, '_')}_${vw}_${theme}`;
    const ctx = await browser.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: 1, colorScheme: theme, isMobile: vw < 500, hasTouch: vw < 500 });
    if (j.id === 'landing') await ctx.addInitScript(t => { try { localStorage.setItem('landing-color-scheme', t); } catch {} }, theme);
    const page = await ctx.newPage(); const cons = [];
    page.on('console', m => { if (m.type() === 'error') cons.push(m.text().slice(0, 160)); }); page.on('pageerror', e => cons.push('PAGEERROR ' + String(e).slice(0, 160)));
    const load = async () => { try { await page.goto(origin + j.p, { waitUntil: 'networkidle', timeout: 25000 }); } catch {} await page.waitForTimeout(600);
      const acc = page.getByRole('button', { name: 'Принять' }); if (await acc.count().catch(() => 0)) { await acc.first().click().catch(() => {}); await page.waitForTimeout(400); } };
    await load();
    const url0 = page.url();
    let trig = await page.evaluate(listTriggers); const total = trig.length; trig = trig.slice(0, 20);
    const rec = { tag, htmlClass: await page.evaluate(() => document.documentElement.className), nTriggers: total, noName: trig.filter(t => t.noName).length, items: [], cons };
    for (let i = 0; i < trig.length; i++) {
      const t = trig[i]; const item = { label: t.label, w: t.w, h: t.h };
      try {
        let loc = page.locator(`[data-aud="${i}"]`).first();
        if (!(await loc.count())) { await load(); await page.evaluate(listTriggers); loc = page.locator(`[data-aud="${i}"]`).first(); if (!(await loc.count())) { item.err = 'lost'; rec.items.push(item); continue; } }
        const before = await page.evaluate(measureOverlays, OV);
        if (before.length) { await page.keyboard.press('Escape'); await page.waitForTimeout(250); }
        await loc.click({ timeout: 2500 }); await page.waitForTimeout(500);
        if (page.url() !== url0) { item.nav = page.url().replace(origin, '').slice(0, 60); await load(); await page.evaluate(listTriggers); rec.items.push(item); continue; }
        const ov = await page.evaluate(measureOverlays, OV);
        if (ov.length) {
          item.ov = ov; const f = `shots/ex/${tag}_${i}.jpg`; await page.screenshot({ path: f, type: 'jpeg', quality: 50 }); item.shot = f;
          const dlg = ov.find(o => o.role === 'dialog' || o.role === 'alertdialog');
          if (dlg) { // focus trap
            let inside = true; for (let k = 0; k < 14; k++) { await page.keyboard.press('Tab'); if (!(await page.evaluate(() => !!document.activeElement?.closest('[role=dialog],[role=alertdialog]')))) { inside = false; break; } }
            item.focusTrap = inside;
            item.scrollLock = await page.evaluate(() => { const y0 = window.scrollY; window.scrollTo(0, y0 + 200); const moved = window.scrollY !== y0; window.scrollTo(0, y0); return !moved; });
          }
          await page.keyboard.press('Escape'); await page.waitForTimeout(400);
          const after = await page.evaluate(measureOverlays, OV); item.escCloses = after.length === 0;
          if (after.length) { const cb = page.locator('[role=dialog] button[aria-label*="акры"], [role=dialog] button[aria-label*="lose"]').first(); if (await cb.count()) { await cb.click().catch(() => {}); await page.waitForTimeout(300); } item.stillOpen = (await page.evaluate(measureOverlays, OV)).length; if (item.stillOpen) { await load(); await page.evaluate(listTriggers); } }
          else if (dlg) { // overlay click test
            try { await loc.click({ timeout: 2000 }); await page.waitForTimeout(450); const o2 = await page.evaluate(measureOverlays, OV); const d2 = o2.find(o => o.role === 'dialog');
              if (d2) { const pt = d2.l > 30 ? [8, vh / 2] : d2.t > 30 ? [vw / 2, 8] : d2.r < vw - 30 ? [vw - 8, vh / 2] : d2.b < vh - 30 ? [vw / 2, vh - 8] : null;
                if (pt) { await page.mouse.click(pt[0], pt[1]); await page.waitForTimeout(400); item.overlayCloses = (await page.evaluate(measureOverlays, OV)).length === 0; } else item.overlayCloses = 'fullscreen';
                await page.keyboard.press('Escape'); await page.waitForTimeout(250); } } catch (e) { item.overlayErr = e.message.slice(0, 60); }
          }
        }
      } catch (e) { item.err = e.message.split('\n')[0].slice(0, 90); await page.keyboard.press('Escape').catch(() => {}); }
      rec.items.push(item);
    }
    results[tag] = rec; await ctx.close();
  }
  let n = 0;
  await Promise.all([0, 1, 2].map(async () => { while (jobs.length) { const j = jobs.shift(); try { await run(j); } catch (e) { console.log('FAIL', j.id, j.p, e.message.slice(0, 80)); } n++; fs.writeFileSync('explore.json', JSON.stringify(results)); console.log(n, j.id, j.p, j.c.join('x')); } }));
  await browser.close();
})();
