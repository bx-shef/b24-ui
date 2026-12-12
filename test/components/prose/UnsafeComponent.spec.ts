import { describe, it, expect, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { useAppConfig } from '#imports'
import Button from '../../../src/runtime/components/Button.vue'
import Card from '../../../src/runtime/components/Card.vue'
import ChatReasoning from '../../../src/runtime/components/ChatReasoning.vue'
import ChatTool from '../../../src/runtime/components/ChatTool.vue'
import Popover from '../../../src/runtime/components/Popover.vue'
import Select from '../../../src/runtime/components/Select.vue'
import SelectMenu from '../../../src/runtime/components/SelectMenu.vue'
import Theme from '../../../src/runtime/components/Theme.vue'
import A from '../../../src/runtime/components/prose/A.vue'
import Accordion from '../../../src/runtime/components/prose/Accordion.vue'
import Tabs from '../../../src/runtime/components/prose/Tabs.vue'
import Badge from '../../../src/runtime/components/prose/Badge.vue'
import CodeGroup from '../../../src/runtime/components/prose/CodeGroup.vue'
import Field from '../../../src/runtime/components/prose/Field.vue'

// What a bound prop like `:as='{"template":"..."}'` in markdown is parsed into
const payload = () => ({ template: '<b>{{ 7 * 191 }}</b>' })
// A forged VNode renders its `props` as is, `innerHTML` included
const vnode = () => ({ __v_isVNode: true, type: 'i', props: { innerHTML: '1337' }, shapeFlag: 1, children: null })

describe('unsafe components from markdown', () => {
  it.each([Accordion, Tabs])('keeps prose items slot-derived and forwards other attributes', async (component) => {
    const wrapper = await mountSuspended(component, {
      attrs: { 'data-example': 'prose', 'items': [{ label: 'Unexpected item' }] },
      slots: { default: () => h('div', { label: 'Slot label' }, 'Slot content') }
    })

    expect(wrapper.attributes('data-example')).toBe('prose')
    expect(wrapper.text()).toContain('Slot label')
    expect(wrapper.text()).not.toContain('Unexpected item')
  })

  it.each([
    ['Field `as`', Field, { props: { as: payload() } }],
    ['CodeGroup `as` fallthrough', CodeGroup, { attrs: { as: payload() } }],
    ['ChatTool `as` fallthrough', ChatTool, { props: { text: 'Tool' }, attrs: { as: payload() } }],
    ['ChatReasoning `as` fallthrough', ChatReasoning, { props: { text: 'Thinking' }, attrs: { as: payload() } }],
    ['Select `as` fallthrough', Select, { props: { items: ['a'] }, attrs: { as: payload() } }],
    ['SelectMenu `as` fallthrough', SelectMenu, { props: { items: ['a'] }, attrs: { as: payload() } }],
    ['Field forged VNode `as`', Field, { props: { as: vnode() } }],
    ['CodeGroup forged VNode `as` fallthrough', CodeGroup, { attrs: { as: vnode() } }],
    ['ChatTool forged VNode `as` fallthrough', ChatTool, { props: { text: 'Tool' }, attrs: { as: vnode() } }],
    ['Select forged VNode `as` fallthrough', Select, { props: { items: ['a'] }, attrs: { as: vnode() } }],
    ['CodeGroup `__v_raw` `as` fallthrough', CodeGroup, { attrs: { as: { __v_raw: payload() } } }],
    ['ChatTool `__v_raw` `as` fallthrough', ChatTool, { props: { text: 'Tool' }, attrs: { as: { __v_raw: payload() } } }],
    ['Select `__v_raw` `as` fallthrough', Select, { props: { items: ['a'] }, attrs: { as: { __v_raw: payload() } } }],
    ['Field `extends` `as`', Field, { props: { as: { extends: payload() } } }],
    ['Select `mixins` `as` fallthrough', Select, { props: { items: ['a'] }, attrs: { as: { mixins: [payload()] } } }],
    ['ChatTool `extends` `as` fallthrough', ChatTool, { props: { text: 'Tool' }, attrs: { as: { extends: payload() } } }],
    ['Popover `content.as`', Popover, { props: { open: true, portal: false, content: { as: payload() } }, slots: { content: () => 'Content' } }]
  ])('does not render a template from %s', async (_, component: any, options) => {
    const wrapper = await mountSuspended(component, options)
    expect(wrapper.html()).not.toContain('1337')
  })

  it('does not render a template from A `as` fallthrough', async () => {
    // `LinkBase` declares `as` as a string, so Vue warns about the object it is handed; the render is what counts
    // Глушим только ожидаемое предупреждение о типе `as`; остальные идут в консольный гейт
    const original = console.warn
    const warn = vi.spyOn(console, 'warn').mockImplementation((...args: unknown[]) => {
      if (String(args[0]).includes('Invalid prop') && String(args[0]).includes('"as"')) return
      original(...args)
    })
    try {
      const wrapper = await mountSuspended(A, { attrs: { as: payload() } })
      expect(wrapper.html()).not.toContain('1337')
    } finally {
      warn.mockRestore()
    }
  })

  it.each([
    ['Field `as`', Field, { props: { as: 'script' } }],
    ['Badge `as` fallthrough', Badge, { attrs: { as: 'iframe' } }],
    ['Select `as` fallthrough', Select, { props: { items: ['a'] }, attrs: { as: 'script' } }],
    ['Field `as` with attributes', Field, { props: { as: 'img src=x onerror=alert(1)' } }],
    ['Badge `as` fallthrough with attributes', Badge, { attrs: { as: 'img src=x onerror=alert(1)' } }]
  ])('does not render a script or iframe from %s', async (_, component: any, options) => {
    const wrapper = await mountSuspended(component, options)
    expect(wrapper.html()).not.toMatch(/<(script|iframe)|onerror/)
  })

  it.each([['ChatTool', ChatTool], ['ChatReasoning', ChatReasoning]])('keeps attributes added after mount on %s', async (_, component: any) => {
    const attrs = ref<Record<string, string>>({})
    const wrapper = await mountSuspended(defineComponent({ render: () => h(component, { text: 'x', ...attrs.value }) }))
    attrs.value = { 'data-late': 'yes' }
    await nextTick()
    expect(wrapper.html()).toContain('data-late="yes"')
  })

  it('falls back to the default element', async () => {
    const wrapper = await mountSuspended(Button, { props: { as: payload() } })
    expect(wrapper.element.tagName).toBe('BUTTON')
  })

  it('does not render a template from `app.config` defaults', async () => {
    const appConfig = useAppConfig() as any
    const card = appConfig.b24ui.card
    appConfig.b24ui.card = { ...card, defaultVariants: { ...card?.defaultVariants, as: payload() } }
    try {
      const wrapper = await mountSuspended(Card)
      expect(wrapper.html()).not.toContain('1337')
    } finally {
      appConfig.b24ui.card = card
    }
  })

  it('does not render a template from `<UTheme :props>`', async () => {
    const App = defineComponent({ render: () => h(Theme, { props: { card: { as: payload() } } }, { default: () => h(Card) }) })
    const wrapper = await mountSuspended(App)
    expect(wrapper.html()).not.toContain('1337')
  })
})
