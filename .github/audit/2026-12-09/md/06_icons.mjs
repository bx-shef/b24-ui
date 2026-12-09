// Step 6. b24-icons: /llms.txt exists, its links resolve, counts match data/icons.json and data/search.json.
import fs from 'node:fs'
import path from 'node:path'
import { DIR, get, read, pool } from './lib.mjs'
const base = 'https://b24-icons.bx-shef.by'
const llms = await get(base + '/llms.txt'); const t = read(llms)
const claimed = Number((t.match(/(\d+) иконок/) || [])[1]); const ver = (t.match(/версия ([\d.]+)/) || [])[1]
const urls = [...new Set([...t.matchAll(/https?:\/\/[^\s)>`,;]+/g)].map(m => m[0].replace(/[.)]+$/, '')))].filter(u => !u.includes('<'))
const res = await pool(urls, async (u) => {
  if (/github\.com/.test(u)) return { u, status: 'skipped (GitHub not touched)' }
  const m = await get(u); return { u, status: m.status, ctype: m.ctype, bytes: m.bytes, redirect: m.redirect }
})
const icons = JSON.parse(read(await get(base + '/data/icons.json')))
const search = JSON.parse(read(await get(base + '/data/search.json')))
const nIcons = Object.keys(icons.icons || {}).length
const nAliases = Object.keys(icons.aliases || {}).length
const sKeys = Array.isArray(search) ? null : Object.keys(search)
let nSearchIcons = null, nGroups = null
const arr = Array.isArray(search) ? search : (search.icons || search.groups || search.items)
if (Array.isArray(arr)) { nGroups = arr.length; nSearchIcons = arr.reduce((a, g) => a + (Array.isArray(g.variants) ? g.variants.length : Array.isArray(g.icons) ? g.icons.length : 1), 0) }
const full = read(await get(base + '/llms-full.txt'))
const fullIconLines = (full.match(/^- `?i-bx24-[\w-]+/gm) || []).length
const fullNames = new Set(full.match(/i-bx24-[a-z0-9-]+/g) || [])
// template URLs: probe one concrete icon
const first = Object.keys(icons.icons)[0]
const probes = await pool([`${base}/icons/${first}`, `${base}/svg/${first}.svg`, `${base}/raw/ai.md`], async u => { const m = await get(u); return { u, status: m.status, ctype: m.ctype } })
const out = { llms_status: llms.status, llms_ctype: llms.ctype, claimed_icons: claimed, claimed_version: ver, icons_json: { prefix: icons.prefix, icons: nIcons, aliases: nAliases, version: icons.info?.version },
  search_json: { topKeys: sKeys, groups: nGroups, iconsInGroups: nSearchIcons, version: search.version, count: search.count ?? search.total },
  llms_full: { bytes: full.length, distinct_i_bx24_names: fullNames.size, list_lines: fullIconLines }, links: res, probes }
fs.writeFileSync(path.join(DIR, 'icons_check.json'), JSON.stringify(out, null, 1))
console.log(JSON.stringify(out, null, 1))
