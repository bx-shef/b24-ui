// node scripts/capture-mkt-states.js <saas|landing> — интерактивные состояния маркетинговых шаблонов
const { chromium, ROOT, SITES, ctx, open } = require('./lib');
const fs = require('fs'); const id = process.argv[2];
(async () => {
  const b = await chromium.launch(); const log = [];
  for (const vp of ['d', 'm']) for (const theme of ['light', 'dark']) {
    const c = await ctx(b, vp, theme); const p = await c.newPage(); const base = SITES[id].base;
    const dir = `${ROOT}/shots/${id}/states`; fs.mkdirSync(dir, { recursive: true });
    const step = async (n, fn, opts = {}) => { try { await fn(); await p.waitForTimeout(900); await p.screenshot({ path: `${dir}/${n}-${vp}-${theme}.png`, ...opts }); log.push({ n, vp, theme, ok: 1 }); } catch (e) { log.push({ n, vp, theme, err: e.message.split('\n')[0].slice(0, 140) }); } await p.keyboard.press('Escape').catch(() => {}); await p.waitForTimeout(200); };
    const T = { timeout: 5000 };
    if (id === 'saas') {
      await open(p, base + '/');
      if (vp === 'm') await step('mobile-menu', async () => { await p.locator('header button').first().click(T); });
      else { await step('about-template', async () => { await p.getByRole('button', { name: /О шаблоне/ }).first().click(T); });
        await step('nav-hover', async () => { await p.locator('header a', { hasText: 'Тарифы' }).first().hover(T); });
        await step('cta-focus', async () => { await p.getByRole('link', { name: 'Начать работу' }).first().focus(T); await p.keyboard.press('Tab'); await p.keyboard.press('Shift+Tab'); }); }
      await step('search', async () => { await p.locator('header button[aria-label*="оиск"], header button:has(svg)').nth(vp === 'm' ? 2 : 1).click(T); });
      await open(p, base + '/pricing');
      await step('pricing-year', async () => { await p.getByRole('tab', { name: 'Год' }).click(T); });
      await step('pricing-card-hover', async () => { await p.getByRole('button', { name: /Выбрать тариф/ }).nth(1).hover(T); });
      await step('pricing-faq', async () => { const f = p.getByRole('button', { name: /Можно ли попробовать/ }); await f.scrollIntoViewIfNeeded(T); await f.click(T); });
      await open(p, base + '/signup');
      await step('signup-errors', async () => { await p.getByRole('button', { name: /Проверить регистрацию/ }).click(T); });
      await step('signup-filled-focus', async () => { await p.locator('input').nth(0).fill('Анна'); await p.locator('input').nth(1).fill('anna@example'); await p.locator('input').nth(2).fill('123'); await p.locator('input').nth(1).focus(); });
      await step('signup-submit', async () => { await p.locator('input').nth(1).fill('anna@example.test'); await p.locator('input').nth(2).fill('demo-pass-123'); await p.getByRole('button', { name: /Проверить регистрацию/ }).click(T); });
      await open(p, base + '/login');
      await step('login-errors', async () => { await p.getByRole('button', { name: /Проверить вход/ }).click(T); });
      await open(p, base + '/docs');
      await step('docs-nav-hover', async () => { if (vp === 'd') await p.locator('aside a, nav a', { hasText: 'Настройка участка' }).first().hover(T); });
      await open(p, base + '/blog');
      await step('blog-card-hover', async () => { await p.locator('article, a:has(h2)').nth(1).hover(T); });
      await step('footer-subscribe', async () => { const i = p.getByPlaceholder(/email/i); await i.scrollIntoViewIfNeeded(T); await i.fill('x'); await p.getByRole('button', { name: /Подписаться/ }).click(T); });
    } else {
      await open(p, base + '/');
      if (vp === 'm') await step('mobile-menu', async () => { await p.locator('header button').last().click(T); });
      await step('templates-menu', async () => { await p.getByRole('button', { name: /Шаблоны/ }).first().click(T); });
      await step('home-cta-bottom', async () => { const e = p.getByText('Запустить свою посадочную?'); await e.scrollIntoViewIfNeeded(T); await p.mouse.wheel(0, 250); });
      await step('home-features', async () => { const e = p.getByText('Весь контур на одном экране'); await e.scrollIntoViewIfNeeded(T); await p.mouse.wheel(0, 300); if (vp === 'd') await p.locator('text=Карта зависимостей').first().hover(T); });
      await open(p, base + '/offers');
      await step('offers-quiz', async () => { const e = p.getByText('Какие работы вам нужны?'); await e.scrollIntoViewIfNeeded(T); await p.getByRole('radio').nth(1).click(T); });
      await step('offers-form-error', async () => { const e = p.getByRole('button', { name: /Отправить заявку/ }); await e.scrollIntoViewIfNeeded(T); await e.click(T); });
      await step('offers-form-sent', async () => { await p.locator('form input[type=email]').fill('test@example.test'); await p.getByRole('button', { name: /Отправить заявку/ }).click(T); });
      await open(p, base + '/project');
      await step('project-hero', async () => {});
      await step('project-steps', async () => { await p.getByText('Этапы заказа').last().scrollIntoViewIfNeeded(T); await p.mouse.wheel(0, 200); });
      await step('project-form', async () => { await p.getByRole('heading', { name: 'Заявка на замер' }).scrollIntoViewIfNeeded(T); await p.mouse.wheel(0, 200); await p.locator('form input[type=email]').focus(); });
      await open(p, base + '/renovation');
      await step('renovation-calc', async () => { await p.getByText('Сколько стоит ремонт комнаты?').scrollIntoViewIfNeeded(T); await p.mouse.wheel(0, 100); await p.getByRole('radio').nth(1).click(T); });
      await step('renovation-compare', async () => { await p.getByText('Комната до и после ремонта').scrollIntoViewIfNeeded(T); await p.mouse.wheel(0, 400); });
    }
    await c.close();
  }
  fs.writeFileSync(`${ROOT}/data/states-${id}.json`, JSON.stringify(log, null, 1));
  console.log(id, log.filter(l => l.err).map(l => `${l.n}/${l.vp}/${l.theme}: ${l.err}`).join('\n'));
  await b.close();
})();
