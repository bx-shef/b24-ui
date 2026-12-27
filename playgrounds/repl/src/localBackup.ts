import { checkedSnapshot } from './playBatch'
import { readDocument } from './projectDocument'
import { fileChanges } from './projectOperations'

const key = 'b24-play:local-exports:v1'

function recent() {
  const raw = localStorage.getItem(key)
  if (!raw || raw.length > 1500) return []
  let list: unknown
  try {
    list = JSON.parse(raw)
  } catch {
    return []
  }
  if (!Array.isArray(list) || list.length > 20 || !list.every(id => typeof id === 'string' && /^[a-f0-9]{64}$/.test(id))) return []
  return list as string[]
}

async function fingerprint(bytes: Uint8Array) {
  const digest = await crypto.subtle.digest('SHA-256', bytes.slice())
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('')
}

// Only explicit exports. No source, file names or URLs in storage.
export async function rememberExport(bytes: Uint8Array) {
  const id = await fingerprint(bytes)
  localStorage.setItem(key, JSON.stringify([id, ...recent().filter(other => other !== id)].slice(0, 20)))
}

export async function inspectBackup(bytes: Uint8Array, files: Record<string, string>) {
  const copy = bytes.slice()
  const preview = readDocument(copy)
  const original = checkedSnapshot(files)
  let known = false
  try {
    const id = await fingerprint(copy)
    known = recent().includes(id)
  } catch { /* Without storage or Web Crypto only show text. */ }
  if (!known) return { preview }
  if (original !== checkedSnapshot(files)) throw new Error('Проект изменился.')
  if (original === checkedSnapshot(preview)) return { preview, identical: true }
  return { preview, batch: fileChanges(files, preview) }
}
