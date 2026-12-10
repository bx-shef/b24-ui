const { launch, ctx, themeInfo, shot } = require('./lib');
const fs = require('fs');
const base = 'https://docs.templates.bx-shef.by';
const arts = { start: '/getting-started', md: '/essentials/markdown-syntax', code: '/essentials/code-blocks', prose: '/essentials/prose-components', img: '/essentials/images-embeds', guide: '/guide/start', nf: '/no-such-page' };
const measure = () => {
  const r = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y + scrollY), w: Math.round(b.width), h: Math.round(b.height) }; };
  const cs = (e, ps) => { if (!e) return null; const s = getComputedStyle(e); const o = {}; ps.forEach(q => o[q] = s[q]); return o; };
  const T = ['fontSize', 'lineHeight', 'fontWeight', 'color', 'marginTop', 'marginBottom', 'fontFamily'];
  const main = document.querySelector('main'); const q = s => main?.querySelector(s);
  const prose = [...(main?.querySelectorAll('h2') || [])][0]?.parentElement;
  const o = { h1: { r: r(q('h1')), t: cs(q('h1'), T) }, headline: cs(document.querySelector('[data-slot="headline"]'), T), desc: { r: r(document.querySelector('[data-slot="description"]')), t: cs(document.querySelector('[data-slot="description"]'), T) },
    h2: { r: r(q('h2')), t: cs(q('h2'), T) }, h3: { r: r(q('h3')), t: cs(q('h3'), T) }, p: { r: r(prose?.querySelector(':scope > p')), t: cs(prose?.querySelector(':scope > p'), T) },
    li: cs(q('li'), T), pre: { r: r(q('pre')), t: cs(q('pre'), [...T, 'backgroundColor', 'paddingTop', 'paddingLeft', 'borderRadius', 'borderTopColor', 'borderTopWidth']) }, preWrap: (() => { const e = q('pre')?.parentElement; return { r: r(e), s: cs(e, ['backgroundColor', 'borderTopColor', 'borderTopWidth', 'borderRadius', 'marginTop', 'marginBottom']) }; })(),
    code: cs(q('p code, li code'), [...T, 'backgroundColor', 'paddingLeft', 'borderRadius', 'borderTopColor', 'borderTopWidth']),
    table: { r: r(q('table')), wrap: r(q('table')?.parentElement), th: cs(q('th'), [...T, 'backgroundColor', 'paddingTop', 'paddingLeft', 'borderBottomColor', 'borderBottomWidth', 'textAlign']), td: cs(q('td'), [...T, 'paddingTop', 'paddingLeft', 'borderBottomColor', 'borderBottomWidth']) },
    blockquote: cs(q('blockquote'), [...T, 'borderLeftColor', 'borderLeftWidth', 'paddingLeft', 'fontStyle']),
    aside: (() => { const a = document.querySelector('aside'); return { r: r(a), link: cs(a?.querySelector('a'), T), active: cs(a?.querySelector('a[aria-current="page"]'), [...T, 'backgroundColor']) }; })(),
    toc: (() => { const n = [...document.querySelectorAll('nav')].find(e => /На этой странице|Содержание|Оглавление/i.test(e.innerText)); return { r: r(n), text: n?.innerText.slice(0, 200), link: cs(n?.querySelector('a'), T) }; })(),
    mainR: r(main), contentW: r(prose), bodyBg: getComputedStyle(document.body).backgroundColor, bodyColor: getComputedStyle(document.body).color, docW: document.documentElement.scrollWidth, winW: innerWidth };
  return o;
};
(async () => {
  const b = await launch(); const data = {};
  for (const theme of ['light', 'dark']) for (const vp of ['d', 't', 'm', 's']) {
    const c = await ctx(b, vp, theme);
    for (const [name, path] of Object.entries(arts)) {
      if (vp === 't' && !['md', 'code'].includes(name)) continue;
      const p = await c.newPage(); const k = `D-${name}-${vp}-${theme}`;
      await p.goto(base + path, { waitUntil: 'load' }); await p.waitForTimeout(1500);
      data[k] = { theme: await themeInfo(p), m: await p.evaluate(measure) };
      await p.screenshot({ path: shot(`${k}-top.png`) });
      await p.screenshot({ path: shot(`${k}-full.png`), fullPage: true });
      if (name === 'md') {
        try {
          if (vp === 'd') { await p.keyboard.press('Control+k'); } else { await p.locator('header button[aria-label*="оиск"], header button:has-text("Поиск")').first().click(); }
          await p.waitForTimeout(800); await p.screenshot({ path: shot(`${k}-search-empty.png`) });
          await p.keyboard.type('таблиц'); await p.waitForTimeout(1200); await p.screenshot({ path: shot(`${k}-search-query.png`) });
          await p.keyboard.press('Control+a'); await p.keyboard.type('йцукен'); await p.waitForTimeout(1000); await p.screenshot({ path: shot(`${k}-search-none.png`) });
          await p.keyboard.press('Escape'); await p.waitForTimeout(400);
        } catch (e) { console.log(k, 'search fail', e.message.split('\n')[0]); }
        try {
          if (vp !== 'd') {
            const tocBtn = p.locator('button:has-text("На этой странице"), button:has-text("Содержание"), button:has-text("Оглавление")').first();
            if (await tocBtn.count()) { await tocBtn.click(); await p.waitForTimeout(500); await p.screenshot({ path: shot(`${k}-toc-open.png`) }); await tocBtn.click().catch(() => {}); }
            const burger = p.locator('header button[aria-label*="еню"], header button[aria-label*="авигац"], header button[aria-label*="enu"]').first();
            data[k].burger = await burger.count();
            if (await burger.count()) { await burger.click(); await p.waitForTimeout(700); await p.screenshot({ path: shot(`${k}-nav-open.png`) }); }
          } else {
            await p.evaluate(() => scrollTo(0, 900)); await p.waitForTimeout(600); await p.screenshot({ path: shot(`${k}-scrolled.png`) });
            const a = p.locator('aside a').nth(2); await a.hover(); await p.waitForTimeout(300); await p.screenshot({ path: shot(`${k}-nav-hover.png`), clip: { x: 0, y: 0, width: 420, height: 600 } });
          }
        } catch (e) { console.log(k, 'toc/nav fail', e.message.split('\n')[0]); }
      }
      await p.close();
    }
    await c.close();
  }
  fs.writeFileSync(__dirname + '/../data/docs.json', JSON.stringify(data, null, 1));
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
