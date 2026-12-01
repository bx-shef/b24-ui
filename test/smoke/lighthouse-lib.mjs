// Чистая логика замера Lighthouse (bx-shef/b24-ui#193): страницы, медиана, бюджеты, таблица.
// Без браузера и сети — её держит test/utils/lighthouse-budgets.spec.ts. Запуск — test/smoke/lighthouse.mjs,
// спецификация — .github/contributing/site-contract.md, раздел «Lighthouse».

/** Версия Lighthouse — одна на скрипт и ночной прогон (workflow читает её отсюда). */
export const LIGHTHOUSE_VERSION = '12.8.2'

export const CATEGORIES = ['performance', 'accessibility', 'best-practices', 'seo']

/**
 * Страницы замера: главная и две самые тяжёлые. UI — компоненты из #148 (Table — ~9 МБ HTML), SDK — самые
 * большие по HTML (batch ~1 МБ, limiters ~0,8 МБ), Icons — каталог (~0,3 МБ) и страница иконки.
 */
export const PAGES = {
  ui: { url: 'https://b24-ui.bx-shef.by', paths: ['/', '/docs/components/button/', '/docs/components/table/'] },
  sdk: { url: 'https://b24-js-sdk.bx-shef.by', paths: ['/', '/docs/actions/batch', '/docs/tools/limiters'] },
  icons: { url: 'https://b24-icons.bx-shef.by', paths: ['/', '/icons/', '/icons/common-service-viber'] }
}

/**
 * Бюджеты — только b24-ui (SDK и Icons — отчёт без падения: их чинят в своих репозиториях).
 * performance — медиана базовой линии 2026-12-01 минус 10 пунктов (мобильная оценка шумит на ±5);
 * accessibility, best-practices, seo — не ниже FLOOR (90). Ключ — путь, внутри — mobile/desktop.
 * Table: accessibility 89 в базовой линии (button-name ×4, color-contrast, target-size) — порог 85, пока не
 * починили; починили — убрать переопределение, чтобы снова действовал общий порог 90.
 */
export const BUDGETS = {
  ui: {
    '/': { mobile: { performance: 63 }, desktop: { performance: 86 } },
    '/docs/components/button/': { mobile: { performance: 34 }, desktop: { performance: 57 } },
    '/docs/components/table/': { mobile: { performance: 29, accessibility: 85 }, desktop: { performance: 44, accessibility: 85 } }
  }
}
export const FLOOR = { 'accessibility': 90, 'best-practices': 90, 'seo': 90 }

const median = (xs) => {
  const s = xs.filter(x => typeof x === 'number' && Number.isFinite(x)).sort((a, b) => a - b)
  if (!s.length) return null
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

/** Короткая выжимка одного отчёта Lighthouse (LHR). Баллы — 0–100, null — категория не посчиталась. */
export function summarize(lhr) {
  const score = id => lhr.categories?.[id]?.score == null ? null : Math.round(lhr.categories[id].score * 100)
  const num = id => lhr.audits?.[id]?.numericValue ?? null
  return {
    scores: Object.fromEntries(CATEGORIES.map(c => [c, score(c)])),
    lcp: num('largest-contentful-paint'),
    tbt: num('total-blocking-time'),
    cls: num('cumulative-layout-shift'),
    bytes: num('total-byte-weight'),
    runtimeError: lhr.runtimeError?.code ?? null
  }
}

/** Медиана по каждому числу отдельно; index — прогон, ближайший к медиане performance (его HTML кладём в артефакт). */
export function medianOf(runs) {
  const ok = runs.filter(r => !r.runtimeError)
  if (!ok.length) return { runs: runs.length, ok: 0, scores: Object.fromEntries(CATEGORIES.map(c => [c, null])), lcp: null, tbt: null, cls: null, bytes: null, index: -1 }
  const scores = Object.fromEntries(CATEGORIES.map(c => [c, median(ok.map(r => r.scores[c]))]))
  const perf = scores.performance
  let index = runs.indexOf(ok[0])
  if (perf != null) {
    let best = Infinity
    runs.forEach((r, i) => {
      const d = r.runtimeError || r.scores.performance == null ? Infinity : Math.abs(r.scores.performance - perf)
      if (d < best) {
        best = d
        index = i
      }
    })
  }
  return { runs: runs.length, ok: ok.length, scores, lcp: median(ok.map(r => r.lcp)), tbt: median(ok.map(r => r.tbt)), cls: median(ok.map(r => r.cls)), bytes: median(ok.map(r => r.bytes)), index }
}

/** Нарушения бюджета одной строки (site, path, mode). Пусто — в бюджете или бюджета у сайта нет. */
export function violations(site, path, mode, m) {
  const page = BUDGETS[site]?.[path]
  if (!page) return []
  const want = { ...FLOOR, ...page[mode] }
  const out = []
  if (!m.ok) return [`${path} ${mode}: ни одного удачного прогона`]
  for (const [c, min] of Object.entries(want)) {
    const got = m.scores[c]
    if (got == null || got < min) out.push(`${path} ${mode}: ${c} ${got ?? '—'} < ${min}`)
  }
  return out
}

const ms = v => v == null ? '—' : v >= 1000 ? `${(v / 1000).toFixed(1)} с` : `${Math.round(v)} мс`
const kb = v => v == null ? '—' : v >= 1e6 ? `${(v / 1e6).toFixed(1)} МБ` : `${Math.round(v / 1e3)} КБ`
const sc = v => v == null ? '—' : String(Math.round(v))

/** Таблица Markdown для сводки прогона и PR. rows — [{ site, path, mode, m }]. */
export function table(rows) {
  const head = '| сайт | страница | режим | perf | a11y | bp | seo | LCP | TBT | CLS | вес |\n|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|'
  const body = rows.map(({ site, path, mode, m }) => `| ${site} | \`${path}\` | ${mode} | ${sc(m.scores.performance)} | ${sc(m.scores.accessibility)} | ${sc(m.scores['best-practices'])} | ${sc(m.scores.seo)} | ${ms(m.lcp)} | ${ms(m.tbt)} | ${m.cls == null ? '—' : m.cls.toFixed(3)} | ${kb(m.bytes)} |`)
  return [head, ...body].join('\n')
}
