// node explore.js <url> <w> <h> [click1] [click2]... ; clicks: "role:name" or css
const { chromium } = require('playwright');
(async () => {
  const [url, w, h, ...steps] = process.argv.slice(2);
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: +w, height: +h }, locale: 'ru-RU' }); const p = await ctx.newPage();
  await p.goto(url, { waitUntil: 'networkidle', timeout: 60000 }).catch(() => {}); await p.waitForTimeout(1200);
  const acc = p.getByRole('button', { name: 'Принять', exact: true }); if (await acc.count()) await acc.first().click().catch(() => {});
  for (const s of steps) { try { if (s.startsWith('key:')) await p.keyboard.press(s.slice(4)); else if (s.startsWith('type:')) await p.keyboard.type(s.slice(5)); else if (s.includes('::')) { const [role, name] = s.split('::'); await p.getByRole(role, { name }).first().click({ timeout: 5000 }); } else await p.locator(s).first().click({ timeout: 5000 }); } catch (e) { console.log('STEP FAIL', s, e.message.split('\n')[0]); } await p.waitForTimeout(900); }
  console.log(p.url());
  console.log(JSON.stringify(await p.evaluate(() => ({ dialogs: [...document.querySelectorAll('[role=dialog],[role=alertdialog],[role=menu]')].filter(e => e.offsetParent || e.getBoundingClientRect().width).map(e => ({ role: e.getAttribute('role'), slot: e.getAttribute('data-slot'), cls: e.className.toString().slice(0, 160), text: e.innerText.slice(0, 200) })), btns: [...document.querySelectorAll('button,a')].filter(x => x.getBoundingClientRect().width > 0).map(x => (x.getAttribute('aria-label') || x.textContent.trim()).slice(0, 26)).filter(Boolean).slice(0, 60).join(' | ') })), null, 1));
  await p.screenshot({ path: __dirname + '/../shots/_explore.png' }); await b.close();
})();
