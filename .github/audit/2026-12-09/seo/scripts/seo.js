#!/usr/bin/env node
// Перезапускаемый аудит «страница снаружи»: node scripts/seo.js [--no-render]
// Только GET/HEAD к публичным адресам. Результат: data/pages.json, data/sites.json, data/images.json, shots/og-*.{png,jpg}
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const ROOT = path.resolve(__dirname, '..');
const DATA = path.join(ROOT, 'data'), SHOTS = path.join(ROOT, 'shots');
fs.mkdirSync(DATA, { recursive: true }); fs.mkdirSync(SHOTS, { recursive: true });
const TMP = path.join(DATA, '_tmp'); fs.mkdirSync(TMP, { recursive: true });

const T = id => `https://${id}.templates.bx-shef.by`;
const SITES = [
  { id: 'b24-ui', origin: 'https://b24-ui.bx-shef.by', pages: ['/', '/templates/', '/docs/getting-started/installation/nuxt/', '/docs/components/', '/docs/components/button/', '/showcase/'] },
  { id: 'b24-js-sdk', origin: 'https://b24-js-sdk.bx-shef.by', pages: ['/', '/docs/getting-started/installation/nodejs', '/docs/actions', '/docs/actions/call', '/request'] },
  { id: 'b24-icons', origin: 'https://b24-icons.bx-shef.by', pages: ['/', '/icons/', '/ai', '/icons/actions-arrow-down'] },
  { id: 'starter', origin: T('starter'), pages: ['/'] },
  { id: 'starter-vue', origin: T('starter-vue'), pages: ['/'] },
  { id: 'dashboard', origin: T('dashboard'), pages: ['/', '/inbox', '/customers', '/settings'] },
  { id: 'dashboard-vue', origin: T('dashboard-vue'), pages: ['/', '/inbox', '/customers', '/settings'] },
  { id: 'docs', origin: T('docs'), pages: ['/', '/getting-started', '/getting-started/installation', '/guide/start'] },
  { id: 'landing', origin: T('landing'), pages: ['/', '/offers', '/project', '/renovation'] },
  { id: 'saas', origin: T('saas'), pages: ['/', '/pricing', '/blog', '/blog/shift-handover', '/docs/getting-started', '/login'] },
  { id: 'chat', origin: T('chat'), pages: ['/'] },
  { id: 'chat-vue', origin: T('chat-vue'), pages: ['/'] },
  { id: 'calendar', origin: T('calendar'), pages: ['/', '/week/2026-12-08', '/month/2026-12-08', '/list/2026-12-08'] },
  { id: 'editor', origin: T('editor'), pages: ['/'] },
];

let n = 0;
function curl(url, { head = false, follow = false, ua } = {}) {
  const f = path.join(TMP, `b${++n}`), h = f + '.h';
  const args = ['-sS', '--max-time', '40', '-o', f, '-D', h, '-w', '%{http_code}\t%{content_type}\t%{size_download}\t%{url_effective}\t%{redirect_url}'];
  if (head) args.push('-I'); if (follow) args.push('-L'); if (ua) args.push('-A', ua);
  args.push(url);
  let out = '';
  try { out = execFileSync('curl', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); }
  catch (e) { return { url, status: 0, error: String(e.stderr || e.message).trim().slice(0, 200), headers: {}, body: Buffer.alloc(0) }; }
  const [status, ctype, size, eff, redir] = out.split('\t');
  const raw = fs.existsSync(h) ? fs.readFileSync(h, 'utf8') : '';
  // последний блок заголовков (первый — CONNECT прокси)
  const blocks = raw.split(/\r?\n\r?\n/).filter(b => /^HTTP\//.test(b.trim()));
  const last = blocks[blocks.length - 1] || '';
  const headers = {};
  for (const l of last.split(/\r?\n/).slice(1)) { const i = l.indexOf(':'); if (i > 0) { const k = l.slice(0, i).toLowerCase(); headers[k] = headers[k] ? headers[k] + ', ' + l.slice(i + 1).trim() : l.slice(i + 1).trim(); } }
  const body = fs.existsSync(f) ? fs.readFileSync(f) : Buffer.alloc(0);
  try { fs.unlinkSync(f); fs.unlinkSync(h); } catch {}
  return { url, status: +status, ctype, size: +size, effective: eff, redirect: redir, headers, body };
}
const dec = s => s == null ? s : s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ');
function attrs(tag) { const o = {}; const re = /([a-zA-Z:_-]+)\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/g; let m; while ((m = re.exec(tag))) o[m[1].toLowerCase()] = dec(m[3] ?? m[4] ?? m[5]); return o; }
const strip = s => dec(s.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

function parseHtml(html) {
  const r = { meta: {}, links: [], jsonld: [] };
  r.lang = (html.match(/<html[^>]*\blang=["']?([^"'\s>]+)/i) || [])[1] || null;
  const titles = [...html.matchAll(/<title[^>]*>([\s\S]*?)<\/title>/gi)].filter(m => !/<svg[\s\S]*$/.test(html.slice(Math.max(0, m.index - 3000), m.index).replace(/<svg[\s\S]*?<\/svg>/g, '')));
  r.title = titles[0] ? strip(titles[0][1]) : null; r.titleCount = titles.length;
  for (const m of html.matchAll(/<meta\b[^>]*>/gi)) { const a = attrs(m[0]); const k = a.name || a.property || a['http-equiv']; if (k && a.content != null) { (r.meta[k.toLowerCase()] ||= []).push(a.content); } if (a.charset) r.charset = a.charset; }
  for (const m of html.matchAll(/<link\b[^>]*>/gi)) { const a = attrs(m[0]); if (a.rel && /canonical|icon|manifest|alternate|sitemap/i.test(a.rel)) r.links.push({ rel: a.rel, href: a.href, type: a.type, sizes: a.sizes, hreflang: a.hreflang }); }
  const body = html.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<template[\s\S]*?<\/template>/gi, '');
  r.h1 = [...body.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map(m => strip(m[1]).slice(0, 120));
  for (const m of html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try { const j = JSON.parse(m[1]); const types = []; (function w(x) { if (Array.isArray(x)) x.forEach(w); else if (x && typeof x === 'object') { if (x['@type']) types.push([].concat(x['@type']).join('+')); if (x['@graph']) w(x['@graph']); } })(j); r.jsonld.push({ valid: true, types }); }
    catch (e) { r.jsonld.push({ valid: false, error: e.message.slice(0, 80) }); }
  }
  return r;
}
function imgSize(b) {
  if (b.length > 24 && b.readUInt32BE(0) === 0x89504e47) return { type: 'png', w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
  if (b[0] === 0xff && b[1] === 0xd8) { let i = 2; while (i < b.length) { if (b[i] !== 0xff) { i++; continue; } const mk = b[i + 1]; if (mk >= 0xc0 && mk <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(mk)) return { type: 'jpeg', h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) }; i += 2 + b.readUInt16BE(i + 2); } return { type: 'jpeg' }; }
  if (b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP') { const c = b.slice(12, 16).toString(); if (c === 'VP8X') return { type: 'webp', w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) }; if (c === 'VP8 ') return { type: 'webp', w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff }; return { type: 'webp' }; }
  const s = b.slice(0, 300).toString(); if (/<svg/i.test(s)) return { type: 'svg' };
  if (b.slice(0, 4).toString('hex') === '00000100') return { type: 'ico' };
  return { type: 'unknown:' + b.slice(0, 12).toString('hex') };
}
const first = (m, k) => (m[k] || [])[0] ?? null;

const pages = [], sites = [], images = {};
function image(url, tag) {
  if (!url) return null;
  if (images[url]) return images[url];
  const r = curl(url, { follow: true });
  const info = { url, status: r.status, ctype: r.ctype, bytes: r.body.length, sha1: crypto.createHash('sha1').update(r.body).digest('hex').slice(0, 12), ...(r.status === 200 ? imgSize(r.body) : {}) };
  if (r.status === 200 && tag && ['png', 'jpeg', 'webp'].includes(info.type)) { info.file = path.join(SHOTS, `og-${tag}.${info.type === 'jpeg' ? 'jpg' : info.type}`); fs.writeFileSync(info.file, r.body); }
  return (images[url] = info);
}

for (const s of SITES) {
  process.stderr.write(`[${s.id}] `);
  const site = { id: s.id, origin: s.origin };
  for (const p of s.pages) {
    const url = s.origin + p;
    const r = curl(url);
    const html = r.body.toString('utf8');
    const h = parseHtml(html);
    const og = k => first(h.meta, k);
    const canon = h.links.filter(l => /canonical/i.test(l.rel)).map(l => l.href);
    const pg = {
      site: s.id, path: p, url, status: r.status, ctype: r.ctype, redirect: r.redirect || null, bytes: r.size,
      xRobots: r.headers['x-robots-tag'] || null, lang: h.lang, title: h.title, titleLen: h.title ? [...h.title].length : 0, titleCount: h.titleCount,
      description: og('description'), descLen: og('description') ? [...og('description')].length : 0, descCount: (h.meta.description || []).length,
      canonical: canon, canonicalSelf: canon.length === 1 && canon[0] === url, robots: og('robots'), h1Static: h.h1,
      og: { title: og('og:title'), description: og('og:description'), image: og('og:image'), url: og('og:url'), type: og('og:type'), site_name: og('og:site_name'), locale: og('og:locale'), 'image:width': og('og:image:width'), 'image:height': og('og:image:height'), 'image:alt': og('og:image:alt') },
      twitter: { card: og('twitter:card'), title: og('twitter:title'), description: og('twitter:description'), image: og('twitter:image') },
      themeColor: h.meta['theme-color'] || null, jsonld: h.jsonld,
      icons: h.links.filter(l => /icon|manifest/i.test(l.rel)), alternates: h.links.filter(l => /alternate/i.test(l.rel)),
    };
    const tag = `${s.id}${p === '/' ? '' : p.replace(/[^a-z0-9]+/gi, '_').replace(/_$/, '')}`;
    if (pg.og.image) { const abs = new URL(pg.og.image, url).href; pg.ogImage = image(abs, tag); pg.ogImageAbsolute = /^https?:\/\//.test(pg.og.image); }
    if (pg.twitter.image && pg.twitter.image !== pg.og.image) pg.twImage = image(new URL(pg.twitter.image, url).href, tag + '-tw');
    if (p === '/') {
      site.icons = pg.icons.map(l => { const r2 = curl(new URL(l.href, url).href, { follow: true }); return { rel: l.rel, href: l.href, sizes: l.sizes, status: r2.status, ctype: r2.ctype, bytes: r2.body.length, ...(r2.status === 200 && !/manifest/.test(l.rel) ? imgSize(r2.body) : {}), ...(/manifest/.test(l.rel) && r2.status === 200 ? { manifest: (() => { try { const j = JSON.parse(r2.body.toString()); return { name: j.name, short_name: j.short_name, lang: j.lang, icons: (j.icons || []).length, theme_color: j.theme_color }; } catch (e) { return { invalid: e.message.slice(0, 60) }; } })() } : {}) }; });
      const fav = curl(s.origin + '/favicon.ico'); site.faviconIco = { status: fav.status, ctype: fav.ctype, bytes: fav.body.length, type: fav.status === 200 ? imgSize(fav.body).type : null };
    }
    pages.push(pg);
  }
  // robots / sitemap
  const rb = curl(s.origin + '/robots.txt'); const rbt = rb.body.toString('utf8');
  site.robots = { status: rb.status, ctype: rb.ctype, text: rb.status === 200 ? rbt.slice(0, 1500) : null, isHtml: /<html/i.test(rbt), sitemaps: [...rbt.matchAll(/^sitemap:\s*(\S+)/gim)].map(m => m[1]), disallowAll: /^user-agent:\s*\*\s*[\r\n]+(?:(?!user-agent).*[\r\n]+)*?disallow:\s*\/\s*$/im.test(rbt) };
  const sm = curl(s.origin + '/sitemap.xml'); const smt = sm.body.toString('utf8');
  let locs = [...smt.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map(m => dec(m[1]));
  const isIndex = /<sitemapindex/i.test(smt); let children = [];
  if (isIndex) { children = locs; locs = []; for (const c of children.slice(0, 5)) { const cr = curl(c); locs.push(...[...cr.body.toString().matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map(m => dec(m[1]))); } }
  const foreign = locs.filter(u => !u.startsWith(s.origin + '/') && u !== s.origin);
  // выборка до 30: равномерно
  const step = Math.max(1, Math.floor(locs.length / 30)); const sample = locs.filter((_, i) => i % step === 0).slice(0, 30);
  const checked = sample.map(u => { const r = curl(u); const hh = r.status === 200 ? parseHtml(r.body.toString('utf8')) : null; const c = hh ? hh.links.filter(l => /canonical/i.test(l.rel)).map(l => l.href)[0] || null : null; return { url: u, status: r.status, redirect: r.redirect || null, canonical: c, canonicalSelf: c === u, robots: hh ? first(hh.meta, 'robots') : null, title: hh ? hh.title : null, description: hh ? first(hh.meta, 'description') : null }; });
  site.sitemap = { status: sm.status, ctype: sm.ctype, isIndex, children, count: locs.length, foreign: foreign.slice(0, 10), foreignCount: foreign.length, hasLastmod: /<lastmod>/.test(smt), trailingSlash: locs.filter(u => u.endsWith('/') && u !== s.origin + '/').length, checked, non200: checked.filter(c => c.status !== 200), canonMismatch: checked.filter(c => c.status === 200 && !c.canonicalSelf).map(c => ({ url: c.url, canonical: c.canonical })), dupTitles: (() => { const m = {}; checked.forEach(c => { if (c.title) (m[c.title] ||= []).push(c.url); }); return Object.entries(m).filter(([, v]) => v.length > 1).map(([t, v]) => ({ title: t, n: v.length, ex: v.slice(0, 3) })); })(), dupDesc: (() => { const m = {}; checked.forEach(c => { if (c.description) (m[c.description] ||= []).push(c.url); }); return Object.entries(m).filter(([, v]) => v.length > 1).map(([t, v]) => ({ description: t.slice(0, 80), n: v.length, ex: v.slice(0, 3) })); })(), noDesc: checked.filter(c => c.status === 200 && !c.description).map(c => c.url) };
  // llms
  site.llms = {};
  for (const f of ['llms.txt', 'llms-full.txt']) {
    const r = curl(s.origin + '/' + f); const t = r.body.toString('utf8');
    const o = { status: r.status, ctype: r.ctype, bytes: r.body.length };
    if (r.status === 200) {
      o.isHtml = /<!doctype html|<html/i.test(t.slice(0, 500)); o.badUtf8 = t.includes('�'); o.charsetInHeader = /charset=utf-8/i.test(r.ctype || '');
      o.h1 = (t.match(/^# (.+)$/m) || [])[1] || null; o.h2 = [...t.matchAll(/^## (.+)$/gm)].map(m => m[1]).slice(0, 12);
      o.cyrillicShare = +((t.match(/[А-Яа-яЁё]/g) || []).length / Math.max(1, (t.match(/[A-Za-zА-Яа-яЁё]/g) || []).length)).toFixed(2);
      const links = [...new Set([...t.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)].map(m => m[1]).concat([...t.matchAll(/(?<![(\w])(https?:\/\/[^\s)>\]"'`]+)/g)].map(m => m[1].replace(/[.,;:]+$/, ''))))];
      o.linkCount = links.length; o.foreignHostLinks = links.filter(u => { try { return /bx-shef\.by$/.test(new URL(u).hostname) && new URL(u).origin !== s.origin; } catch { return false; } }).slice(0, 8);
      if (f === 'llms.txt') { const st = Math.max(1, Math.floor(links.length / 12)); o.linkCheck = links.filter((_, i) => i % st === 0).slice(0, 12).map(u => { const rr = curl(u, { follow: true }); return { url: u, status: rr.status, ctype: rr.ctype }; }); o.broken = o.linkCheck.filter(l => l.status !== 200); }
      fs.writeFileSync(path.join(DATA, `llms-${s.id}${f === 'llms.txt' ? '' : '-full'}.txt`), t.slice(0, 200000));
    }
    site.llms[f] = o;
  }
  // статусы
  const nf = curl(s.origin + '/__seo-audit-missing-' + 'x9z/'); const nfh = parseHtml(nf.body.toString('utf8'));
  site.notFound = { status: nf.status, title: nfh.title, robots: first(nfh.meta, 'robots'), canonical: nfh.links.filter(l => /canonical/i.test(l.rel)).map(l => l.href) };
  const nf2 = curl(s.origin + '/__seo-audit-missing.png'); site.notFoundAsset = { status: nf2.status, ctype: nf2.ctype };
  const host = new URL(s.origin).host;
  const hp = curl('http://' + host + '/'); site.http = { status: hp.status, location: hp.headers.location || null, error: hp.error || null };
  const ww = curl('https://www.' + host + '/'); site.www = { status: ww.status, location: ww.headers.location || null, error: ww.error || null };
  // слэш на конце: внутренняя страница с/без
  const inner = s.pages.find(p => p !== '/');
  if (inner) { const alt = inner.endsWith('/') ? inner.slice(0, -1) : inner + '/'; const a = curl(s.origin + alt); const ah = parseHtml(a.body.toString('utf8')); site.slashVariant = { tested: alt, status: a.status, location: a.headers.location || null, canonical: ah.links.filter(l => /canonical/i.test(l.rel)).map(l => l.href)[0] || null }; }
  site.security = { hsts: !!curl(s.origin + '/', { head: true }).headers['strict-transport-security'] };
  sites.push(site);
}
process.stderr.write('\n');

// Отрисованный DOM (H1, title после гидратации) — для SPA
if (!process.argv.includes('--no-render')) {
  (async () => {
    let pw; try { pw = require('playwright'); } catch { console.error('playwright недоступен — проход отрисовки пропущен'); return save(); }
    const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
    const browser = await pw.chromium.launch(proxy ? { proxy: { server: proxy } } : {});
    const ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1440, height: 900 }, locale: 'ru-RU' });
    for (const pg of pages) {
      const page = await ctx.newPage();
      try {
        await page.goto(pg.url, { waitUntil: 'domcontentloaded', timeout: 45000 }); await page.waitForTimeout(2500);
        pg.rendered = await page.evaluate(() => ({ url: location.href, title: document.title, lang: document.documentElement.lang, h1: [...document.querySelectorAll('h1')].map(e => ({ text: e.innerText.trim().slice(0, 100), visible: !!(e.offsetWidth || e.offsetHeight), srOnly: e.className.includes('sr-only') })), canonical: [...document.querySelectorAll('link[rel=canonical]')].map(e => e.href), description: document.querySelector('meta[name=description]')?.content || null, ogTitle: document.querySelector('meta[property="og:title"]')?.content || null }));
      } catch (e) { pg.rendered = { error: e.message.slice(0, 120) }; }
      await page.close();
    }
    await browser.close(); save();
  })();
} else save();

function save() {
  fs.writeFileSync(path.join(DATA, 'pages.json'), JSON.stringify(pages, null, 1));
  fs.writeFileSync(path.join(DATA, 'sites.json'), JSON.stringify(sites, null, 1));
  fs.writeFileSync(path.join(DATA, 'images.json'), JSON.stringify(Object.values(images), null, 1));
  try { fs.rmSync(TMP, { recursive: true }); } catch {}
  console.log(`pages=${pages.length} sites=${sites.length} images=${Object.keys(images).length} → ${DATA}`);
}
