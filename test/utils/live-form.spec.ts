import { describe, expect, it } from 'vitest'
import { initialLayout, parseLayout, serializeLayout } from '../../docs/utils/liveForm'
import { companyLink } from '../../playgrounds/repl/src/companyLink'
import { readPlayLink } from '../../playgrounds/repl/src/playLink'

describe('Legacy Play company links', () => {
  it('opens the default and a reordered form as manual Vue projects', async () => {
    expect(companyLink('')).toEqual(companyLink('#' + serializeLayout(initialLayout())))
    const hash = await readPlayLink(companyLink('#1110-phone01-name10'))
    const code = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(hash.slice(1)), c => c.charCodeAt(0))))['App.vue']
    expect(code).toContain('"filter": true')
    expect(code.indexOf('"phone"')).toBeGreaterThan(-1)
    expect(code.indexOf('"phone"')).toBeLessThan(code.indexOf('"name"'))
    expect(code).not.toContain('defineProps')
  })
  it.each(['', '0000-phone00', '0000-name00-name01', '0100-name00', '0000-name00-__proto__00', '0000-name00-<script>00', '1'.repeat(151)])('rejects invalid links %s', (value) => {
    expect(() => parseLayout(value)).toThrow()
  })
})
