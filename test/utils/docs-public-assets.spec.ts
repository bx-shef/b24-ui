import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

// Every `/b24ui/avatar/<file>` the docs reference must be a real file in
// `docs/public` — a missing one is a silent 404 in an example (CommandPalette
// pointed at `fuse.svg`, which only existed under `/avatar/`).
const root = resolve(__dirname, '../..')

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? files(path) : [path]
  })
}

describe('docs: referenced avatar files exist', () => {
  const sources = [...files(join(root, 'docs/content')), ...files(join(root, 'docs/app'))]
    .filter(f => /\.(?:md|vue|ts|yml)$/.test(f))
  const refs = new Set<string>()
  for (const file of sources) {
    for (const m of readFileSync(file, 'utf-8').matchAll(/\/b24ui\/avatar\/[\w.-]+/g)) refs.add(m[0])
  }

  it('finds references at all', () => {
    expect(refs.size).toBeGreaterThan(0)
  })

  it.each([...refs])('%s', (ref) => {
    expect(existsSync(join(root, 'docs/public', ref))).toBe(true)
  })
})

// Картинки примеров (#303: marquee ссылался на /b24ui/assets/templates/nuxt/dashboard-*.png, которых нет — 404).
describe('docs: referenced asset files exist', () => {
  const sources = [...files(join(root, 'docs/content')), ...files(join(root, 'docs/app'))]
    .filter(f => /\.(?:md|vue|ts|yml)$/.test(f))
  const refs = new Set<string>()
  for (const file of sources) {
    for (const m of readFileSync(file, 'utf-8').matchAll(/['"(](\/(?:b24ui\/)?assets\/[\w./-]+\.(?:png|jpe?g|webp|svg|gif|avif))/g)) refs.add(m[1]!)
  }

  it('finds references at all', () => {
    expect(refs.size).toBeGreaterThan(5)
  })

  it.each([...refs])('%s', (ref) => {
    expect(existsSync(join(root, 'docs/public', ref))).toBe(true)
  })
})
