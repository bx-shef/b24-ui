// Step 4. Dump MCP texts to mcp_dump/ : get-documentation-page for every /docs page (cached from step 1),
// plus b24-ui-get-component / b24-ui-get-component-metadata for the UI component sample and SDK search probes.
import fs from 'node:fs'
import path from 'node:path'
import { DIR, SITES, mcp, pool } from './lib.mjs'
const out = path.join(DIR, 'mcp_dump'); fs.mkdirSync(out, { recursive: true })
const routes = JSON.parse(fs.readFileSync(path.join(DIR, 'routes.json'), 'utf8'))
const index = []
await pool(routes.filter(r => r.reachable_via_mcp !== 'not-tested'), async (r) => {
  const cfg = SITES[r.site]
  const p = new URL(r.html_url).pathname.replace(/\/+$/, '')
  const res = await mcp(cfg.base, cfg.mcpTool, { path: r.site === 'ui' ? p + '/' : p })
  const f = `${r.site}__page__${p.slice(1).replace(/\//g, '__')}.md`
  fs.writeFileSync(path.join(out, f), res.text)
  index.push({ site: r.site, kind: 'page', path: p, file: f, status: res.status, isError: res.isError, bytes: res.bytes })
})
export const UI_COMPONENTS = ['Modal', 'Slideover', 'Drawer', 'Button', 'Table', 'Form', 'NavigationMenu', 'DashboardSidebar', 'Editor', 'Input', 'Select', 'Toast']
await pool(UI_COMPONENTS, async (c) => {
  for (const [tool, kind] of [['b24-ui-get-component', 'component'], ['b24-ui-get-component-metadata', 'metadata']]) {
    const res = await mcp(SITES.ui.base, tool, { componentName: c })
    const f = `ui__${kind}__${c}.md`
    fs.writeFileSync(path.join(out, f), res.text)
    index.push({ site: 'ui', kind, path: c, file: f, status: res.status, isError: res.isError, bytes: res.bytes })
  }
})
for (const q of ['crm.item.list', 'fetchList', 'B24Frame', 'пакетный запрос']) {
  const res = await mcp(SITES.sdk.base, 'b24-jssdk-search-documentation', { query: q })
  const f = `sdk__search__${q.replace(/[^\w]+/g, '_')}.md`
  fs.writeFileSync(path.join(out, f), res.text)
  index.push({ site: 'sdk', kind: 'search', path: q, file: f, status: res.status, isError: res.isError, bytes: res.bytes })
}
for (const [tool, args] of [['b24-ui-search-components', { search: 'modal' }], ['b24-ui-search-documentation', { search: 'installation' }], ['b24-ui-get-example', { exampleName: 'ModalFooterSlotExample' }], ['b24-ui-list-templates', {}]]) {
  const res = await mcp(SITES.ui.base, tool, args)
  const f = `ui__tool__${tool}.md`
  fs.writeFileSync(path.join(out, f), res.text)
  index.push({ site: 'ui', kind: 'tool', path: tool, file: f, status: res.status, isError: res.isError, bytes: res.bytes })
}
fs.writeFileSync(path.join(DIR, 'mcp_index.json'), JSON.stringify(index, null, 1))
console.log(index.length, 'dumped; errors:', index.filter(i => i.isError || i.status !== 200).map(i => i.file))
