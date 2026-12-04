import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  PROFILES, UI_MCP, UI_VIBECODING, addressVerdict, canonicalFor, expectedFor, htmlFacts, iconifyErrors, infoErrors, isMarkdown,
  llmsChecks, mcpPayload, ownLinks, searchErrors, sitemapIconPages, versionChecks
} from '../smoke/site-contract-lib.mjs'

// Контракт сайтов семейства (#193): профили и проверки без браузера — test/smoke/site-contract-lib.mjs.
// Уточнение владельца 01.12.2026: Icons — каталог данных, llms-full и raw для него необязательны; UI и SDK — как были.
const root = resolve(__dirname, '../..')
const ORIGIN = 'https://b24-icons.bx-shef.by'
const absent = { status: 404, type: 'text/html', text: '<!doctype html>' }
const md = { status: 200, type: 'text/markdown', text: '# Заголовок\n\nтекст' }

const collection = {
  prefix: 'bx24',
  width: 24,
  height: 24,
  icons: {
    'outline-trash': { body: '<path d="M0 0"/>' },
    'solid-trash': { body: '<path d="M1 1"/>' },
    'outline-check': { body: '<path d="M2 2"/>' },
    'old-hidden': { body: '<path d="M3 3"/>', hidden: true }
  },
  aliases: { 'outline-bin': { parent: 'outline-trash' } }
}
const search = {
  prefix: 'bx24',
  version: '0.5.0',
  groups: [
    { base: 'trash', variants: [{ name: 'outline-trash' }, { name: 'solid-trash' }], keywords: ['корзина', 'удалить'] },
    { base: 'check', variants: [{ name: 'outline-check' }], keywords: ['галочка'] }
  ]
}

describe('site-contract: профили', () => {
  it('llms-full обязателен у ui и sdk, необязателен у icons', () => {
    expect(PROFILES.ui.llms.full).toBe('required')
    expect(PROFILES.sdk.llms.full).toBe('required')
    expect(PROFILES.icons.llms.full).toBe('optional')
  })

  it('нет llms-full: у icons — пропуск, у ui и sdk — FAIL', () => {
    const verdict = (site: 'ui' | 'sdk' | 'icons') => addressVerdict(PROFILES[site].llms.full === 'required', absent, false)
    expect(verdict('icons')).toMatchObject({ ok: true, skipped: true })
    expect(verdict('ui')).toMatchObject({ ok: false, skipped: false })
    expect(verdict('sdk')).toMatchObject({ ok: false, skipped: false })
  })

  it('нет raw: у icons — пропуск, у ui и sdk — FAIL', () => {
    for (const site of ['ui', 'sdk'] as const) expect(addressVerdict(PROFILES[site].raw.required, absent, isMarkdown(absent)).ok).toBe(false)
    expect(addressVerdict(PROFILES.icons.raw.required, absent, isMarkdown(absent))).toMatchObject({ ok: true, skipped: true })
  })

  it('необязательный адрес, который есть, обязан быть исправен', () => {
    const optional = PROFILES.icons.raw.required
    expect(addressVerdict(optional, md, isMarkdown(md))).toMatchObject({ ok: true, skipped: false })
    // HTML вместо Markdown (SPA отдаёт страницу на любой адрес), сбой сервера и редирект — FAIL, не пропуск
    const html = { status: 200, type: 'text/html', text: '<!doctype html><html></html>' }
    expect(addressVerdict(optional, html, isMarkdown(html))).toMatchObject({ ok: false, skipped: false })
    expect(addressVerdict(optional, { status: 500, type: '', text: '' }, false)).toMatchObject({ ok: false, skipped: false })
    expect(addressVerdict(optional, { status: 301, type: '', text: '' }, false)).toMatchObject({ ok: false, skipped: false })
    expect(addressVerdict(optional, { status: 0, type: '', text: 'ECONNRESET' }, false)).toMatchObject({ ok: false, skipped: false })
  })

  it('профиль icons: каталог, поиск на странице, компактное меню; ui и sdk — документация с поиском в шапке', () => {
    expect(PROFILES.icons).toMatchObject({ kind: 'catalog', search: 'page', mobileMenu: 'compact' })
    expect(PROFILES.icons.catalog).not.toBeNull()
    for (const site of ['ui', 'sdk'] as const) {
      expect(PROFILES[site]).toMatchObject({ kind: 'docs', search: 'header', mobileMenu: 'drawer', catalog: null })
    }
    expect(PROFILES.icons.llms.links).toEqual(expect.arrayContaining([UI_MCP, UI_VIBECODING]))
  })

  it('canonical по правилу профиля', () => {
    expect(canonicalFor(PROFILES.ui, 'https://u', '/docs/x')).toBe('https://u/docs/x/')
    expect(canonicalFor(PROFILES.sdk, 'https://s', '/')).toBe('https://s')
    expect(canonicalFor(PROFILES.icons, ORIGIN, '/icons/')).toBe(`${ORIGIN}/icons/`)
  })

  it('таблица профилей в site-contract.md сходится со скриптом', () => {
    const doc = readFileSync(resolve(root, '.github/contributing/site-contract.md'), 'utf8')
    for (const [site, p] of Object.entries(PROFILES)) {
      const row = doc.split('\n').find(l => l.startsWith(`| \`${site}\` |`))
      expect(row, `строка ${site}`).toBeTruthy()
      expect(row).toContain(p.kind === 'catalog' ? 'каталог' : 'документация')
      expect(row).toContain(p.raw.path)
      for (const page of p.pages) expect(row).toContain(`\`${page}\``)
    }
  })
})

describe('site-contract: llms.txt каталога', () => {
  const llms = `# bx24\n\n> 3 иконки (версия 0.5.0).\n\n- MCP: ${UI_MCP}\n- ${UI_VIBECODING}\n- ${ORIGIN}/data/icons.json\n- ${ORIGIN}/data/search.json\n- ${ORIGIN}/icons/<набор>-<имя>\n`
  const failed = (text: string) => llmsChecks(PROFILES.icons, { status: 200, text }, ORIGIN).filter(c => !c.ok).map(c => c.name)

  it('компактный индекс со ссылками на AI/MCP и данные проходит', () => {
    expect(failed(llms)).toEqual([])
  })

  it('без ссылки на MCP или данные — FAIL', () => {
    expect(failed(llms.replace(UI_MCP, ''))).toEqual([expect.stringContaining('/mcp/')])
    expect(failed(llms.replace(`${ORIGIN}/data/search.json`, ''))).toEqual([expect.stringContaining('search.json')])
  })

  it('полный текст вместо индекса — FAIL компактности', () => {
    expect(failed(llms + '- иконка\n'.repeat(4000))).toEqual([expect.stringContaining('компактный')])
  })

  it('у ui и sdk предела размера и обязательных ссылок нет', () => {
    for (const site of ['ui', 'sdk'] as const) {
      expect(llmsChecks(PROFILES[site], { status: 200, text: `# x\n${'a'.repeat(100_000)}` }, ORIGIN).map(c => c.ok)).toEqual([true])
    }
  })

  it('свои адреса из llms.txt — без шаблонов и чужих доменов', () => {
    expect(ownLinks(llms, ORIGIN).sort()).toEqual([`${ORIGIN}/data/icons.json`, `${ORIGIN}/data/search.json`])
  })
})

describe('site-contract: схема данных каталога', () => {
  it('исправные данные проходят', () => {
    expect(iconifyErrors(collection, 'bx24')).toEqual([])
    expect(searchErrors(search, collection)).toEqual([])
    expect(infoErrors({ prefix: 'bx24', version: '0.5.0', total: 3 }, collection, 'bx24')).toEqual([])
  })

  it('поломки коллекции краснеют', () => {
    expect(iconifyErrors({ ...collection, prefix: 'bx' }, 'bx24')).toHaveLength(1)
    expect(iconifyErrors({ ...collection, icons: {} }, 'bx24')).not.toEqual([])
    expect(iconifyErrors({ ...collection, icons: { ...collection.icons, Bad_Name: { body: '<g/>' } } }, 'bx24')).toHaveLength(1)
    expect(iconifyErrors({ ...collection, icons: { ...collection.icons, 'no-body': { body: '' } } }, 'bx24')).toHaveLength(1)
    expect(iconifyErrors({ ...collection, aliases: { lost: { parent: 'nope' } } }, 'bx24')).toHaveLength(1)
    expect(iconifyErrors(null, 'bx24')).toEqual(['не объект'])
  })

  it('поломки индекса поиска краснеют', () => {
    expect(searchErrors({ ...search, version: 'latest' }, collection)).toHaveLength(1)
    expect(searchErrors({ ...search, groups: [] }, collection)).not.toEqual([])
    expect(searchErrors({ ...search, groups: [{ base: 'x', variants: [] }] }, collection)).toHaveLength(1)
    expect(searchErrors({ ...search, groups: [...search.groups, { base: 'gone', variants: [{ name: 'outline-gone' }] }] }, collection)).toHaveLength(1)
    expect(searchErrors({ ...search, groups: [{ base: 'k', variants: [{ name: 'outline-check' }], keywords: [1] }] }, collection)).toHaveLength(1)
  })

  it('total info.json — по видимым иконкам', () => {
    expect(infoErrors({ prefix: 'bx24', version: '0.5.0', total: 4 }, collection, 'bx24')).toHaveLength(1)
  })

  it('поиск обязан найти группы по ключевому слову и базе', () => {
    expect([...expectedFor(search, 'Корзина')].sort()).toEqual(['outline-trash', 'solid-trash'])
    expect([...expectedFor(search, 'check')]).toEqual(['outline-check'])
    expect(expectedFor(search, 'zzqxjvw').size).toBe(0)
  })
})

describe('site-contract: версия коллекции', () => {
  const same = { info: '0.5.0', search: '0.5.0', npm: '0.5.0', mcp: '0.5.0', badge: 'v0.5.0', llms: '> 3 иконки (версия 0.5.0).' }
  const failed = (over: Partial<typeof same>) => versionChecks({ ...same, ...over }).filter(c => !c.ok).map(c => c.name)

  it('одна версия везде — ok', () => {
    expect(failed({})).toEqual([])
  })

  it('отставание npm, MCP, бейджа или llms.txt — FAIL', () => {
    expect(failed({ npm: '0.6.0' })).toEqual([expect.stringContaining('npm')])
    expect(failed({ mcp: '0.3.0' })).toEqual([expect.stringContaining('MCP')])
    expect(failed({ badge: 'v0.4.2' })).toEqual([expect.stringContaining('бейдж')])
    expect(failed({ llms: '(версия 0.4.0)' })).toEqual([expect.stringContaining('llms.txt')])
  })

  it('версию не узнали — FAIL, а не «совпала»', () => {
    expect(failed({ npm: null as unknown as string, mcp: null as unknown as string })).toHaveLength(2)
    expect(failed({ info: null as unknown as string, search: null as unknown as string })).toHaveLength(5)
  })
})

describe('site-contract: HTML, sitemap, MCP', () => {
  it('статический HTML: canonical, h1 и ссылки на страницы иконок', () => {
    const html = `<head><link rel="canonical" href="${ORIGIN}/icons/"></head><h1 class="x">Все <b>иконки</b></h1>
      <a href="/icons/outline-trash">a</a><a href="${ORIGIN}/icons/solid-trash#x">b</a><a href="/icons/">все</a><a href="https://other/icons/evil">c</a><svg/>`
    const f = htmlFacts(html, ORIGIN)
    expect(f.canonical).toEqual([`${ORIGIN}/icons/`])
    expect(f.h1).toEqual(['Все иконки'])
    expect([...f.links].sort()).toEqual(['outline-trash', 'solid-trash'])
    expect(f.svg).toBe(true)
    expect(htmlFacts('<h1>a</h1><h1>b</h1>', ORIGIN).h1).toHaveLength(2)
  })

  it('страницы иконок в sitemap — без индекса и чужих адресов', () => {
    expect(sitemapIconPages([`${ORIGIN}/`, `${ORIGIN}/icons/`, `${ORIGIN}/icons/outline-trash`, 'https://x/icons/y'], ORIGIN)).toEqual([`${ORIGIN}/icons/outline-trash`])
  })

  it('ответ MCP: JSON и поток SSE', () => {
    const payload = { collectionVersion: '0.5.0', icons: [{ name: 'i-bx24-outline-trash' }] }
    const rpc = JSON.stringify({ jsonrpc: '2.0', id: 1, result: { content: [{ type: 'text', text: JSON.stringify(payload) }] } })
    expect(mcpPayload(rpc)).toEqual(payload)
    expect(mcpPayload(`event: message\ndata: ${rpc}\n\n`)).toEqual(payload)
    expect(() => mcpPayload('<html>')).toThrow()
  })
})
