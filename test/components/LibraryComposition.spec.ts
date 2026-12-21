import type { Component, DefineComponent } from 'vue'
import { h } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { Editor } from '@tiptap/vue-3'
import StarterKit from '@tiptap/starter-kit'
import EditorEmojiMenu from '../../src/runtime/components/EditorEmojiMenu.vue'
import EditorMentionMenu from '../../src/runtime/components/EditorMentionMenu.vue'
import App from '../../src/runtime/components/App.vue'
import OverlayProvider from '../../src/runtime/components/OverlayProvider.vue'
import Toaster from '../../src/runtime/components/Toaster.vue'
import * as prose from '../../src/runtime/components/prose'
import LinkBase from '../../src/runtime/components/LinkBase.vue'
import SelectMenu from '../../src/runtime/components/SelectMenu.vue'
import en from '../../src/runtime/locale/en'
import ru from '../../src/runtime/locale/ru'
import LocaleSelect from '../../src/runtime/components/locale/LocaleSelect.vue'
import ColorModeAvatar from '../../src/runtime/components/color-mode/ColorModeAvatar.vue'
import ColorModeSelect from '../../src/runtime/components/color-mode/ColorModeSelect.vue'
import ColorModeSwitch from '../../src/runtime/components/color-mode/ColorModeSwitch.vue'
import Avatar from '../../src/runtime/components/Avatar.vue'

const mode = vi.hoisted(() => ({ preference: 'light', forced: false, get value() {
  return this.preference
} }))
vi.mock('../../src/runtime/composables/color-mode/useColorMode', () => ({ useColorMode: () => mode }))

const slots = { default: () => 'Пример' }

describe('Library composition', () => {
  const layout = import.meta.glob<Component>('../../src/runtime/components/{Navbar*,Sidebar*}.vue', { eager: true, import: 'default' })

  it.each(Object.entries(layout).filter(([file]) => !/\/(?:Navbar|Sidebar|SidebarLayout)\.vue$/.test(file)))('%s preserves its default slot', async (_, component) => {
    const wrapper = await mountSuspended(component, { slots })
    expect(wrapper.text()).toContain('Пример')
  })

  it('App keeps OverlayProvider and its slot when the toaster is disabled', async () => {
    const wrapper = await mountSuspended(App, { props: { toaster: null }, slots })
    expect(wrapper.findComponent(Toaster).exists()).toBe(false)
    expect(wrapper.findComponent(OverlayProvider).exists()).toBe(true)
    expect(wrapper.text()).toContain('Пример')
  })

  it.each([['emojiMenu', EditorEmojiMenu], ['mentionMenu', EditorMentionMenu]] as const)('%s registers and removes its editor plugin', async (key, component) => {
    for (let i = 0; i < 2; i++) {
      const editor = new Editor({ extensions: [StarterKit] })
      const registered = () => editor.state.plugins.some(plugin => (plugin as any).key.startsWith(key))
      try {
        const wrapper = await mountSuspended(component as Component, { props: { editor } })
        await vi.waitFor(() => expect(registered()).toBe(true))
        wrapper.unmount()
        expect(registered()).toBe(false)
      } finally {
        editor.destroy()
      }
    }
  })

  it('LinkBase removes navigation and tab stop when disabled', async () => {
    const wrapper = await mountSuspended(LinkBase, { props: { href: '/docs/' }, slots })
    expect(wrapper.attributes('href')).toBe('/docs/')
    await wrapper.setProps({ disabled: true })
    expect(wrapper.attributes('href')).toBeUndefined()
    expect(wrapper.attributes('tabindex')).toBe('-1')
  })

  it('ColorModeAvatar supplies both theme sources', async () => {
    const wrapper = await mountSuspended(ColorModeAvatar, { props: { light: '/day.png', dark: '/night.png' } })
    expect(wrapper.findAllComponents(Avatar).map(child => child.props('src'))).toEqual(['/day.png', '/night.png'])
  })

  it.each([['ColorModeSwitch', ColorModeSwitch, '[role="switch"]'], ['ColorModeSelect', ColorModeSelect, 'button[aria-expanded]']] as const)('%s exposes its control', async (_, component, selector) => {
    const wrapper = await mountSuspended(component as Component)
    const before = mode.preference
    try {
      expect(wrapper.find(selector).exists()).toBe(true)
      if (component === ColorModeSelect) {
        const next = before === 'dark' ? 'light' : 'dark'
        wrapper.getComponent(SelectMenu as unknown as DefineComponent).vm.$emit('update:modelValue', { value: next })
        expect(mode.preference).toBe(next)
      } else {
        const dark = wrapper.get(selector).attributes('aria-checked') === 'true'
        await wrapper.get(selector).trigger('click')
        expect(mode.preference).toBe(dark ? 'light' : 'dark')
      }
    } finally {
      mode.preference = before
    }
  })

  it('LocaleSelect displays the name corresponding to the model code', async () => {
    const wrapper = await mountSuspended(LocaleSelect, { props: { modelValue: 'ru', locales: [ru, en] } })
    expect(wrapper.text()).toContain('Русский')
    wrapper.getComponent(SelectMenu as unknown as DefineComponent).vm.$emit('update:modelValue', 'en')
    expect(wrapper.emitted('update:modelValue')).toContainEqual(['en'])
    await wrapper.setProps({ modelValue: 'en' })
    expect(wrapper.text()).toContain('English')
  })
})

describe('Markdown composition', () => {
  const semantic = ['H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'P', 'Em', 'Strong', 'Blockquote', 'Li', 'Ul', 'Ol', 'Table', 'Tr', 'Thead', 'Tbody', 'Td', 'Code', 'Pre', 'Kbd'] as const
  it.each(semantic)('Prose%s keeps its semantic element and content', async (name) => {
    const wrapper = await mountSuspended(prose[`Prose${name}`] as Component, { slots })
    expect(wrapper.get(name.toLowerCase()).text()).toContain('Пример')
  })

  it.each(['CardGroup', 'Badge', 'Caution', 'Warning', 'Note', 'Tip', 'Field', 'FieldGroup', 'CodePreview', 'Prompt', 'Steps', 'AccordionItem', 'TabsItem'] as const)('Prose%s preserves content', async (name) => {
    const wrapper = await mountSuspended(prose[`Prose${name}`] as Component, { props: name.endsWith('Item') ? { label: 'Название' } : {}, slots })
    expect(wrapper.text()).toContain('Пример')
  })

  it.each(['Tabs', 'Accordion', 'CodeGroup'] as const)('Prose%s renders a trigger from its child', async (name) => {
    const item = name === 'CodeGroup' ? prose.ProsePre : prose[`Prose${name}Item`]
    const wrapper = await mountSuspended(prose[`Prose${name}`] as Component, {
      slots: { default: () => h(item as Component, { label: 'demo.ts', filename: 'demo.ts' }, slots) }
    })
    expect(wrapper.get('button').text()).toContain('demo.ts')
  })

  it('ProseHr renders a separator', async () => {
    expect((await mountSuspended(prose.ProseHr)).find('hr').exists()).toBe(true)
  })

  it('ProseScript never inserts executable markup', async () => {
    const wrapper = await mountSuspended(prose.ProseScript, { props: { src: '/example.js' } })
    expect(wrapper.find('script').exists()).toBe(false)
  })
})
