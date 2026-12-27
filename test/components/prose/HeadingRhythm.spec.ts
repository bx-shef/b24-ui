import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { registerBuiltInIcons } from '../../utils/registerBuiltInIcons'
import ProseTable from '../../../src/runtime/components/prose/Table.vue'
import ProsePre from '../../../src/runtime/components/prose/Pre.vue'
import ProseLi from '../../../src/runtime/components/prose/Li.vue'
import ProseH2 from '../../../src/runtime/components/prose/H2.vue'
import ProseBlockquote from '../../../src/runtime/components/prose/Blockquote.vue'

registerBuiltInIcons()

describe('Article spacing', () => {
  it('resets outer margins on table and code wrappers and list items', async () => {
    const table = await mountSuspended(ProseTable)
    const pre = await mountSuspended(ProsePre)
    const li = await mountSuspended(ProseLi)
    for (const wrapper of [table, pre, li]) {
      expect(wrapper.classes()).toEqual(expect.arrayContaining(['first:mt-0', 'last:mb-0']))
    }
  })

  it('separates sections without adding space outside the article', async () => {
    const heading = await mountSuspended(ProseH2, {
      props: { id: 'delivery', anchor: true },
      slots: { default: () => 'Приёмка поставки' }
    })
    expect(heading.classes()).toEqual(expect.arrayContaining(['mt-6', 'mb-2', 'first:mt-0', 'last:mb-0', 'wrap-anywhere']))
    expect(heading.get('a').attributes('href')).toBe('#delivery')
    const quote = await mountSuspended(ProseBlockquote)
    expect(quote.classes()).toContain('last:mb-0')
  })
})
