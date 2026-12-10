// Карта отступов Dashboard / Dashboard Vue (1440, светлая) + цвета графика в обеих темах
const { chromium, ROOT, SITES, ctx, open } = require('./lib');
const fs = require('fs');
const R = sel => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), pad: s.padding, gap: s.gap, bg: s.backgroundColor, bc: s.borderTopColor, bw: s.borderTopWidth, fs: s.fontSize, fw: s.fontWeight, color: s.color, radius: s.borderRadius }; };
(async () => {
  const b = await chromium.launch(); const out = {};
  for (const id of ['dashboard', 'dashboard-vue']) for (const theme of ['light', 'dark']) {
    const c = await ctx(b, 'd', theme); const p = await c.newPage(); const o = out[id + '|' + theme] = {};
    await open(p, SITES[id].base + '/');
    o.home = await p.evaluate(new Function('const R=' + R.toString() + `;
      const all = (sel) => [...document.querySelectorAll(sel)].map(e => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), pad: s.padding, bg: s.backgroundColor, bc: s.borderTopColor, bw: s.borderTopWidth, fs: s.fontSize, color: s.color, t:(e.innerText||'').slice(0,20) }; });
      const svg = document.querySelector('[aria-label="Выручка"] svg, [aria-label="Выручка"] canvas');
      const paths = svg ? [...svg.querySelectorAll('path,line,text')].slice(0, 40).map(e => { const s = getComputedStyle(e); return { tag: e.tagName, fill: s.fill, stroke: s.stroke, sw: s.strokeWidth, op: s.opacity, fo: s.fillOpacity, cls: (e.getAttribute('class')||'').slice(0,60) }; }) : [];
      return { sidebar: R('[data-slot=sidebar], aside'), navbar: R('[data-slot=navbar], header'), toolbar: R('[data-slot=toolbar]'), body: R('[data-slot=body]'), panel: R('[data-slot=panel], #dashboard-content'), h1: R('h1'), cards: all('[data-slot=body] a[href="/customers"], [data-slot=body] [class*=rounded-l-lg], [data-slot=body] a').slice(0,4), chartCard: R('[aria-label="Выручка"]'), chartCardOuter: (()=>{const e=document.querySelector('[aria-label="Выручка"]'); const c=e&&e.closest('[class*=rounded]'); if(!c) return null; const r=c.getBoundingClientRect(); const s=getComputedStyle(c); return {x:Math.round(r.left),y:Math.round(r.top),w:Math.round(r.width),h:Math.round(r.height),bg:s.backgroundColor,bc:s.borderTopColor,bw:s.borderTopWidth, sh:s.boxShadow.slice(0,50)};})(), table: R('table'), th: all('th').slice(0,5), tr: all('tbody tr').slice(0,2), td: all('tbody tr:first-child td').slice(0,5), paths, statLabel: all('[data-slot=body] [class*=uppercase]').slice(0,2), statValue: all('[data-slot=body] [class*="text-2xl"]').slice(0,1), bodyBg: getComputedStyle(document.body).backgroundColor };`));
    await open(p, SITES[id].base + '/customers');
    o.customers = await p.evaluate(new Function('const R=' + R.toString() + `; const all = (sel) => [...document.querySelectorAll(sel)].slice(0,6).map(e => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), pad: s.padding, bg: s.backgroundColor, bc: s.borderBottomColor, fs: s.fontSize, color: s.color, t:(e.innerText||'').slice(0,20) }; });
      return { body: R('[data-slot=body]'), table: R('table'), th: all('th'), td: all('tbody tr:nth-child(2) td'), tr: all('tbody tr'), search: R('input'), toolbarBtns: all('[data-slot=body] > div:first-child button') };`));
    await open(p, SITES[id].base + '/settings');
    o.settings = await p.evaluate(new Function('const R=' + R.toString() + `; const all = (sel) => [...document.querySelectorAll(sel)].slice(0,6).map(e => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), pad: s.padding, bg: s.backgroundColor, bc: s.borderTopColor, fs: s.fontSize, color: s.color, t:(e.innerText||e.value||'').slice(0,20) }; });
      return { body: R('[data-slot=body]'), form: R('form'), inputs: all('form input, form textarea'), labels: all('form label'), toolbar: R('[data-slot=toolbar]'), tabs: all('[data-slot=toolbar] a') };`));
    await open(p, SITES[id].base + '/inbox');
    o.inbox = await p.evaluate(new Function('const R=' + R.toString() + `; const all = (sel) => [...document.querySelectorAll(sel)].slice(0,6).map(e => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), sw: e.scrollWidth, pad: s.padding, bg: s.backgroundColor, fs: s.fontSize, color: s.color, t:(e.innerText||'').slice(0,20) }; });
      return { h1: all('h1'), panels: all('[data-slot=panel], #dashboard-content > *, [id^=dashboard-panel]'), navbarKids: all('h1 ~ *, [data-slot=navbar] button, [data-slot=navbar] [role=tablist], header button, header [role=tablist], header span'), mails: all('[data-slot=body] > div > div, [tabindex="0"]') };`));
    await c.close();
  }
  fs.writeFileSync(ROOT + '/data/dash-spacing.json', JSON.stringify(out, null, 1)); await b.close();
})();
