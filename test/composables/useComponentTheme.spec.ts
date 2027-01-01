import { describe, expect, it } from 'vitest'
import { defineComponent, h, computed } from 'vue'
import { mount } from '@vue/test-utils'
import { useComponentTheme } from '../../src/runtime/composables/useComponentTheme'
import { defineTheme } from '../../src/runtime/utils/theme'
import { provideThemeContext } from '../../src/runtime/composables/useComponentProps'

const theme = defineTheme({
  slots: { label: 'text-sm', root: 'p-1' },
  variants: {
    compact: { true: { root: 'p-2' }, false: { root: 'p-3' } },
    active: { true: { label: 'font-bold' } }
  }
})
declare module '../../src/runtime/types/theme' {
  interface CustomThemes {
    acmeStat: typeof theme
  }
}

const Probe = defineComponent({
  props: { compact: Boolean, selected: Boolean, class: String, b24ui: Object },
  setup(raw) {
    const { b24ui } = useComponentTheme('acmeStat', raw, theme, props => ({ active: props.selected }))
    return () => h('div', { class: b24ui.value.root() }, h('span', { class: b24ui.value.label() }))
  }
})

describe('useComponentTheme', () => {
  it('accepts a registered theme in scoped and application settings', () => {
    const scope: import('../../src/runtime/types/theme').ThemeUI = { acmeStat: { root: 'p-4' } }
    const variants: import('../../src/runtime/types/theme').ThemeVariants = { acmeStat: { active: { true: { label: 'font-bold' } } } }
    const options: import('../../src/unplugin').Bitrix24UIPluginOptions = { b24ui: { acmeStat: { slots: scope.acmeStat, variants: variants.acmeStat } } }
    expect(options.b24ui?.acmeStat?.slots?.root).toBe('p-4')
  })

  it('resolves reactive and derived variants in both runtimes', async () => {
    const wrapper = mount(Probe, { props: { compact: true, selected: false } })
    expect(wrapper.classes()).toEqual(['p-2'])
    expect(wrapper.find('span').classes()).toEqual(['text-sm'])
    await wrapper.setProps({ compact: false, selected: true })
    expect(wrapper.classes()).toEqual(['p-3'])
    expect(wrapper.find('span').classes()).toContain('font-bold')
    await wrapper.setProps({ class: 'p-6', b24ui: { root: 'p-5', label: 'text-lg' } })
    expect(wrapper.classes()).toEqual(['p-6'])
    expect(wrapper.find('span').classes()).toContain('text-lg')
    wrapper.unmount()
  })

  it('retains local overrides in unstyled mode and the legacy selector', () => {
    const wrapper = mount(defineComponent({
      setup() {
        provideThemeContext({ defaults: computed(() => ({})), unstyled: computed(() => true) })
        const source = useComponentTheme(() => theme)
        return () => h(Probe, { class: 'p-8', b24ui: { label: 'italic' }, title: source.value.slots.root })
      }
    }))
    expect(wrapper.classes()).toEqual(['p-8'])
    expect(wrapper.find('span').classes()).toEqual(['italic'])
    expect(wrapper.attributes('title')).toBe('p-1')
    wrapper.unmount()
  })
})
