import { describe, it, expect, vi } from 'vitest'
import { createSSRApp, h, nextTick } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import ColorModeTabs from '../../../src/runtime/components/color-mode/ColorModeTabs.vue'

vi.mock('../../../src/runtime/composables/color-mode/useColorMode', async () => {
  const { reactive } = await import('vue')
  const state = reactive({ preference: 'system', forced: false })
  return { useColorMode: () => state }
})

describe('ColorModeTabs', () => {
  it('keeps the server selection until mounted, then follows the preference', async () => {
    const { useColorMode } = await import('../../../src/runtime/composables/color-mode/useColorMode')
    const mode = useColorMode()
    mode.preference = 'dark'
    const container = document.createElement('div')
    container.innerHTML = await renderToString(createSSRApp(() => h(ColorModeTabs)))
    const selected = () => container.querySelector('[aria-selected="true"]')?.textContent?.trim()
    expect(selected()).toBe('System')
    const app = createSSRApp(() => h(ColorModeTabs))
    app.mount(container)
    await nextTick()
    expect(selected()).toBe('Dark')
    mode.preference = 'edge-dark'
    await nextTick()
    expect(selected()).toBe('Light')
    expect(mode.preference).toBe('edge-dark')
    mode.preference = 'unknown'
    await nextTick()
    expect(selected()).toBe('System')
    app.unmount()
  })

  it('offers three named controls without panels and respects forced mode', async () => {
    const { useColorMode } = await import('../../../src/runtime/composables/color-mode/useColorMode')
    const mode = useColorMode()
    mode.preference = 'light'
    const wrapper = await mountSuspended(ColorModeTabs, { attrs: { 'value-key': 'label', 'label-key': 'missing', 'labelKey': 'missing', 'valueKey': 'label', 'model-value': 'dark', 'modelValue': 'dark' } })
    const tabs = wrapper.findAll('[role=tab]')
    expect(tabs[1]!.attributes('aria-selected')).toBe('true')
    expect(tabs.map(tab => tab.text())).toEqual(['System', 'Light', 'Dark'])
    expect(wrapper.find('[role=tabpanel]').exists()).toBe(false)
    await tabs[2]!.trigger('keydown', { key: 'Enter' })
    expect(mode.preference).toBe('dark')
    await tabs[0]!.trigger('keydown', { key: 'Enter' })
    expect(mode.preference).toBe('system')
    mode.forced = true
    await nextTick()
    expect(wrapper.find('[role=tablist]').exists()).toBe(false)
    mode.forced = false
    wrapper.unmount()
  })
})
