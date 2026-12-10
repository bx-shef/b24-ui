const { launch, ctx, themeInfo, shot } = require('./lib');
const fs = require('fs');
const sites = { starter: 'https://starter.templates.bx-shef.by', startervue: 'https://starter-vue.templates.bx-shef.by' };
const measure = () => {
  const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y + scrollY), w: Math.round(b.width), h: Math.round(b.height) }; };
  const cs = (el, props) => { if (!el) return null; const s = getComputedStyle(el); const o = {}; props.forEach(p => o[p] = s[p]); return o; };
  const T = ['fontSize', 'lineHeight', 'fontWeight', 'color', 'letterSpacing'];
  const out = {};
  const header = document.querySelector('header'); out.header = { r: r(header), inner: r(header?.firstElementChild), pad: cs(header?.firstElementChild, ['paddingLeft', 'paddingRight', 'maxWidth', 'gap']) };
  const h1 = document.querySelector('h1'); out.h1 = { r: r(h1), t: cs(h1, T) };
  const hero = h1?.closest('[data-slot="root"]') || h1?.parentElement?.parentElement; 
  const heroContainer = h1?.closest('[data-slot="container"]'); out.heroContainer = { r: r(heroContainer), p: cs(heroContainer, ['paddingTop', 'paddingBottom', 'paddingLeft', 'paddingRight', 'gap', 'maxWidth']) };
  const desc = heroContainer?.querySelector('[data-slot="description"]'); out.heroDesc = { r: r(desc), t: cs(desc, T) };
  const links = heroContainer?.querySelector('[data-slot="links"]'); out.heroLinks = { r: r(links), p: cs(links, ['gap', 'columnGap', 'rowGap', 'marginTop']) };
  out.heroButtons = [...(links?.querySelectorAll('a,button') || [])].map(b => ({ r: r(b), t: cs(b, ['fontSize', 'height', 'paddingLeft', 'paddingRight', 'backgroundColor', 'color', 'borderRadius']), icon: r(b.querySelector('svg,[class*=iconify],span[class*=size]')), text: b.innerText }));
  const h2s = [...document.querySelectorAll('h2')]; out.h2 = h2s.map(h => ({ text: h.innerText, r: r(h), t: cs(h, T) }));
  const sec = document.querySelector('#features'); const secC = sec?.querySelector('[data-slot="container"]');
  out.section = { r: r(sec), c: r(secC), p: cs(secC, ['paddingTop', 'paddingBottom', 'paddingLeft', 'paddingRight', 'gap', 'rowGap']) };
  const secDesc = sec?.querySelector('[data-slot="description"]'); out.sectionDesc = { r: r(secDesc), t: cs(secDesc, T) };
  const feats = sec?.querySelector('[data-slot="features"]'); out.features = { r: r(feats), p: cs(feats, ['gap', 'columnGap', 'rowGap', 'gridTemplateColumns']) };
  const f0 = feats?.firstElementChild; out.feature0 = { r: r(f0), title: cs(f0?.querySelector('[data-slot="title"]'), T), desc: cs(f0?.querySelector('[data-slot="description"]'), T), icon: r(f0?.querySelector('svg,[data-slot="leadingIcon"]')), titleR: r(f0?.querySelector('[data-slot="title"]')), descR: r(f0?.querySelector('[data-slot="description"]')) };
  const ctas = [...document.querySelectorAll('[data-slot="root"]')].filter(e => e.querySelector(':scope > [data-slot="container"] h2, :scope h2') && /tinted|rounded/.test(e.className) ).slice(0, 4);
  out.cta = ctas.map(c => ({ r: r(c), cls: c.className.slice(0, 200), bg: cs(c, ['backgroundColor', 'borderRadius', 'color']), cont: cs(c.querySelector('[data-slot="container"]'), ['paddingTop', 'paddingBottom', 'paddingLeft', 'paddingRight', 'gap']), title: cs(c.querySelector('h2'), T), desc: cs(c.querySelector('[data-slot="description"]'), T), btns: [...c.querySelectorAll('[data-slot="links"] a, [data-slot="links"] button')].map(b => ({ text: b.innerText, r: r(b), s: cs(b, ['backgroundColor', 'color', 'fontSize', 'height']) })) }));
  const footer = document.querySelector('footer'); out.footer = { r: r(footer), t: cs(footer?.querySelector('p'), T) };
  out.docH = document.documentElement.scrollHeight;
  return out;
};
(async () => {
  const b = await launch(); const data = {};
  for (const theme of ['light', 'dark']) for (const vp of ['d', 't', 'm', 's']) {
    const c = await ctx(b, vp, theme);
    for (const [name, base] of Object.entries(sites)) {
      const p = await c.newPage();
      await p.goto(base + '/', { waitUntil: 'load' }); await p.waitForTimeout(1500);
      const key = `${name}-${vp}-${theme}`;
      data[key] = { theme: await themeInfo(p), m: await p.evaluate(measure) };
      await p.screenshot({ path: shot(`A-${key}-full.png`), fullPage: true });
      if (vp === 'd' || vp === 'm') {
        // menus
        const tm = p.locator('header button[aria-haspopup="menu"]').first();
        await tm.click().catch(() => {}); await p.waitForTimeout(500);
        await p.screenshot({ path: shot(`A-${key}-menu-templates.png`) });
        await p.keyboard.press('Escape'); await p.waitForTimeout(300);
        const cm = p.locator('header button[aria-label*="ем"], header button[aria-label*="heme"], header button[aria-label*="ежим"]').first();
        data[key].colorBtn = await cm.count();
        if (await cm.count()) { await cm.click(); await p.waitForTimeout(500); await p.screenshot({ path: shot(`A-${key}-menu-color.png`) }); await p.keyboard.press('Escape'); }
        await p.evaluate(() => scrollTo(0, document.body.scrollHeight)); await p.waitForTimeout(400);
        await p.getByRole('button', { name: 'О шаблоне' }).click().catch(() => {}); await p.waitForTimeout(500);
        await p.screenshot({ path: shot(`A-${key}-menu-about.png`) });
      }
      await p.close();
    }
    // intake
    for (const path of ['/intake', '/mock-first']) {
      const p = await c.newPage();
      await p.goto(sites.startervue + path, { waitUntil: 'load' }); await p.waitForTimeout(1500);
      const key = `startervue${path.replace('/', '-')}-${vp}-${theme}`;
      data[key] = { theme: await themeInfo(p), mainText: (await p.locator('main').innerText().catch(() => '')).length, m: await p.evaluate(measure) };
      await p.screenshot({ path: shot(`A-${key}-full.png`), fullPage: true });
      if (path === '/mock-first') {
        const boxes = p.getByRole('checkbox'); const n = await boxes.count();
        if (n) { await boxes.nth(0).click(); await p.waitForTimeout(200); await boxes.nth(0).scrollIntoViewIfNeeded(); await p.screenshot({ path: shot(`A-${key}-check1.png`) });
          for (let i = 1; i < n; i++) await boxes.nth(i).click(); await p.waitForTimeout(200); await p.screenshot({ path: shot(`A-${key}-checkall.png`) });
          await p.getByRole('button', { name: 'Подтвердить готовность' }).click(); await p.waitForTimeout(300); await p.screenshot({ path: shot(`A-${key}-confirmed.png`) });
          data[key].form = await p.evaluate(() => { const g = document.querySelector('fieldset,[role=group]'); const st = document.querySelector('[role=status]'); const r = e => { const b = e.getBoundingClientRect(); return { x: b.x | 0, y: (b.y + scrollY) | 0, w: b.width | 0, h: b.height | 0 }; }; const btns = [...document.querySelectorAll('button,a')].filter(b => /Подтвердить|CRM в/.test(b.innerText)).map(b => ({ t: b.innerText, r: r(b), bg: getComputedStyle(b).backgroundColor, c: getComputedStyle(b).color, op: getComputedStyle(b).opacity })); return { group: r(g), items: [...g.querySelectorAll('label')].map(l => ({ r: r(l), fs: getComputedStyle(l).fontSize, c: getComputedStyle(l).color })), legend: g.querySelector('legend') && { r: r(g.querySelector('legend')), fs: getComputedStyle(g.querySelector('legend')).fontSize, fw: getComputedStyle(g.querySelector('legend')).fontWeight }, status: { r: r(st), fs: getComputedStyle(st).fontSize, c: getComputedStyle(st).color }, btns }; });
        }
      }
      await p.close();
    }
    await c.close();
  }
  fs.writeFileSync(__dirname + '/../data/starter.json', JSON.stringify(data, null, 1));
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
