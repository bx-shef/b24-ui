import { checkProject } from './playProject'

// The envelope and file entries are tuples. JSON object parsing loses duplicate keys.
export const maxDocumentBytes = 32000
const encoder = new TextEncoder()
const invalid = 'Нужен play-project.json версии 1 с App.vue и максимум семью соседними файлами.'
const sizeError = 'Размер play-project.json не должен превышать 32 000 байт.'

export function readDocument(bytes: Uint8Array): Record<string, string> {
  if (bytes.byteLength > maxDocumentBytes) throw new Error(sizeError)
  let document: unknown
  try {
    document = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
  } catch {
    throw new Error(invalid)
  }
  if (!Array.isArray(document) || document.length !== 2 || document[0] !== 'b24-play/1'
    || !Array.isArray(document[1]) || document[1].length > 8) throw new Error(invalid)
  const files: Record<string, string> = Object.create(null)
  const seen = new Set<string>()
  for (const item of document[1]) {
    if (!Array.isArray(item) || item.length !== 2) throw new Error(invalid)
    const [name, source] = item
    if (typeof name !== 'string' || !/^[A-Za-z][\w-]{0,63}\.(?:vue|ts)$/.test(name)
      || /^(?:aux|con|prn|nul|com[1-9]|lpt[1-9])\./i.test(name) || seen.has(name.toLowerCase())) throw new Error(invalid)
    if (typeof source !== 'string' || source.includes('\0') || /[\uD800-\uDFFF]/u.test(source) || encoder.encode(source).length > 20000) {
      throw new Error('Для каждого файла нужен текст UTF-8 до 20 000 байт.')
    }
    seen.add(name.toLowerCase())
    files[name] = source
  }
  if (!files['App.vue']?.trim()) throw new Error(invalid)
  return files
}

export function exportDocument(compiler: Parameters<typeof checkProject>[0], files: Record<string, string>) {
  const names = Object.keys(files)
  if (names.length > 8 || names.some(name => name.length > 68 || files[name]!.length > 20000)) throw new Error(invalid)
  const entries = names.sort().map(name => [name, files[name]])
  const content = JSON.stringify(['b24-play/1', entries])
  const project = readDocument(encoder.encode(content))
  checkProject(compiler, project)
  return content
}
