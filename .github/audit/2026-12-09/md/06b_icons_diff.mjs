import { get, read } from './lib.mjs'
const base = 'https://b24-icons.bx-shef.by'
const icons = JSON.parse(read(await get(base + '/data/icons.json')))
const search = JSON.parse(read(await get(base + '/data/search.json')))
const g = search.groups[0]; console.log('group sample', JSON.stringify(g).slice(0, 300))
const names = new Set()
for (const gr of search.groups) for (const v of (gr.variants || gr.icons || [])) names.add(typeof v === 'string' ? v : (v.name || v.id || v.icon))
const inJson = Object.keys(icons.icons)
const extra = inJson.filter(n => !names.has(n))
const missing = [...names].filter(n => !icons.icons[n] && !(icons.aliases || {})[n])
console.log('search names', names.size, 'icons.json only:', extra.length, extra.slice(0, 12), 'search only:', missing.length, missing.slice(0, 5))
