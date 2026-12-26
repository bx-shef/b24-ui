import { strToU8, zipSync } from 'fflate'

export function projectZip(files: Record<string, string>) {
  const entries = Object.entries(files).map(([name, source]) => [name, strToU8(source)])
  return new Uint8Array(zipSync(Object.fromEntries(entries), { level: 6 }))
}
