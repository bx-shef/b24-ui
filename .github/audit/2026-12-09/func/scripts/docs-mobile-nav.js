const { open, shot, sleep } = require('./lib');
(async () => { const { browser, page } = await open('mobile'); page.setDefaultTimeout(6000);
  await page.goto('https://docs.templates.bx-shef.by/getting-started', { waitUntil: 'load' }); await sleep(2500);
  const btns = await page.$$eval('header button', b => b.filter(x => x.offsetParent).map(x => x.getAttribute('aria-label') || x.innerText));
  await page.locator('header button:visible').first().click(); await sleep(800);
  await page.getByRole('link', { name: 'Передача смены' }).last().click(); await sleep(1500);
  console.log(JSON.stringify({ btns, url: page.url(), h1: await page.locator('h1').first().innerText(), menuClosed: !(await page.getByRole('link', { name: 'Открытие смены' }).last().isVisible().catch(() => false)) }));
  await shot(page, 'docs-mobile-nav-landed'); await browser.close(); })().catch(e => console.log('ERR', String(e).split('\n')[0]));
