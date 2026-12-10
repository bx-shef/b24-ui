const { chromium } = require('playwright');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const VPS = { d: [1440, 900], t: [768, 1024], m: [390, 844], s: [320, 640] };
async function launch() { return chromium.launch(); }
async function ctx(browser, vp, theme, dsf = 1) {
  const [width, height] = VPS[vp];
  const c = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dsf, colorScheme: theme, locale: 'ru-RU', ignoreHTTPSErrors: false });
  await c.addInitScript((t) => { try { localStorage.setItem('nuxt-color-mode', t); localStorage.setItem('vueuse-color-scheme', t); } catch (e) {} }, theme);
  return c;
}
async function themeInfo(page) {
  return page.evaluate(() => ({ cls: document.documentElement.className, bg: getComputedStyle(document.body).backgroundColor, overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth }));
}
module.exports = { launch, ctx, themeInfo, VPS, ROOT, shot: (n) => path.join(ROOT, 'shots', n) };
