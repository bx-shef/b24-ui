import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
const URLS = { ui: 'https://b24-ui.bx-shef.by/mcp', sdk: 'https://b24-js-sdk.bx-shef.by/mcp' }
let id = 100
function rpc(srv, method, params, rawBody) {
  const body = rawBody ?? JSON.stringify({ jsonrpc: '2.0', id: ++id, method, params })
  const t = Date.now()
  let out = ''
  try { out = execFileSync('curl', ['-s', '-m', '60', '-w', '\n__HTTP__%{http_code}', '-H', 'Content-Type: application/json', '-H', 'Accept: application/json, text/event-stream', '-X', 'POST', URLS[srv], '-d', body], { encoding: 'utf8', maxBuffer: 64e6 }) } catch (e) { out = 'CURLERR ' + e.message }
  const http = (out.match(/__HTTP__(\d+)$/) || [])[1]
  out = out.replace(/\n__HTTP__\d+$/, '')
  const line = out.split('\n').find(l => l.startsWith('data: '))
  let json = null; try { json = JSON.parse(line ? line.slice(6) : out) } catch {}
  return { http, ms: Date.now() - t, json, raw: json ? undefined : out.slice(0, 300) }
}
const rows = []
function call(srv, tool, args, expect) {
  const r = rpc(srv, 'tools/call', { name: tool, arguments: args })
  const res = r.json?.result, err = r.json?.error
  const text = res?.content?.map(c => c.text ?? `[${c.type}]`).join('\n') ?? ''
  const row = { srv, kind: 'tool', name: tool, args, expect, http: r.http, ms: r.ms, isError: !!res?.isError, rpcError: err ? `${err.code} ${err.message}`.slice(0, 200) : null, structured: !!res?.structuredContent, bytes: text.length, head: text.slice(0, 260).replace(/\s+/g, ' '), raw: r.raw }
  rows.push(row); fs.writeFileSync(`out/${srv}.${tool}.${rows.length}.txt`, text || JSON.stringify(r.json ?? r.raw)); return text
}
function other(srv, method, params, label, rawBody) {
  const r = rpc(srv, method, params, rawBody)
  const s = JSON.stringify(r.json ?? r.raw)
  rows.push({ srv, kind: method, name: label, args: params, http: r.http, ms: r.ms, rpcError: r.json?.error ? `${r.json.error.code} ${r.json.error.message}`.slice(0, 200) : null, bytes: s.length, head: s.slice(0, 260) })
  fs.writeFileSync(`out/${srv}.${method.replace('/', '_')}.${rows.length}.txt`, s); return r.json
}
fs.mkdirSync('out', { recursive: true })
// ---------- UI
for (const a of [{ search: 'modal' }, { search: 'модальное окно' }, { search: 'segmented' }, { search: 'bottom sheet' }, { search: 'шторка' }, { search: 'слайдер' }, { search: 'таблица' }, { search: 'график' }, {}, { category: 'nope' }, { search: 'zzzqqq' }, { search: 123 }]) call('ui', 'b24-ui-search-components', a)
for (const a of [{ componentName: 'Modal' }, { componentName: 'modal' }, { componentName: 'B24Modal' }, { componentName: 'Drawer' }, { componentName: 'Slideover' }, { componentName: 'Modal', sections: ['usage'] }, { componentName: 'Modal', sections: ['bogus'] }, { componentName: 'NoSuchThing' }, {}, { componentName: '' }, { componentName: 'PricingTable' }, { componentName: 'BarList' }, { componentName: 'Chart' }, { componentName: 'ChatPrompt' }]) call('ui', 'b24-ui-get-component', a)
for (const a of [{ componentName: 'Modal' }, { componentName: 'Modal', full: true }, { componentName: 'Button' }, { componentName: 'BarList' }, { componentName: 'DashboardSidebar' }, { componentName: 'NoSuchThing' }, { componentName: 'Modal', full: 'yes' }]) call('ui', 'b24-ui-get-component-metadata', a)
for (const a of [{}, { search: 'tokens' }, { search: 'токены' }, { search: 'design tokens' }, { search: 'адаптив' }, { search: 'responsive' }, { search: 'theme' }, { search: 'тёмная тема' }, { search: 'dark' }, { search: 'mock' }, { search: 'vibecoding' }, { search: 'jssdk' }, { section: 'composables' }, { section: 'nope' }]) call('ui', 'b24-ui-search-documentation', a)
for (const a of [{ path: '/docs/components/modal' }, { path: '/docs/components/modal/' }, { path: '/docs/getting-started/installation/nuxt' }, { path: '/docs/getting-started/ai/mcp' }, { path: '/docs/getting-started/theme/design-tokens' }, { path: '/nope' }, { path: '../../../etc/passwd' }, { path: '/docs/components/modal', headings: ['Usage'] }, {}]) call('ui', 'b24-ui-get-documentation-page', a)
const exList = call('ui', 'b24-ui-list-examples', {})
for (const a of [{ exampleName: 'ModalExample' }, { exampleName: 'nope' }, {}]) call('ui', 'b24-ui-get-example', a)
for (const a of [{ query: 'корзина' }, { query: 'cart' }, { query: 'удалить' }, { query: 'trash' }, { query: 'настройки' }, { query: 'колокольчик уведомления' }, { query: 'area chart' }, { query: 'pie' }, { query: 'вставить строку' }, { query: 'h2' }, { query: 'календарь год' }, { query: 'Bell1Icon' }, { query: 'GoToLIcon' }, { query: 'единорог' }, { query: 'zzzqqq' }, { query: '' }, { query: 'cart', limit: 0 }, { query: 'cart', limit: 100000 }, { query: 'cart', set: 'nope' }, { query: 'cart', theme: 'nope' }, {}]) call('ui', 'b24-ui-search-icons', a)
for (const a of [{ name: 'trash' }, { name: 'bx24:trash' }, { name: 'nope-icon' }, {}]) call('ui', 'b24-ui-get-icon', a)
for (const a of [{}, { framework: 'vue' }, { framework: 'nuxt' }, { framework: 'react' }]) call('ui', 'b24-ui-list-templates', a)
for (const a of [{ templateName: 'dashboard' }, { templateName: 'Starter' }, { templateName: 'Starter', framework: 'vue' }, { templateName: 'DASHBOARD-VUE' }, { templateName: 'crm' }, {}]) call('ui', 'b24-ui-get-template', a)
for (const a of [{}, { search: 'overlay' }, { search: 'toast' }, { search: 'zzz' }]) call('ui', 'b24-ui-search-composables', a)
call('ui', 'b24-ui-get-migration-guide', {})
call('ui', 'no-such-tool', {})
for (const u of ['components', 'composables', 'documentation-pages', 'examples', 'templates', 'nope']) other('ui', 'resources/read', { uri: `resource://bitrix24-ui/${u}` }, u)
for (const [n, a] of [['b24-ui-find-component-for-usecase', { usecase: 'боковая панель с формой редактирования на телефоне' }], ['b24-ui-implement-component-with-props', { componentName: 'Modal', requirements: 'форма из 3 полей, адаптивно' }], ['b24-ui-plan-mock-template', { templateId: 'dashboard', useCase: 'CRM отчёт' }], ['b24-ui-plan-template-adaptation', { templateId: 'dashboard', useCase: 'CRM отчёт по сделкам' }], ['b24-ui-plan-template-adaptation', { templateId: 'nope', useCase: 'x' }], ['b24-ui-setup-project-with-template', { projectType: 'дашборд', framework: 'nuxt' }], ['b24-ui-setup-project-with-template', {}], ['b24-ui-find-component-for-usecase', {}], ['nope', {}]]) other('ui', 'prompts/get', { name: n, arguments: a }, n)
other('ui', 'no/such', {}, 'unknown-method'); other('ui', 'x', null, 'malformed-json', '{bad json'); other('ui', 'x', null, 'batch-array', JSON.stringify([{ jsonrpc: '2.0', id: 1, method: 'ping' }, { jsonrpc: '2.0', id: 2, method: 'tools/list' }]))
// ---------- SDK
for (const a of [{ query: 'batch' }, { query: 'deferredBatch' }, { query: 'пагинация' }, { query: 'получить все сделки больше 50' }, { query: 'загрузить файл на Диск' }, { query: 'авторизация' }, { query: 'B24Frame' }, { query: 'initializeB24Frame' }, { query: 'обработка ошибок' }, { query: 'b24ui' }, { query: 'вебхук' }, { query: 'OAuth refresh token' }, { query: 'callListMethod' }, { query: 'callBatch' }, { query: 'crm.deal.list' }, { query: 'создать приложение' }, { query: 'zzzqqq' }, { query: '' }, { query: 'batch', limit: 0 }, { query: 'batch', limit: -1 }, { query: 'batch', limit: 100000 }, { query: 42 }, {}]) call('sdk', 'b24-jssdk-search-documentation', a)
const pages = call('sdk', 'b24-jssdk-list-documentation-pages', {})
call('sdk', 'b24-jssdk-list-getting-started-guides', {})
for (const a of [{ path: '/docs/getting-started/installation/nuxt' }, { path: '/docs/getting-started/ai/mcp' }, { path: '/nope' }, { path: '../../etc/passwd' }, {}]) call('sdk', 'b24-jssdk-get-documentation-page', a)
for (const a of [{}, { exampleName: 'nope' }]) call('sdk', 'b24-jssdk-get-example', a)
call('sdk', 'no-such-tool', {})
other('sdk', 'resources/list', {}, 'resources')
for (const [n, a] of [['b24-jssdk-find-api-method', { usecase: 'выгрузить все сделки за месяц' }], ['b24-jssdk-generate-example', { usecase: 'batch обновление 200 сделок', restApiVersion: 'v3' }], ['b24-jssdk-generate-example', { usecase: 'x', restApiVersion: 'v9' }], ['b24-jssdk-find-api-method', {}]]) other('sdk', 'prompts/get', { name: n, arguments: a }, n)
other('sdk', 'no/such', {}, 'unknown-method'); other('sdk', 'x', null, 'malformed-json', '{bad json')
fs.writeFileSync('matrix.json', JSON.stringify(rows, null, 1))
for (const r of rows) console.log([r.srv, r.kind === 'tool' ? r.name.replace(/^b24-(ui|jssdk)-/, '') : r.kind + ':' + r.name, JSON.stringify(r.args ?? '').slice(0, 70), 'http' + r.http, r.ms + 'ms', r.isError ? 'isError' : '', r.rpcError ?? '', r.bytes + 'b', '| ' + (r.head ?? '').slice(0, 120)].join(' '))
