import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'

/**
 * bx-shef/b24-ui#294: on component pages in the dark theme the docs card stayed `light`
 * (white) while code highlighting followed `html.dark` — contrast 1.08–2.06:1. Before
 * hydration the card must not force a theme: it inherits `<html>`.
 */
describe('docs page card colour context (#294)', () => {
  const src = readFileSync(resolve(__dirname, '../../docs/app/pages/docs/[...slug]/index.vue'), 'utf8')

  it('does not force the light theme before hydration', () => {
    const body = src.match(/const cardColorContext = computed\(\(\) => \{([\s\S]*?)\n\}\)/)?.[1] ?? ''
    expect(body).not.toBe('')
    const beforeMount = body.match(/if \(import\.meta\.server \|\| !isMounted\.value\) \{([\s\S]*?)\}/)?.[1] ?? ''
    expect(beforeMount).toMatch(/return undefined/)
    expect(beforeMount).not.toMatch(/'light'|'dark'/)
  })
})
