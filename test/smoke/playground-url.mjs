import { inflateSync } from 'node:zlib'

// Play serializes the same files with fflate on mount. Node's zlib can
// produce different compressed bytes even for an identical UTF-8 document.
export function samePlayProject(expected, actual) {
  if (actual === expected.href) return true
  if (actual.split('#', 1)[0] !== expected.href.split('#', 1)[0]) return false
  const unpack = (hash) => {
    if (!hash || hash.length > 48000) throw new Error('Invalid Play fragment length')
    const bytes = Buffer.from(hash.slice(1), 'base64')
    if (bytes.toString('base64') !== hash.slice(1) || bytes[0] !== 120 || bytes[1] !== 218) {
      throw new Error('Invalid Play fragment')
    }
    const { buffer, engine } = inflateSync(bytes, { maxOutputLength: 32000, info: true })
    if (engine.bytesWritten !== bytes.length) throw new Error('Trailing Play data')
    return buffer
  }
  return unpack(expected.hash).equals(unpack(new URL(actual).hash))
}
