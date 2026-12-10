// Step 1. Registry of docs pages for UI and SDK: sitemap ∪ llms.txt ∪ content tree.
// md URL rule (from docs/server/routes/raw/[...slug].md.get.ts and plugins/llms.ts):
//   md_url = <base>/raw<path without trailing slash>.md ; site root → <base>/raw/index.md
// Usage: node 01_collect.mjs [--refresh]
import fs from 'node:fs'
import path from 'node:path'
import { DIR, SITES, get, read, mcp, pool, csv, contentPaths } from './lib.mjs'

const refresh = process.argv.includes('--refresh')
const norm = p => (p.replace(/\/+$/, '') || '/')
const rows = []

for (const [site, cfg] of Object.entries(SITES)) {
  const sm = await get(cfg.base + '/sitemap.xml', { refresh })
  const llms = await get(cfg.base + '/llms.txt', { refresh })
  await get(cfg.base + '/llms-full.txt', { refresh })
  const smUrls = [...read(sm).matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1])
  const smPaths = new Map(smUrls.map(u => [norm(new URL(u).pathname), u]))
  const llmsMd = new Set([...read(llms).matchAll(/\((https?:\/\/[^)\s]+)\)/g)].map(m => m[1]).filter(u => u.includes('/raw/')))
  const llmsPaths = new Set([...llmsMd].map(u => norm(new URL(u).pathname.replace(/^\/raw/, '').replace(/\.md$/, ''))))
  const content = new Map(contentPaths(cfg.repo).map(c => [norm(c.path), c.src]))

  const all = new Set([...smPaths.keys(), ...llmsPaths, ...content.keys()])
  const list = [...all].sort()
  const res = await pool(list, async (p) => {
    const htmlUrl = smPaths.get(p) || (cfg.base + (p === '/' ? '/' : p + (site === 'ui' ? '/' : '')))
    const mdUrl = cfg.base + '/raw' + (p === '/' ? '/index' : p) + '.md'
    const h = await get(htmlUrl, { refresh })
    const m = await get(mdUrl, { refresh })
    const mdText = m.status === 200 ? read(m) : ''
    const notFoundBody = /^---\ntitle: "?Not Found/.test(mdText) || /# Page Not Found/.test(mdText.slice(0, 300))
    const isHtml = /^\s*<!DOCTYPE html/i.test(mdText)
    let via = 'not-tested'
    let mcpBytes = ''
    if (p.startsWith('/docs')) {
      const r = await mcp(cfg.base, cfg.mcpTool, { path: site === 'ui' ? p + '/' : p }, { refresh })
      via = (r.status === 200 && !r.isError && r.bytes > 200) ? 'y' : 'n'
      mcpBytes = r.bytes
    }
    const notes = []
    if (h.redirect) notes.push('html redirects to ' + h.redirect)
    if (m.redirect) notes.push('md redirects to ' + m.redirect)
    if (notFoundBody) notes.push('md route answers 200 with "Page Not Found" body (soft 404)')
    if (isHtml) notes.push('md URL returns HTML document')
    if (!content.has(p)) notes.push('no source file in docs/content')
    else notes.push('src=' + content.get(p))
    if (via === 'n') notes.push('MCP get-documentation-page failed/empty')
    const mdOk = m.status === 200 && !notFoundBody && !isHtml
    return {
      site, path: p, html_url: htmlUrl, md_url: mdUrl, html_status: h.status, md_status: m.status,
      md_content_type: m.ctype, md_bytes: m.bytes, md_ok: mdOk ? 'y' : 'n',
      in_llms_txt: llmsPaths.has(p) ? 'y' : 'n', in_sitemap: smPaths.has(p) ? 'y' : 'n',
      in_content_tree: content.has(p) ? 'y' : 'n',
      reachable_via_mcp: via, mcp_bytes: mcpBytes, notes: notes.join('; ')
    }
  })
  rows.push(...res)
}

const cols = ['site', 'html_url', 'md_url', 'html_status', 'md_status', 'md_content_type', 'md_bytes', 'md_ok',
  'in_llms_txt', 'in_sitemap', 'in_content_tree', 'reachable_via_mcp', 'mcp_bytes', 'notes']
fs.writeFileSync(path.join(DIR, 'routes.csv'), csv(rows, cols))
fs.writeFileSync(path.join(DIR, 'routes.json'), JSON.stringify(rows, null, 1))

for (const site of Object.keys(SITES)) {
  const r = rows.filter(x => x.site === site)
  const c = f => r.filter(f).length
  console.log(site, {
    pages: r.length, html200: c(x => x.html_status === 200), md200: c(x => x.md_status === 200), mdOk: c(x => x.md_ok === 'y'),
    inLlms: c(x => x.in_llms_txt === 'y'), inSitemap: c(x => x.in_sitemap === 'y'), inContent: c(x => x.in_content_tree === 'y'),
    mcpY: c(x => x.reachable_via_mcp === 'y'), mcpN: c(x => x.reachable_via_mcp === 'n')
  })
  for (const x of r) {
    if (x.html_status !== 200 || x.md_ok !== 'y' || x.in_llms_txt !== 'y' || x.in_sitemap !== 'y' || x.in_content_tree !== 'y' || x.reachable_via_mcp === 'n')
      console.log('  !', x.path, 'html', x.html_status, 'md', x.md_status, x.md_ok, 'llms', x.in_llms_txt, 'sm', x.in_sitemap, 'src', x.in_content_tree, 'mcp', x.reachable_via_mcp)
  }
}
