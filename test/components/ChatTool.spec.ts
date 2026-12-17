import { describe, it, expect, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { axe } from 'vitest-axe'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import ChatTool from '../../src/runtime/components/ChatTool.vue'
import { renderEach } from '../component-render'
import { registerBuiltInIcons } from '../utils/registerBuiltInIcons'
import SignIcon from '@bitrix24/b24icons-vue/main/SignIcon'
import Cross30Icon from '@bitrix24/b24icons-vue/actions/Cross30Icon'

registerBuiltInIcons()

describe('ChatTool', () => {
  const props = {
    text: 'Searching components'
  }

  renderEach(ChatTool, [
    // Props
    ['with text', { props }],
    ['with suffix', { props: { ...props, suffix: 'Button' } }],
    ['with streaming', { props: { ...props, streaming: true } }],
    ['with icon', { props: { ...props, icon: SignIcon } }],
    ['with loading', { props: { ...props, loading: true } }],
    ['with loading and loadingIcon', { props: { ...props, loading: true, loadingIcon: Cross30Icon } }],
    ['with error', { props: { ...props, error: true } }],
    ['with error and errorIcon', { props: { ...props, error: true, errorIcon: Cross30Icon } }],
    ['with variant inline', { props: { ...props, variant: 'inline' } }],
    ['with variant card', { props: { ...props, variant: 'card' } }],
    ['with defaultOpen', { props: { ...props, defaultOpen: true } }],
    ['with chevron leading', { props: { ...props, chevron: 'leading' } }],
    ['with chevron leading and icon', { props: { ...props, chevron: 'leading', icon: SignIcon } }],
    ['with chevron leading, icon and content', { props: { ...props, chevron: 'leading', icon: SignIcon }, slots: { default: () => 'Tool output content' } }],
    ['with chevronIcon', { props: { ...props, chevronIcon: Cross30Icon } }],
    ['with class', { props: { ...props, class: 'my-5' } }],
    ['with b24ui', { props: { ...props, b24ui: { body: 'text-muted' } } }],
    ['with actions', { props: { ...props, actions: [{ label: 'Approve' }, { label: 'Deny', color: 'air-secondary' as const }] } }],
    ['with actions variant card', { props: { ...props, variant: 'card' as const, actions: [{ label: 'Approve' }, { label: 'Deny' }] } }],
    ['with actions and content', { props: { ...props, actions: [{ label: 'Approve' }, { label: 'Deny' }] }, slots: { default: () => 'Tool output content' } }],
    // Slots
    ['with default slot', { props, slots: { default: () => 'Tool output content' } }],
    ['with actions slot', { props, slots: { actions: () => 'Custom actions' } }]
  ])

  it('auto-opens when actions and content are present', async () => {
    const wrapper = await mountSuspended(ChatTool, {
      props: { ...props, actions: [{ label: 'Approve' }] },
      slots: { default: () => 'Tool output content' }
    })

    expect(wrapper.find('[data-slot="root"]').attributes('data-state')).toBe('open')
  })

  it('does not auto-open when there is no content', async () => {
    const wrapper = await mountSuspended(ChatTool, {
      props: { ...props, actions: [{ label: 'Approve' }] }
    })

    expect(wrapper.find('[data-slot="root"]').attributes('data-state')).toBe('closed')
  })

  it('does not auto-open when defaultOpen is explicitly set', async () => {
    const wrapper = await mountSuspended(ChatTool, {
      props: { ...props, actions: [{ label: 'Approve' }], defaultOpen: false },
      slots: { default: () => 'Tool output content' }
    })

    expect(wrapper.find('[data-slot="root"]').attributes('data-state')).toBe('closed')
  })

  it('calls the action onClick when the action button is clicked', async () => {
    const onClick = vi.fn()
    const wrapper = await mountSuspended(ChatTool, {
      props: { ...props, actions: [{ label: 'Approve', onClick }] }
    })

    await wrapper.find('[data-slot="actions"] button').trigger('click')

    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('does not render the actions without actions', async () => {
    const wrapper = await mountSuspended(ChatTool, {
      props
    })

    expect(wrapper.find('[data-slot="actions"]').exists()).toBe(false)
  })

  it('becomes collapsible when a conditional default slot appears', async () => {
    const ready = ref(false)
    const Parent = defineComponent({
      setup() {
        return () => h(ChatTool, { text: 'Searched the web' }, ready.value ? { default: () => 'Output' } : {})
      }
    })

    const wrapper = await mountSuspended(Parent)
    expect(wrapper.find('[data-slot="trigger"] svg, [data-slot="trigger"] .iconify').exists()).toBe(false)

    ready.value = true
    await nextTick()

    // The chevron is an Iconify name (`i-bx24-…`) rendered by `B24Icon`: an `svg` once the icon is registered (Vue), a `.iconify` span in Nuxt
    expect(wrapper.find('[data-slot="trigger"] svg, [data-slot="trigger"] .iconify').exists()).toBe(true)
    expect(wrapper.find('[data-slot="trigger"]').attributes('disabled')).toBeUndefined()
  })

  it('passes accessibility tests', async () => {
    const wrapper = await mountSuspended(ChatTool, {
      props
    })

    expect(await axe(wrapper.element)).toHaveNoViolations()
  })
})
