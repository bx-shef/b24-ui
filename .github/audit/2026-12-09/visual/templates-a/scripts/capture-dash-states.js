// node scripts/capture-dash-states.js <dashboard|dashboard-vue>  — интерактивные состояния
const { chromium, ROOT, SITES, ctx, open } = require('./lib');
const fs = require('fs');
const id = process.argv[2];
(async () => {
  const b = await chromium.launch(); const log = [];
  for (const vp of ['d', 'm']) for (const theme of ['light', 'dark']) {
    const c = await ctx(b, vp, theme); const p = await c.newPage();
    const dir = `${ROOT}/shots/${id}/states`; fs.mkdirSync(dir, { recursive: true });
    const shot = async n => { await p.waitForTimeout(450); await p.screenshot({ path: `${dir}/${n}-${vp}-${theme}.png` }); };
    const step = async (n, fn) => { try { await fn(); await shot(n); log.push({ n, vp, theme, ok: true }); } catch (e) { log.push({ n, vp, theme, err: e.message.split('\n')[0].slice(0, 160) }); } await p.keyboard.press('Escape').catch(() => {}); await p.waitForTimeout(250); };
    const base = SITES[id].base;
    await open(p, base + '/');
    if (vp === 'm') await step('mobile-menu', async () => { await p.locator('button[aria-label*="еню"], button[aria-label*="анел"], header button').first().click(); });
    if (vp === 'd') {
      await step('nav-hover', async () => { await p.locator('nav a', { hasText: 'Клиенты' }).first().hover(); });
      await step('nav-focus', async () => { await p.locator('nav a', { hasText: 'Клиенты' }).first().focus(); await p.keyboard.press('Tab'); await p.keyboard.press('Shift+Tab'); });
      await step('team-menu', async () => { await p.locator('aside button, [data-slot=sidebar] button').first().click(); });
      await step('user-menu', async () => { await p.getByRole('button', { name: /Анна Коваль|Мария Соколова/ }).click(); });
      await step('about-template', async () => { await p.getByRole('button', { name: /О шаблоне/ }).click(); });
      await step('search-palette', async () => { await p.getByRole('button', { name: /Поиск/ }).first().click(); });
      await step('sidebar-collapsed', async () => { await p.locator('[data-slot=navbar] button, header button').first().click(); });
      await p.locator('[data-slot=navbar] button, header button').first().click().catch(() => {}); 
    }
    await open(p, base + '/');
    await step('notifications', async () => { await p.getByRole('button', { name: 'Уведомления' }).click(); });
    await step('create-menu', async () => { await p.getByRole('button', { name: 'Создать' }).click(); });
    await step('date-range', async () => { await p.locator('button', { hasText: /\d{4}/ }).first().click(); });
    await step('period-select', async () => { await p.getByRole('combobox').first().click(); });
    await step('home-table', async () => { await p.locator('table').first().scrollIntoViewIfNeeded(); await p.locator('tbody tr').nth(2).hover(); });
    await step('chart-hover', async () => { const bx = await p.locator('svg, canvas').filter({ has: p.locator('path') }).last().boundingBox(); const ch = p.locator('[aria-label="Выручка"]').first(); await ch.scrollIntoViewIfNeeded(); const r = await ch.boundingBox(); await p.mouse.move(r.x + r.width * 0.4, r.y + r.height * 0.5); });
    await open(p, base + '/customers');
    await step('cust-row-hover', async () => { await p.locator('tbody tr').nth(3).hover(); });
    await step('cust-add-modal', async () => { await p.getByRole('button', { name: /Новый клиент/ }).click(); });
    await step('cust-add-modal-errors', async () => { await p.getByRole('button', { name: /Новый клиент/ }).click(); await p.waitForTimeout(300); await p.getByRole('dialog').locator('button[type=submit]').click(); });
    await step('cust-row-menu', async () => { await p.locator('tbody tr').nth(1).locator('button').last().click(); });
    await step('cust-filter', async () => { await p.getByRole('combobox').first().click(); });
    await step('cust-columns', async () => { await p.getByRole('button', { name: /Столбцы/ }).click(); });
    await step('cust-delete-modal', async () => { await p.getByRole('button', { name: /Удалить/ }).first().click(); });
    await step('cust-search-focus', async () => { await p.getByPlaceholder(/Найти/).click(); await p.keyboard.type('client'); });
    await step('cust-bottom', async () => { await p.locator('tbody tr').last().scrollIntoViewIfNeeded(); await p.mouse.wheel(0, 3000); });
    await open(p, base + '/inbox');
    await step('inbox-mail-open', async () => { await p.locator('text=Уточнение размера').first().click(); });
    await step('inbox-unread-tab', async () => { await p.getByRole('tab', { name: /Непрочитанные/ }).click(); });
    for (const r of ['/settings', '/settings/members', '/settings/notifications', '/settings/security']) {
      await open(p, base + r);
      await step('settings' + r.replace('/settings', '').replace('/', '-') + '-top', async () => {});
      await step('settings' + r.replace('/settings', '').replace('/', '-') + '-bottom', async () => { await p.mouse.move(vp === 'd' ? 800 : 200, 500); await p.mouse.wheel(0, 2000); });
    }
    await open(p, base + '/settings');
    await step('settings-input-focus', async () => { await p.locator('input').nth(0).click(); });
    await open(p, base + '/settings/members');
    await step('members-row-menu', async () => { await p.locator('main li button, [role=list] button, ul button').last().click(); });
    await c.close();
  }
  fs.writeFileSync(`${ROOT}/data/states-${id}.json`, JSON.stringify(log, null, 1));
  console.log(id, log.filter(l => l.err).map(l => `${l.n}/${l.vp}/${l.theme}: ${l.err}`).join('\n'));
  await b.close();
})();
