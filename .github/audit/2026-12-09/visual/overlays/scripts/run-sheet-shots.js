// Пересъёмка отобранных окон с deviceScaleFactor 2 для листов сравнения (shots2x/, data/sheet-<vp>.json)
const { run } = require('./lib.js');
const all = [...require('./sc-docs.js'), ...require('./sc-templates.js')];
const ids = ['docs-modal-title', 'docs-modal-footer-slot', 'docs-modal-programmatic', 'docs-modal-nested-level2', 'docs-modal-scrollable', 'docs-modal-fullscreen', 'docs-modal-marketing', 'docs-modal-sales', 'docs-drawer-responsive',
  'docs-slideover-footer-slot', 'docs-slideover-inset', 'docs-slideover-simple-list', 'docs-slideover-title', 'docs-drawer-footer-slot', 'docs-drawer-title', 'docs-drawer-direction', 'docs-drawer-inset',
  'dashboard-customer-add', 'dashboard-customer-add-errors', 'dashboard-customer-delete', 'dashboard-customer-details', 'dashboard-team-create', 'dashboard-inbox-compose', 'dashboard-members-invite', 'dashboard-security-reset', 'dashboard-notifications', 'dashboard-sidebar-mobile', 'dashboard-inbox-mail-mobile', 'dashboard-search',
  'dashboard-vue-security-reset', 'dashboard-vue-team-create', 'chat-model-access', 'chat-vue-model-access', 'chat-vue-rename', 'chat-vue-delete', 'calendar-menu-mobile', 'saas-menu-mobile', 'b24ui-site-menu-mobile', 'calendar-event-new'];
const sc = all.filter(s => ids.includes(s.id));
const [vp, theme] = [process.argv[2], process.argv[3] || 'light'];
run(sc, { viewports: [vp], themes: [theme], outName: `sheet-${vp}-${theme}.json`, dsf: 2, shotDir: 'shots2x' });
