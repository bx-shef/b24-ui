const { launch, ctx, themeInfo, shot } = require('./lib');
const fs = require('fs');
const pages = [
  ['starter', 'https://starter.templates.bx-shef.by/'],
  ['startervue-home', 'https://starter-vue.templates.bx-shef.by/'],
  ['startervue-intake', 'https://starter-vue.templates.bx-shef.by/intake'],
  ['docs-home', 'https://docs.templates.bx-shef.by/'],
  ['editor', 'https://editor.templates.bx-shef.by/'],
  ['chat', 'https://chat.templates.bx-shef.by/'],
  ['chatvue', 'https://chat-vue.templates.bx-shef.by/'],
];
(async () => {
  const b = await launch(); const out = {};
  for (const theme of ['light', 'dark']) for (const vp of ['d', 't', 'm', 's']) {
    const c = await ctx(b, vp, theme);
    for (const [name, url] of pages) {
      const p = await c.newPage();
      const errs = []; p.on('console', m => m.type() === 'error' && errs.push(m.text().slice(0, 200)));
      try { await p.goto(url, { waitUntil: 'networkidle', timeout: 45000 }); } catch (e) { errs.push('NAV ' + e.message.slice(0, 100)); }
      await p.waitForTimeout(800);
      const info = await themeInfo(p);
      const f = `${name}-${vp}-${theme}.png`;
      await p.screenshot({ path: shot(f), fullPage: true });
      out[f] = { ...info, url: p.url(), title: await p.title(), errs };
      await p.close();
    }
    await c.close();
  }
  fs.writeFileSync(__dirname + '/../data/survey.json', JSON.stringify(out, null, 1));
  await b.close();
})();
