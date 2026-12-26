import { describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import ProseTable from '../../src/runtime/components/prose/Table.vue'

describe('ProseTable keyboard scrolling', () => {
  it('adds a tab stop only while the table overflows its scroll container', async () => {
    const observed = new Set<Element>()
    let resize!: () => void
    vi.stubGlobal('ResizeObserver', class {
      constructor(callback: () => void) {
        resize = callback
      }

      observe(el: Element) {
        observed.add(el)
      }

      disconnect() {
        observed.clear()
      }
    })

    try {
      const wrapper = await mountSuspended(ProseTable, {
        slots: { default: () => h('tbody', [h('tr', [h('td', 'Batch')])]) }
      })
      const el = wrapper.element as HTMLElement
      const table = wrapper.get('table')
      expect(observed.has(el)).toBe(true)
      expect(observed.has(table.element)).toBe(true)
      el.style.overflowX = 'auto'
      Object.defineProperties(el, {
        clientWidth: { value: 360, writable: true },
        scrollWidth: { value: 360, writable: true }
      })

      async function measure(clientWidth: number, scrollWidth: number) {
        Object.assign(el, { clientWidth, scrollWidth })
        resize()
        await nextTick()
        return wrapper.attributes('tabindex')
      }

      expect(await measure(360, 360)).toBeUndefined()
      expect(await measure(360, 760)).toBe('0')
      expect(table.attributes('tabindex')).toBeUndefined()
      expect(await measure(760, 760)).toBeUndefined()
      expect(await measure(360, 760)).toBe('0')
      el.style.overflowX = 'hidden'
      await wrapper.setProps({ class: 'overflow-x-hidden' })
      await nextTick()
      expect(wrapper.attributes('tabindex')).toBeUndefined()
      wrapper.unmount()
      expect(observed.size).toBe(0)
    } finally {
      vi.unstubAllGlobals()
    }
  })
})
