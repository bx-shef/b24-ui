const { chromium } = require('playwright');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const SITES = {
  dashboard: { base: 'https://dashboard.templates.bx-shef.by', routes: ['/', '/inbox', '/customers', '/settings', '/settings/members', '/settings/notifications', '/settings/security'] },
  'dashboard-vue': { base: 'https://dashboard-vue.templates.bx-shef.by', routes: ['/', '/inbox', '/customers', '/settings', '/settings/members', '/settings/notifications', '/settings/security'] },
  saas: { base: 'https://saas.templates.bx-shef.by', routes: ['/', '/pricing', '/signup', '/login', '/docs', '/blog', '/blog/shift-handover', '/changelog'] },
  landing: { base: 'https://landing.templates.bx-shef.by', routes: ['/', '/offers', '/project', '/renovation'] }
};
const VPS = { d: [1440, 900], t: [768, 1024], m: [390, 844], s: [320, 640] };
const slug = r => r === '/' ? 'home' : r.replace(/^\//, '').replace(/\//g, '-');
async function ctx(browser, vp, theme, dsf = 1) {
  const [width, height] = VPS[vp];
  const c = await browser.newContext({ viewport: { width, height }, colorScheme: theme, deviceScaleFactor: dsf, locale: 'ru-RU', hasTouch: vp === 'm' || vp === 's' });
  await c.addInitScript(t => { try { if (location.hostname.startsWith('landing.')) localStorage.setItem('landing-color-scheme', t); } catch (e) {} }, theme);
  return c;
}
async function open(page, url, { dismiss = true } = {}) {
  await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 }).catch(async () => { await page.goto(url, { waitUntil: 'load', timeout: 60000 }); });
  await page.waitForTimeout(1200);
  if (dismiss) {
    const btn = page.getByRole('button', { name: /^Принять/ }).first();
    if (await btn.count() && await btn.isVisible().catch(() => false)) { await btn.click().catch(() => {}); await page.waitForTimeout(500); }
  }
}
async function themeOf(page) { return page.evaluate(() => document.documentElement.className); }
module.exports = { chromium, ROOT, SITES, VPS, slug, ctx, open, themeOf };
