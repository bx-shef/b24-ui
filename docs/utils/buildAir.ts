import type { Pattern } from './air'
import { readFileSync, readdirSync } from 'node:fs'
import { deflateSync } from 'node:zlib'
import { join } from 'node:path'

// Reviewed repository sources only. Catch accidental use of remote assets or
// privileged APIs before publishing. This guard is not a sandbox for model code.
export function parseAir(id: string, source: string): Pattern {
  const [intro, ...sections] = source.split(/^## /m)
  const [title, keys, sources] = intro!.trim().split('\n\n')
  const [composition, contract, tests, example] = sections.map((section, i) => {
    const heading = ['Композиция', 'Поведение', 'Приёмка', 'Play'][i]
    if (!heading || !section.startsWith(heading + '\n')) throw new Error('Invalid Air section ' + id)
    return section.slice(heading.length).trim()
  })
  const checks = tests?.split(/^- /m).slice(1).map(check => check.replace(/\s+/g, ' ').trim())
  const code = example?.match(/^```vue\n([\s\S]+)\n```$/)?.[1]
  if (!/^[a-z-]+$/.test(id) || !title || !keys || !sources || !composition || !contract
    || composition.length + contract.length > 1500 || checks?.length !== 10 || checks.some(check => !check.includes(' → '))
    || !code || code.length > 20000) throw new Error('Invalid Air pattern ' + id)
  if (/\b(?:fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|getUserMedia|useSpeechRecognition|eval|Function|window|document|location|navigator|globalThis|postMessage|localStorage|sessionStorage|v-html|src|href|iframe)\b|https?:|\bimport\s*\(|\bfrom\s*['"](?!vue['"])/.test(code)) {
    throw new Error('Non-local Air example ' + id)
  }
  // @vue/repl detects a compressed link only by the 0x78da zlib header.
  const hash = deflateSync(JSON.stringify({ 'App.vue': code }), { level: 9 }).toString('base64')
  const components = [...new Set((composition + ' ' + code).match(/B24[A-Z]\w+/g))]
  return { tasks: [], id, title: title.slice(2), keys: keys.toLowerCase().split(/\s+/), components, sources, composition, contract, checks, code, link: '/play/#' + hash }
}

export function buildAir(root: string) {
  const read = (file: string) => readFileSync(join(root, file), 'utf8').replaceAll('\r\n', '\n').trim()
  const patterns = readdirSync(join(root, 'patterns')).sort().map(file => parseAir(file.replace(/\.md$/, ''), read('patterns/' + file)))
  for (const row of read('tasks.md').split('\n').filter(line => line.startsWith('|')).slice(2)) {
    const [task, id, plan, verify] = row.split('|').slice(1).map(cell => cell.trim())
    const pattern = patterns.find(item => item.id === id)
    if (!pattern || !task || !plan || !verify) throw new Error('Invalid Air task ' + row)
    pattern.tasks.push({ task, plan, verify })
  }
  return { patterns, tokens: read('foundations.md') }
}

export type Air = ReturnType<typeof buildAir>
