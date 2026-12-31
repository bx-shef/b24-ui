import { describe, it, expect } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import ProseIcon from '../../../src/runtime/components/prose/Icon.vue'
import { ProseIcon as ProseIconFromBarrel } from '../../../src/runtime/components/prose'
import theme from '#build/b24ui/prose/icon'

describe('ProseIcon', () => {
  it('is the prose component, not `B24Icon`, in the barrel', () => {
    // `./Icon.vue` imported from the barrel must not resolve to `../Icon.vue` (nuxt/ui@5c302c3).
    expect(ProseIconFromBarrel).toBe(ProseIcon)
  })

  it('renders an Iconify name with the theme classes', async () => {
    const wrapper = await mountSuspended(ProseIcon, { props: { name: 'i-bx24-outline-check-l' } })

    expect(wrapper.html()).not.toBe('<!--v-if-->')
    expect(wrapper.classes()).toEqual(expect.arrayContaining(theme.slots.base.split(' ')))
  })

  it('merges `class` and `b24ui.base`', async () => {
    const wrapper = await mountSuspended(ProseIcon, { props: { name: 'i-bx24-outline-check-l', class: 'size-6', b24ui: { base: 'text-legend' } } })

    expect(wrapper.classes()).toContain('size-6')
    expect(wrapper.classes()).toContain('text-legend')
    expect(wrapper.classes()).not.toContain('size-4')
  })

  it('renders nothing for a name that is not an Iconify name', async () => {
    const wrapper = await mountSuspended(ProseIcon, { props: { name: 'img src=x onerror=alert(1)' } })

    expect(wrapper.html()).not.toContain('onerror')
    expect(wrapper.find('img').exists()).toBe(false)
  })
})
