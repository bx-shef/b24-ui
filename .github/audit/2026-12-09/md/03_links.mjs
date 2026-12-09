// Step 3. Resolve every internal link/image found in Markdown pages (md_links.json from 02_parity.py).
// Internal = same host as the page, root-relative or relative. External links are NOT fetched (listed only by count).
// Also checks every URL listed in /llms.txt of UI, SDK. Output: links.csv, links_summary.json
import fs from 'node:fs'
import path from 'node:path'
import { DIR, get, read, pool, csv } from './lib.mjs'

const idx = JSON.parse(fs.readFileSync(path.join(DIR, 'md_links.json'), 'utf8'))
const HOSTS = ['b24-ui.bx-shef.by', 'b24-js-sdk.bx-shef.by', 'b24-icons.bx-shef.by']
const targets = new Map() // absolute url (no fragment) -> {refs:[], hrefs:Set}
let external = 0, anchors = 0, other = 0
for (const [href, refs] of Object.entries(idx)) {
  if (href.startsWith('#')) { anchors += refs.length; continue }
  if (/^(mailto:|tel:|cursor:|vscode:)/.test(href)) { other += refs.length; continue }
  for (const [page, line, img] of refs) {
    let u
    try { u = new URL(href, page) } catch { other++; continue }
    if (!HOSTS.includes(u.host)) { external++; continue }
    u.hash = ''
    const k = u.toString()
    if (!targets.has(k)) targets.set(k, { refs: [], relative: !/^https?:/.test(href) })
    targets.get(k).refs.push(`${page}:${line}`)
  }
}
for (const s of ['b24-ui', 'b24-js-sdk']) {
  const t = read(await get(`https://${s}.bx-shef.by/llms.txt`))
  for (const m of t.matchAll(/https?:\/\/[^\s)>]+/g)) {
    const u = m[0].replace(/[.,]$/, '')
    if (!HOSTS.includes(new URL(u).host)) continue
    if (!targets.has(u)) targets.set(u, { refs: [], relative: false })
    targets.get(u).refs.push(`https://${s}.bx-shef.by/llms.txt`)
  }
}
const list = [...targets.keys()].sort()
const rows = await pool(list, async (u) => {
  const m = await get(u)
  let status = m.status, final = u, hops = 0
  let mm = m
  while (mm.redirect && hops < 3) { final = mm.redirect; mm = await get(final); hops++ }
  const body = mm.status === 200 && /markdown|text\/plain/.test(mm.ctype) ? read(mm).slice(0, 400) : ''
  const soft404 = /# Page Not Found/.test(body)
  const t = targets.get(u)
  return { url: u, status, final_status: mm.status, redirect: m.redirect, soft_404: soft404 ? 'y' : 'n', content_type: mm.ctype,
    relative_in_md: t.relative ? 'y' : 'n', refs: t.refs.length, first_ref: t.refs[0],
    ok: (mm.status === 200 && !soft404) ? 'y' : 'n' }
})
fs.writeFileSync(path.join(DIR, 'links.csv'), csv(rows, ['url', 'status', 'final_status', 'redirect', 'soft_404', 'content_type', 'relative_in_md', 'refs', 'first_ref', 'ok']))
const bad = rows.filter(r => r.ok !== 'y')
const sum = { unique_internal_targets: rows.length, ok: rows.length - bad.length, broken: bad.length, redirected: rows.filter(r => r.redirect).length,
  external_refs_not_checked: external, inpage_anchor_refs: anchors, other_scheme_refs: other }
fs.writeFileSync(path.join(DIR, 'links_summary.json'), JSON.stringify({ sum, bad }, null, 1))
console.log(sum)
for (const b of bad) console.log(' BROKEN', b.status, b.final_status, b.soft_404, b.url, 'refs', b.refs, b.first_ref)
for (const b of rows.filter(r => r.redirect && r.ok === 'y').slice(0, 15)) console.log(' REDIR', b.status, b.url, '->', b.redirect, 'refs', b.refs)
