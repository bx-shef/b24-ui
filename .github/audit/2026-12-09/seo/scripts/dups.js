#!/usr/bin/env node
// node scripts/dups.js — полный проход sitemap двух сайтов библиотек: статусы, дубли title/description, canonical
const { execFileSync } = require('child_process'); const fs = require('fs'); const path = require('path');
const get = u => { try { return execFileSync('curl', ['-sS', '--max-time', '40', '-w', '\n%{http_code}', u], { encoding: 'utf8', maxBuffer: 64e6 }); } catch { return '\n0'; } };
const dec = s => s && s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'");
const res = {};
for (const o of ['https://b24-ui.bx-shef.by', 'https://b24-js-sdk.bx-shef.by']) {
  const locs = [...get(o + '/sitemap.xml').matchAll(/<loc>\s*([^<\s]+)/g)].map(m => m[1]); const rows = [];
  for (const u of locs) { const r = get(u); const i = r.lastIndexOf('\n'); const h = r.slice(0, i); rows.push({ url: u, status: +r.slice(i + 1), title: dec((h.match(/<title[^>]*>([^<]*)/) || [])[1]) || null, desc: dec((h.match(/<meta name="description" content="([^"]*)"/) || [])[1]) || null, canon: (h.match(/<link[^>]*rel="canonical"[^>]*href="([^"]*)"/) || [])[1] || null, h1: (h.replace(/<script[\s\S]*?<\/script>/g, '').match(/<h1\b/g) || []).length }); }
  const grp = k => Object.entries(rows.reduce((m, r) => (r[k] && (m[r[k]] ||= []).push(r.url), m), {})).filter(([, v]) => v.length > 1).map(([t, v]) => ({ [k]: t.slice(0, 100), urls: v }));
  res[o] = { total: rows.length, non200: rows.filter(r => r.status !== 200), noDesc: rows.filter(r => !r.desc).map(r => r.url), canonMismatch: rows.filter(r => r.canon !== r.url).map(r => ({ url: r.url, canon: r.canon })), h1not1: rows.filter(r => r.h1 !== 1).map(r => ({ url: r.url, h1: r.h1 })), dupTitle: grp('title'), dupDesc: grp('desc'), descLong: rows.filter(r => r.desc && [...r.desc].length > 170).length, descShort: rows.filter(r => r.desc && [...r.desc].length < 50).length };
}
fs.writeFileSync(path.resolve(__dirname, '..', 'data', 'dups.json'), JSON.stringify(res, null, 1));
for (const [o, r] of Object.entries(res)) console.log(o, JSON.stringify({ total: r.total, non200: r.non200.length, noDesc: r.noDesc.length, canonMismatch: r.canonMismatch.length, h1not1: r.h1not1, dupTitle: r.dupTitle, dupDesc: r.dupDesc.length, descLong: r.descLong, descShort: r.descShort }, null, 0).slice(0, 3000));
