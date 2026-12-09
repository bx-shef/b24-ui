#!/usr/bin/env node
// node scripts/matrix.js — сводит data/pages.json, sites.json, readme.json в data/matrix.json (ok / дефект / нет / не проверено)
const fs = require('fs'); const path = require('path'); const D = path.resolve(__dirname, '..', 'data');
const P = require(D + '/pages.json'), S = require(D + '/sites.json'), R = fs.existsSync(D + '/readme.json') ? require(D + '/readme.json') : [];
const OK = 'ok', BAD = 'дефект', NO = 'нет', NA = 'не проверено';
const M = {};
for (const s of S) {
  const pg = P.filter(p => p.site === s.id), ok200 = pg.filter(p => p.status === 200), home = pg[0], r = R.find(x => x.id === s.id) || {}, why = {};
  const set = (k, v, note) => { (M[s.id] ||= {})[k] = note ? { status: v, note } : { status: v }; };
  const titles = ok200.map(p => p.title), descs = ok200.map(p => p.description);
  const dupT = new Set(titles).size < titles.length, dupD = new Set(descs).size < descs.length, miss = ok200.some(p => !p.title || !p.description);
  const dblBrand = ok200.filter(p => /(· [^·]+) \1$/.test(' ' + p.title || ''));
  set('title_description', miss || dupT || dupD || dblBrand.length ? BAD : OK, [miss && 'нет title/description', dupT && 'одинаковый title на страницах', dupD && 'одинаковое description', dblBrand.length && 'повтор бренда: ' + dblBrand[0].title].filter(Boolean).join('; '));
  set('html_lang', ok200.every(p => p.lang === 'ru') ? OK : BAD);
  const noCanon = ok200.filter(p => !p.canonical.length), notSelf = ok200.filter(p => p.canonical.length && !p.canonicalSelf && p.canonical[0].replace(/\/$/, '') !== p.url.replace(/\/$/, ''));
  const slashDup = s.slashVariant && s.slashVariant.status === 200 && s.slashVariant.canonical && s.slashVariant.canonical.endsWith(s.slashVariant.tested);
  set('canonical', noCanon.length ? (noCanon.length === ok200.length ? NO : BAD) : notSelf.length || slashDup ? BAD : OK, [notSelf.length && `в исходном HTML canonical ${notSelf.length} внутр. страниц → ${notSelf[0].canonical[0]}`, slashDup && `вариант со слэшем ${s.slashVariant.tested} отдаёт 200 и canonical на себя`].filter(Boolean).join('; '));
  const h1bad = ok200.filter(p => p.h1Static.length !== 1), h1r = ok200.filter(p => p.rendered && p.rendered.h1 && p.rendered.h1.length !== 1);
  set('h1', h1bad.length || h1r.length ? BAD : OK, h1bad.map(p => `${p.path}: в HTML ${p.h1Static.length}`).join('; '));
  const need = ['title', 'description', 'image', 'url', 'type', 'site_name', 'locale'], lack = [...new Set(ok200.flatMap(p => need.filter(k => !p.og[k])))], urlBad = ok200.filter(p => p.og.url && p.og.url.replace(/\/$/, '') !== p.url.replace(/\/$/, ''));
  set('og_tags', lack.length || urlBad.length ? BAD : OK, [lack.length && 'нет og:' + lack.join(', og:'), urlBad.length && `og:url ${urlBad.length} стр. указывает на ${urlBad[0].og.url}`].filter(Boolean).join('; '));
  const imgs = ok200.map(p => p.ogImage).filter(Boolean), ibad = imgs.filter(i => i.status !== 200 || i.w !== 1200 || i.h !== 630);
  set('og_image', !imgs.length ? NO : ibad.length ? BAD : OK, ibad.map(i => `${i.url} ${i.status} ${i.w}×${i.h}`).join('; '));
  set('twitter_card', ok200.every(p => p.twitter.card === 'summary_large_image') ? OK : ok200.some(p => p.twitter.card) ? BAD : NO);
  const sm = s.sitemap;
  set('robots_txt', s.robots.status === 200 && !s.robots.isHtml && s.robots.sitemaps.length ? (s.robots.disallowAll ? BAD : OK) : BAD);
  set('sitemap', sm.status !== 200 ? NO : sm.non200.length || sm.foreignCount ? BAD : OK, sm.non200.map(x => `${x.url} → ${x.status}`).join('; ') + ` (проверено ${sm.checked.length} из ${sm.count})`);
  const closed = ok200.filter(p => /noindex/.test((p.robots || '') + (p.xRobots || '')));
  set('indexing', s.robots.disallowAll ? BAD : OK, closed.length ? 'noindex: ' + closed.map(p => p.path).join(', ') : 'открыт');
  const l = s.llms['llms.txt'], lf = s.llms['llms-full.txt'];
  set('llms_txt', l.status !== 200 || l.isHtml ? NO : l.badUtf8 || !l.charsetInHeader ? BAD : OK, [!l.charsetInHeader && `Content-Type ${l.ctype} без charset`].filter(Boolean).join('; '));
  set('llms_full_txt', lf.status === 200 && !lf.isHtml ? OK : lf.status === 200 ? BAD : NO, lf.status === 200 && lf.isHtml ? 'отдаётся HTML-оболочка со статусом 200' : lf.status === 200 ? '' : String(lf.status));
  const jl = ok200.flatMap(p => p.jsonld); set('json_ld', !jl.length ? NO : jl.some(j => !j.valid) ? BAD : OK, [...new Set(jl.flatMap(j => j.types || []))].join(', '));
  const fav = s.faviconIco, favOk = fav.status === 200 && fav.type === 'ico', linkIcon = (s.icons || []).filter(i => /icon/.test(i.rel) && i.status === 200), apple = (s.icons || []).some(i => /apple/.test(i.rel));
  set('favicon', favOk || linkIcon.length ? (apple ? OK : BAD) : BAD, favOk || linkIcon.length ? (apple ? '' : 'нет apple-touch-icon и manifest') : `/favicon.ico: ${fav.status} ${fav.ctype}, ${fav.bytes} байт — не значок; link rel=icon нет`);
  set('theme_color', home && home.themeColor || ok200.some(p => p.themeColor) ? OK : NO);
  set('status_404', s.notFound.status === 404 ? OK : BAD, 'неизвестный адрес → ' + s.notFound.status);
  set('http_to_https', s.http.status === 301 && /^https:/.test(s.http.location || '') ? OK : BAD);
  set('www', s.www.status ? (s.www.status < 400 ? OK : BAD) : NA, s.www.error || '');
  if (r.readme) {
    const m = r.readme, g = r.github || {}, probs = [];
    if (!m.firstPara || /^\[Открыть демо\]/.test(m.firstPara)) probs.push('назначение не в первом абзаце');
    if (m.cmdsMissingInPkg.filter(c => c !== 'version').length) probs.push('команды без скрипта: ' + m.cmdsMissingInPkg.join(','));
    if (m.ownLinks.some(x => x.status !== 200 && x.status !== 405)) probs.push('битые ссылки');
    if (r.envNotInReadme.length && r.files.envExample && !s.id.startsWith('b24-')) probs.push(`в README нет ${r.envNotInReadme.length} переменных из .env.example`);
    set('readme', probs.length ? BAD : OK, probs.join('; '));
    const gp = []; if (!g.homepage) gp.push('homepage пуст'); if (!(g.topics || []).length) gp.push('topics пусты'); if (g.license === 'NOASSERTION') gp.push('лицензия не распознана GitHub');
    set('github_meta', gp.length ? BAD : OK, gp.join('; '));
  } else { set('readme', NA); set('github_meta', NA); }
}
// Ручные оценки по просмотру картинок и сверке с исходниками (см. отчёт)
const man = (id, k, status, note) => { M[id][k] = { status, note, manual: true }; };
for (const id of ['chat', 'chat-vue', 'calendar', 'dashboard', 'dashboard-vue', 'editor']) man(id, 'og_image_content', 'дефект', 'снимок экрана приложения: в превью текст нечитаем, названия продукта нет');
man('landing', 'og_image_content', 'дефект', '/renovation («Светлый метр») отдаёт og-offers.png с кухней «Форма дерева»');
man('saas', 'og_image_content', 'дефект', '/blog/shift-handover: картинка 1280×720 при заявленных 1200×630, на ней экран документации');
for (const id of ['b24-ui', 'b24-js-sdk', 'starter', 'starter-vue', 'docs']) man(id, 'og_image_content', 'ok', 'просмотрено: читаемо, по-русски, соответствует продукту');
man('b24-icons', 'og_image_content', 'нет', 'og:image отсутствует');
for (const id of ['dashboard', 'chat', 'chat-vue', 'calendar', 'editor']) { const c = M[id].github_meta; c.status = 'дефект'; c.note = (c.note ? c.note + '; ' : '') + 'description расходится с демо и README'; }
fs.writeFileSync(D + '/matrix.json', JSON.stringify(M, null, 1));
const cols = Object.keys(M['b24-ui']).concat('og_image_content').filter((v, i, a) => a.indexOf(v) === i); const sym = { ok: '+', 'дефект': 'D', 'нет': '-', 'не проверено': '?' };
console.log('продукт'.padEnd(14) + cols.map(c => c.slice(0, 9).padEnd(10)).join(''));
for (const [id, row] of Object.entries(M)) console.log(id.padEnd(14) + cols.map(c => (sym[(row[c] || {}).status] || ' ').padEnd(10)).join(''));
for (const [id, row] of Object.entries(M)) for (const [k, v] of Object.entries(row)) if (v.status !== 'ok' && v.note) console.log(`${id}.${k}: ${v.status} — ${v.note}`);
