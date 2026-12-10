#!/usr/bin/env node
// node scripts/readme.js — README из origin/main локальных клонов + метаданные репозитория (gh api, только GET)
const { execFileSync } = require('child_process'); const fs = require('fs'); const path = require('path');
const BASE = '/home/user/bx-shef'; const OUT = path.resolve(__dirname, '..', 'data');
const ids = ['starter', 'starter-vue', 'dashboard', 'dashboard-vue', 'docs', 'landing', 'saas', 'chat', 'chat-vue', 'calendar', 'editor'];
const R = [{ id: 'b24-ui', dir: 'b24-ui', repo: 'bx-shef/b24-ui' }, { id: 'b24-js-sdk', dir: 'b24-js-sdk', repo: 'bx-shef/b24-js-sdk' }, { id: 'b24-icons', dir: 'b24-icons', repo: 'bx-shef/b24-icons' }, ...ids.map(i => ({ id: i, dir: 'templates/' + i, repo: 'bx-shef/b24-ui-template-' + i }))];
const sh = (c, a, o = {}) => { try { return execFileSync(c, a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64e6, ...o }); } catch (e) { return null; } };
const show = (d, p) => sh('git', ['-C', path.join(BASE, d), 'show', 'origin/main:' + p]);
const status = u => { const o = sh('curl', ['-sS', '-L', '--max-time', '30', '-o', '/dev/null', '-w', '%{http_code}', u]); return o ? +o : 0; };
const out = [];
for (const r of R) {
  const fetched = sh('git', ['-C', path.join(BASE, r.dir), 'fetch', '--depth', '5', 'origin', 'main']) !== null;
  const md = show(r.dir, 'README.md') || ''; const pkg = JSON.parse(show(r.dir, 'package.json') || '{}');
  const files = (sh('git', ['-C', path.join(BASE, r.dir), 'ls-tree', '--name-only', 'origin/main']) || '').split('\n');
  const envEx = show(r.dir, '.env.example') || ''; const envNames = [...envEx.matchAll(/^#?\s*([A-Z][A-Z0-9_]{2,})=/gm)].map(m => m[1]);
  const lines = md.split('\n'); const firstPara = lines.filter(l => l.trim() && !/^(#|!\[|\[!\[|<|>|\|)/.test(l.trim()))[0] || null;
  const code = [...md.matchAll(/```[a-z]*\n([\s\S]*?)```/g)].map(m => m[1]).join('\n');
  const cmds = [...new Set([...(code + '\n' + md).matchAll(/\b(?:pnpm|npm|yarn|bun)(?: run)? ([a-z][\w:.-]*)/g)].map(m => m[1]))].filter(c => !['install', 'i', 'ci', 'add', 'dlx', 'create', 'exec', 'run', 'x', 'approve-builds', 'audit', 'update', 'store', 'view', 'publish', 'pack', 'link', 'remove', 'up'].includes(c));
  const scripts = Object.keys(pkg.scripts || {});
  const links = [...new Set([...md.matchAll(/https?:\/\/[^\s)>\]"'`]+/g)].map(m => m[0].replace(/[.,;:]+$/, '')))];
  const own = links.filter(u => /bx-shef\.by/.test(u));
  const gh = JSON.parse(sh('gh', ['api', 'repos/' + r.repo]) || 'null');
  const dep = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
  out.push({
    id: r.id, repo: r.repo, fetched, head: (sh('git', ['-C', path.join(BASE, r.dir), 'log', 'origin/main', '-1', '--format=%h %cs']) || '').trim(),
    readme: { bytes: md.length, lines: lines.length, h1: (md.match(/^# (.+)$/m) || [])[1] || null, h2: [...md.matchAll(/^## (.+)$/gm)].map(m => m[1]), firstPara: firstPara && firstPara.slice(0, 260), cyrShare: +((md.match(/[А-Яа-яЁё]/g) || []).length / Math.max(1, (md.match(/[A-Za-zА-Яа-яЁё]/g) || []).length)).toFixed(2),
      images: [...md.matchAll(/!\[[^\]]*\]\(([^)\s]+)/g)].map(m => m[1]).concat([...md.matchAll(/<img[^>]*src="([^"]+)"/g)].map(m => m[1])), ownLinks: own.map(u => ({ url: u, status: status(u) })),
      cmds, cmdsMissingInPkg: cmds.filter(c => !scripts.includes(c)), nodeMentions: [...new Set([...md.matchAll(/Node(?:\.js)?\s*(?:версии\s*)?[≥>=^v ]*\s*(\d+(?:\.\d+)*)/gi)].map(m => m[1]))], pnpmMentions: [...new Set([...md.matchAll(/pnpm\s*[≥>=^v@ ]*\s*(\d+(?:\.\d+)*)/gi)].map(m => m[1]))],
      envInReadme: [...new Set([...md.matchAll(/\b((?:NUXT|VITE|AI|OPENAI|ANTHROPIC|GITHUB|DATABASE|PARTYKIT|BLOB|B24|BITRIX|TEMPLATE|PUBLIC|LLM|MODEL|S3|REDIS|SESSION)_[A-Z0-9_]+|[A-Z]{3,}_(?:URL|KEY|TOKEN|SECRET|HOST|ID|MODEL))\b/g)].map(m => m[1]))],
      mentionsLicense: /licen[sc]e|лиценз/i.test(md), mentionsB24uiVersion: [...new Set([...md.matchAll(/b24ui[^\n]{0,40}?(\d+\.\d+\.\d+)/g)].map(m => m[1]))], hasCatalogLink: /b24-ui\.bx-shef\.by\/templates/.test(md), hasDocsLink: /b24-ui\.bx-shef\.by\/docs|b24-js-sdk\.bx-shef\.by\/docs|b24-ui\.bx-shef\.by\/?[)\s]/.test(md) },
    pkg: { name: pkg.name, version: pkg.version, private: pkg.private, license: pkg.license, engines: pkg.engines || null, packageManager: pkg.packageManager || null, scripts, b24ui: dep['@bxshefby/b24ui-nuxt'] || null, b24jssdk: dep['@bxshefby/b24jssdk'] || null, nuxt: dep.nuxt || null, vue: dep.vue || null },
    files: { license: files.filter(f => /^licen[sc]e/i.test(f)), envExample: files.includes('.env.example'), nvmrc: (show(r.dir, '.nvmrc') || '').trim() || null, nodeVersionFile: (show(r.dir, '.node-version') || '').trim() || null, docker: files.filter(f => /docker|compose/i.test(f)) },
    envExampleNames: envNames, envNotInReadme: envNames.filter(n => !md.includes(n)),
    github: gh && { description: gh.description, homepage: gh.homepage, topics: gh.topics, license: gh.license && gh.license.spdx_id, is_template: gh.is_template, archived: gh.archived, default_branch: gh.default_branch, visibility: gh.visibility, has_issues: gh.has_issues },
  });
  process.stderr.write(r.id + ' ');
}
fs.writeFileSync(path.join(OUT, 'readme.json'), JSON.stringify(out, null, 1)); console.log('\nreadme.json', out.length);
