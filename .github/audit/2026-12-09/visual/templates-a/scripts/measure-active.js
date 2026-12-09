const { chromium, ROOT, SITES, ctx, open } = require('./lib');
const fs = require('fs');
const cs = (el, props) => { const s = getComputedStyle(el); const o = {}; for (const p of props) o[p] = s.getPropertyValue(p); return o; };
(async () => {
  const b = await chromium.launch(); const out = {};
  for (const id of ['dashboard', 'dashboard-vue']) for (const theme of ['light', 'dark']) {
    const c = await ctx(b, 'd', theme); const p = await c.newPage();
    const key = id + '/' + theme; out[key] = {};
    await open(p, SITES[id].base + '/customers');
    out[key].tokens = await p.evaluate(() => { const s = getComputedStyle(document.documentElement); const b = getComputedStyle(document.body); const o = {}; for (const t of ['--ui-color-accent-main-primary', '--color-primary', '--ui-color-bg-content-primary', '--ui-color-base-1', '--b24ui-background', '--b24ui-color', '--b24ui-border-color', '--ui-color-design-filled-bg', '--ui-color-design-selection-bg', '--ui-color-design-selection-content']) o[t] = [s.getPropertyValue(t), b.getPropertyValue(t)]; return o; });
    out[key].nav = await p.evaluate(() => [...document.querySelectorAll('nav a, nav button')].filter(a => a.offsetParent).slice(0, 12).map(a => { const s = getComputedStyle(a); const bf = getComputedStyle(a, '::before'); return { t: a.innerText.trim().slice(0, 20), cur: a.getAttribute('aria-current'), act: a.dataset.active ?? null, cls: a.className.slice(0, 400), color: s.color, bg: s.backgroundColor, bbg: bf.backgroundColor, h: a.offsetHeight }; }));
    out[key].buttons = await p.evaluate(() => [...document.querySelectorAll('button')].filter(a => a.offsetParent && a.innerText.trim()).slice(0, 30).map(a => { const s = getComputedStyle(a); return { t: a.innerText.trim().slice(0, 24), color: s.color, bg: s.backgroundColor, border: s.borderColor, bw: s.borderWidth, shadow: s.boxShadow.slice(0, 80), h: a.offsetHeight, cls: a.className.slice(0, 200) }; }));
    out[key].checks = await p.evaluate(() => [...document.querySelectorAll('[role=checkbox]')].slice(0, 3).map(a => { const s = getComputedStyle(a); return { st: a.dataset.state, color: s.color, bg: s.backgroundColor, cls: a.className.slice(0, 300), inner: a.innerHTML.slice(0, 200) }; }));
    out[key].rows = await p.evaluate(() => [...document.querySelectorAll('tbody tr')].slice(0, 2).map(a => { const s = getComputedStyle(a); return { sel: a.dataset.selected, bg: s.backgroundColor, cls: a.className.slice(0, 300), h: a.offsetHeight }; }));
    await open(p, SITES[id].base + '/settings');
    out[key].settingsButtons = await p.evaluate(() => [...document.querySelectorAll('button, a')].filter(a => a.offsetParent && /Сохранить|Выбрать|Профиль|Документация/.test(a.innerText)).map(a => { const s = getComputedStyle(a); return { t: a.innerText.trim().slice(0, 24), color: s.color, bg: s.backgroundColor, cls: a.className.slice(0, 500) }; }));
    await c.close();
  }
  fs.writeFileSync(ROOT + '/data/active-styles.json', JSON.stringify(out, null, 1)); await b.close();
})();
