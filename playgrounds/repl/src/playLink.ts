import { parse, babelParse } from 'vue/compiler-sfc'
import { checkProject } from './playProject'
import { encodeProject } from '../../../docs/app/utils/playground'
import { maxDocumentBytes, readDocument } from './projectDocument'

export const maxLinkLength = 48000
const invalid = 'Ссылка повреждена или содержит неподдерживаемые файлы.'

async function decode(hash: string) {
  if (!hash.startsWith('#') || hash.length > maxLinkLength) throw new Error(invalid)
  const binary = atob(hash.slice(1))
  const bytes = Uint8Array.from(binary, c => c.charCodeAt(0))
  // @vue/repl also accepts plain UTF-8 snapshots from older links.
  if (bytes[0] !== 120 || bytes[1] !== 218) {
    if (bytes.length > maxDocumentBytes) throw new Error(invalid)
    return bytes
  }
  // Bound the input processed between backpressure checks as well as the accumulated output.
  let position = 0
  const stream = new ReadableStream<Uint8Array<ArrayBuffer>>({
    pull(controller) {
      controller.enqueue(bytes.subarray(position, position + 128))
      position += 128
      if (position >= bytes.length) controller.close()
    }
  }).pipeThrough(new DecompressionStream('deflate'))
  const reader = stream.getReader()
  const output = new Uint8Array(maxDocumentBytes)
  let offset = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) return output.subarray(0, offset)
    if (offset + value.length > output.length) {
      await reader.cancel()
      throw new Error(invalid)
    }
    output.set(value, offset)
    offset += value.length
  }
}

export async function readPlayLink(hash: string) {
  if (!hash) return ''
  const raw = new TextDecoder('utf-8', { fatal: true }).decode(await decode(hash))
  const saved: unknown = JSON.parse(raw)
  if (!saved || Array.isArray(saved) || typeof saved !== 'object') throw new Error(invalid)
  const entries = Object.entries(saved)
  // A flat string map has exactly two JSON strings per entry, including escaped keys.
  if (entries.some(([, value]) => typeof value !== 'string')
    || raw.match(/"(?:[^"\\]|\\.)*"/g)?.length !== entries.length * 2) throw new Error(invalid)
  // Old REPL links include generated compiler settings. Always use the local defaults.
  const sources = entries.filter(([name]) => !['tsconfig.json', '_version', '_tsVersion'].includes(name))
  const files = canonical(sources.map(([name, source]) => [name.replace(/^src\//, ''), source]))
  // Pass only canonical plain text to the REPL. Never decompress the original twice.
  return '#' + btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(files))))
}

function canonical(entries: [string, string][]) {
  if (entries.length > 8 || entries.some(([name, value]) => name.length > 68 || value.length > 20000)) throw new Error(invalid)
  const project = readDocument(new TextEncoder().encode(JSON.stringify(['b24-play/1', entries])))
  checkProject({ parse, babelParse }, project)
  return project
}

export function writePlayLink(files: Record<string, string>) {
  const project = canonical(Object.entries(files))
  const link = encodeProject(project, {})
  const hash = link.slice(link.indexOf('#'))
  if (hash.length > maxLinkLength) throw new Error(invalid)
  return hash
}
