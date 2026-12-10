const btn = (p, name, exact = false) => p.getByRole('button', { name, exact }).first();
const T = (id) => `https://${id}.templates.bx-shef.by`;
const sidebar = async (p, w) => { if (w < 1024) { const b = p.getByRole('button', { name: /Открыть боковую панель/ }).first(); if (await b.count()) { await b.click(); await p.waitForTimeout(600); } } };
const out = [];
for (const d of ['dashboard', 'dashboard-vue']) {
  const P = d;
  out.push(
    { id: `${d}-customer-add`, product: P, component: 'modal', type: 'form', url: `${T(d)}/customers`, open: p => btn(p, 'Новый клиент').click() },
    { id: `${d}-customer-add-errors`, product: P, component: 'modal', type: 'form', url: `${T(d)}/customers`, fresh: true, open: async p => { await btn(p, 'Новый клиент').click(); await p.waitForTimeout(500); await p.locator('[role=dialog] button[type=submit]').click(); } },
    { id: `${d}-customer-delete`, product: P, component: 'modal', type: 'confirm', url: `${T(d)}/customers`, fresh: true, open: async p => { const b = p.locator('button[aria-haspopup="dialog"]', { hasText: 'Удалить' }).first(); if (!(await b.count())) { await p.locator('tbody [role=checkbox], tbody input[type=checkbox]').first().click(); await p.waitForTimeout(300); } await p.locator('button[aria-haspopup="dialog"]', { hasText: 'Удалить' }).first().click(); } },
    { id: `${d}-customer-details`, product: P, component: 'modal', type: 'plain', url: `${T(d)}/customers`, fresh: true, open: async p => { await p.locator('tbody tr').first().locator('button').last().click(); await p.waitForTimeout(400); await p.getByRole('menuitem', { name: /Карточка клиента|Открыть карточку|Подробн/ }).first().click(); } },
    { id: `${d}-team-create`, product: P, component: 'modal', type: 'form', url: `${T(d)}/customers`, fresh: true, open: async (p, { w }) => { await sidebar(p, w); await p.locator('button:visible').filter({ hasText: /Лавка заказов|Склад|Поддержка|Мастерская|Отдел продаж|Монтажники/ }).first().click(); await p.waitForTimeout(400); await p.getByRole('menuitem', { name: 'Создать команду' }).click(); } },
    { id: `${d}-sidebar-mobile`, product: P, component: 'sidebar', type: 'nav', url: `${T(d)}/customers`, fresh: true, when: ({ w }) => w < 1024, open: async (p, { w }) => sidebar(p, w) },
    { id: `${d}-inbox-compose`, product: P, component: 'modal', type: 'form', url: `${T(d)}/inbox`, fresh: true, open: async p => { await btn(p, 'Написать').click(); } },
    { id: `${d}-inbox-mail-mobile`, product: P, component: 'slideover', type: 'content', url: `${T(d)}/inbox`, fresh: true, when: ({ w }) => w < 1024, open: async p => { await p.locator('.divide-y .cursor-pointer:visible').first().click(); } },
    { id: `${d}-notifications`, product: P, component: 'slideover', type: 'scroll', url: `${T(d)}/`, fresh: true, open: p => btn(p, 'Уведомления').click() },
    { id: `${d}-members-invite`, product: P, component: 'modal', type: 'form', url: `${T(d)}/settings/members`, fresh: true, open: p => btn(p, 'Пригласить').click() },
    { id: `${d}-security-reset`, product: P, component: 'modal', type: 'confirm', url: `${T(d)}/settings/security`, fresh: true, open: p => p.getByRole('button', { name: /Сбросить данные демо|Сбросить демоданные/ }).first().click() },
    { id: `${d}-search`, product: P, component: 'modal', type: 'palette', url: `${T(d)}/customers`, fresh: true, open: async p => { await p.keyboard.press('Control+k'); } }
  );
}
out.push(
  { id: 'chat-model-access', product: 'chat', component: 'modal', type: 'footer', url: `${T('chat')}/`, open: p => btn(p, 'Настройки подключения к модели').click() },
  { id: 'chat-search', product: 'chat', component: 'modal', type: 'palette', url: `${T('chat')}/`, fresh: true, open: p => p.keyboard.press('Control+k') },
  { id: 'chat-sidebar-mobile', product: 'chat', component: 'sidebar', type: 'nav', url: `${T('chat')}/`, fresh: true, when: ({ w }) => w < 1024, open: (p, { w }) => sidebar(p, w) },
  { id: 'chat-vue-model-access', product: 'chat-vue', component: 'modal', type: 'footer', url: `${T('chat-vue')}/`, open: p => btn(p, 'Доступ к модели').click() },
  { id: 'chat-vue-rename', product: 'chat-vue', component: 'modal', type: 'form', url: `${T('chat-vue')}/`, fresh: true, open: async (p, { w }) => { await btn(p, 'Какая погода в Минске?').click(); await p.waitForTimeout(3000); await p.goto('https://chat-vue.templates.bx-shef.by/', { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(800); await sidebar(p, w); await p.waitForTimeout(600); await p.locator('[aria-label="Действия с чатом"]:visible').first().click({ force: true }); await p.waitForTimeout(600); await p.getByRole('menuitem', { name: 'Переименовать' }).click(); } },
  { id: 'chat-vue-delete', product: 'chat-vue', component: 'modal', type: 'confirm', url: `${T('chat-vue')}/`, fresh: true, open: async (p, { w }) => { if (!(await p.locator('[aria-label="Действия с чатом"]').count())) { await btn(p, 'Какая погода в Минске?').click(); await p.waitForTimeout(1500); } await sidebar(p, w); await p.locator('[aria-label="Действия с чатом"]:visible').first().click({ force: true }); await p.waitForTimeout(400); await p.getByRole('menuitem', { name: 'Удалить' }).click(); } },
  { id: 'chat-vue-share', product: 'chat-vue', component: 'modal', type: 'plain', url: `${T('chat-vue')}/`, fresh: true, open: async (p, { w }) => { await sidebar(p, w); await p.getByRole('link', { name: /Без названия/ }).first().click(); await p.waitForTimeout(1200); await btn(p, 'Поделиться чатом').click(); } },
  { id: 'chat-vue-search', product: 'chat-vue', component: 'modal', type: 'palette', url: `${T('chat-vue')}/`, fresh: true, open: p => p.keyboard.press('Control+k') },
  { id: 'calendar-search', product: 'calendar', component: 'modal', type: 'palette', url: `${T('calendar')}/`, fresh: true, open: p => p.keyboard.press('Control+k') },
  { id: 'calendar-event-new', product: 'calendar', component: 'popover', type: 'form', url: `${T('calendar')}/`, fresh: true, open: async p => { await p.locator('button[aria-label="Новое событие"]:visible, button:visible:has-text("Новое событие")').first().click(); await p.waitForTimeout(500); await p.locator('[role=dialog] button:has-text("Новое событие")').first().click(); } },
  { id: 'calendar-menu-mobile', product: 'calendar', component: 'header-menu', type: 'nav', url: `${T('calendar')}/`, fresh: true, when: ({ w }) => w < 1024, open: p => btn(p, 'Открыть меню').click() },
  { id: 'saas-menu-mobile', product: 'saas', component: 'header-menu', type: 'nav', url: `${T('saas')}/`, fresh: true, when: ({ w }) => w < 1024, open: p => btn(p, 'Открыть меню').click() },
  { id: 'saas-search', product: 'saas', component: 'modal', type: 'palette', url: `${T('saas')}/`, fresh: true, open: p => btn(p, 'Поиск по сайту').click() },
  { id: 'landing-menu-mobile', product: 'landing', component: 'header-menu', type: 'nav', url: `${T('landing')}/`, fresh: true, when: ({ w }) => w < 1024, open: p => btn(p, 'Открыть навигацию').click() },
  { id: 'docs-menu-mobile', product: 'docs', component: 'header-menu', type: 'nav', url: `${T('docs')}/`, fresh: true, when: ({ w }) => w < 1024, open: p => btn(p, 'Открыть меню').click() },
  { id: 'docs-search', product: 'docs', component: 'modal', type: 'palette', url: `${T('docs')}/`, fresh: true, open: p => btn(p, 'Поиск по статьям').click() },
  { id: 'b24ui-site-menu-mobile', product: 'b24-ui docs', component: 'header-menu', type: 'nav', url: 'https://b24-ui.bx-shef.by/docs/components/modal/', fresh: true, when: ({ w }) => w < 1024, open: p => btn(p, 'Открыть меню').click() },
  { id: 'b24ui-site-search', product: 'b24-ui docs', component: 'modal', type: 'palette', url: 'https://b24-ui.bx-shef.by/docs/components/modal/', fresh: true, open: p => btn(p, /Поиск/).click() }
);
module.exports = out;
