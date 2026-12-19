import type { Pattern } from './air'
import { readFileSync, readdirSync } from 'node:fs'
import { deflateSync } from 'node:zlib'
import { join } from 'node:path'

export function buildAir(root: string) {
  const read = (file: string) => readFileSync(join(root, file), 'utf8').replaceAll('\r\n', '\n').trim()
  const patterns = readdirSync(join(root, 'patterns')).sort().map((file): Pattern => {
    const id = file.replace(/\.md$/, '')
    const [intro, composition, contract, tests, example] = read('patterns/' + file).split(/\n## (?:Композиция|Поведение|Приёмка|Play)\n/).map(section => section.trim())
    const [title, keys, sources] = intro!.split('\n\n')
    const checks = tests?.split('\n').filter(line => line.startsWith('- ')).map(line => line.slice(2))
    const code = example?.match(/^```vue\n([\s\S]+)\n```$/)?.[1]
    if (!/^[a-z-]+$/.test(id) || !title || !keys || !sources || !composition || !contract || checks?.length !== 10 || !code || code.length > 20000) throw new Error('Invalid Air pattern ' + id)
    const hash = deflateSync(JSON.stringify({ 'App.vue': code })).toString('base64')
    return { id, title: title.slice(2), keys: keys.toLowerCase().split(/\s+/), sources, composition, contract, checks, code, link: 'https://b24-ui.bx-shef.by/play/#' + hash }
  })
  return { patterns, tokens: read('foundations.md') }
}

export type Air = ReturnType<typeof buildAir>
