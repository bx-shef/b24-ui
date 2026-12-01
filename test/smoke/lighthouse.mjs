#!/usr/bin/env node
// Замер Lighthouse трёх сайтов семейства (bx-shef/b24-ui#193). Спецификация — .github/contributing/site-contract.md,
// раздел «Lighthouse»; страницы, бюджеты и таблица — test/smoke/lighthouse-lib.mjs.
//
//     node test/smoke/lighthouse.mjs --site ui|sdk|icons [--url <адрес>] [--runs 3] [--modes mobile,desktop] \
//       [--out <каталог>] [--paths /,/docs/components/button/]
//
// Lighthouse — LIGHTHOUSE (путь к cli.js пакета), иначе `npx -y lighthouse@<LIGHTHOUSE_VERSION>`.
// Chrome — CHROME_PATH (иначе Lighthouse ищет сам). Прогоны по одному: два Chrome рядом портят оценку.
// В каталоге --out: <site>.json (медианы), <site>.md (таблица), html/ — отчёт прогона, ближайшего к медиане.
// Код выхода 1 — нарушен бюджет (бюджеты есть только у ui), 2 — ошибка параметров.
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { BUDGETS, LIGHTHOUSE_VERSION, PAGES, medianOf, summarize, table, violations } from './lighthouse-lib.mjs'

const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, all) => {
  if (a.startsWith('--')) acc.push([a.slice(2), all[i + 1] && !all[i + 1].startsWith('--') ? all[i + 1] : 'true'])
  return acc
}, []))

const site = args.site
const page = PAGES[site]
if (!page) {
  console.error('нужен --site ui|sdk|icons')
  process.exit(2)
}
const base = (args.url ?? page.url).replace(/\/+$/, '')
const runs = Math.max(1, Number(args.runs ?? 3))
const modes = (args.modes ?? 'mobile,desktop').split(',')
const paths = args.paths ? args.paths.split(',') : page.paths
const out = resolve(args.out ?? 'lighthouse')
mkdirSync(join(out, 'html'), { recursive: true })
const tmp = join(out, 'tmp')

const [cmd, pre] = process.env.LIGHTHOUSE
  ? [process.execPath, [resolve(process.env.LIGHTHOUSE)]]
  : ['npx', ['-y', `lighthouse@${LIGHTHOUSE_VERSION}`]]

const slug = p => p.replace(/^\/|\/$/g, '').replace(/[^a-z0-9]+/gi, '-') || 'home'

function lighthouse(url, mode, file) {
  const flags = [
    url, '--quiet', '--output=json', '--output=html', `--output-path=${file}`,
    '--only-categories=performance,accessibility,best-practices,seo',
    '--chrome-flags=--headless=new --no-sandbox --disable-dev-shm-usage',
    '--max-wait-for-load=60000'
  ]
  if (mode === 'desktop') flags.push('--preset=desktop')
  if (process.env.CHROME_PATH) flags.push(`--chrome-path=${process.env.CHROME_PATH}`)
  try {
    execFileSync(cmd, [...pre, ...flags], { stdio: ['ignore', 'ignore', 'pipe'], timeout: 240_000 })
  } catch (e) {
    console.error(`  сбой Lighthouse: ${String(e.stderr || e.message).trim().split('\n').slice(-2).join(' ')}`)
  }
  try {
    return JSON.parse(readFileSync(`${file}.report.json`, 'utf8'))
  } catch {
    return { runtimeError: { code: 'NO_REPORT' } }
  }
}

const rows = []
const failures = []
for (const path of paths) {
  for (const mode of modes) {
    const url = base + path
    const runsOut = []
    mkdirSync(tmp, { recursive: true })
    for (let i = 0; i < runs; i++) {
      const lhr = lighthouse(url, mode, join(tmp, `${i}`))
      const s = summarize(lhr)
      runsOut.push(s)
      console.log(`${site} ${path} ${mode} #${i + 1}: perf ${s.scores.performance ?? '—'} a11y ${s.scores.accessibility ?? '—'} bp ${s.scores['best-practices'] ?? '—'} seo ${s.scores.seo ?? '—'}${s.runtimeError ? ` (${s.runtimeError})` : ''}`)
    }
    const m = medianOf(runsOut)
    if (m.index >= 0) {
      try {
        renameSync(join(tmp, `${m.index}.report.html`), join(out, 'html', `${site}-${slug(path)}-${mode}.html`))
      } catch { /* отчёта нет — в таблице и так прочерк */ }
    }
    rmSync(tmp, { recursive: true, force: true })
    rows.push({ site, path, mode, m, all: runsOut })
    failures.push(...violations(site, path, mode, m))
  }
}

const md = table(rows)
writeFileSync(join(out, `${site}.json`), JSON.stringify({ site, base, lighthouse: LIGHTHOUSE_VERSION, runs, rows, failures }, null, 2))
writeFileSync(join(out, `${site}.md`), `${md}\n`)
console.log(`\n${md}\n`)
if (failures.length) {
  console.log(`бюджет нарушен (${failures.length}):`)
  failures.forEach(f => console.log(`  FAIL ${f}`))
  process.exit(1)
}
console.log(`${site}: ${BUDGETS[site] ? 'в бюджете' : 'отчёт без бюджета'}`)
