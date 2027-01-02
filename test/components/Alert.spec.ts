import { describe, it, expect } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { axe } from 'vitest-axe'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import Alert from '../../src/runtime/components/Alert.vue'
import { renderEach } from '../component-render'
// import theme from '#build/b24ui/alert'
import SignIcon from '@bitrix24/b24icons-vue/main/SignIcon'
import Cross30Icon from '@bitrix24/b24icons-vue/actions/Cross30Icon'

describe('Alert', () => {
  const props = { title: 'Alert' }

  it('inherits the surface color unless the close button sets its own', async () => {
    const wrapper = await mountSuspended(Alert, {
      props: { ...props, color: 'air-primary-alert', close: true }
    })
    const close = () => wrapper.get('[data-slot="close"]').classes()
    expect(close()).toContain('[--ui-btn-color:var(--b24ui-color)]')
    await wrapper.setProps({ close: { color: 'air-primary' } })
    expect(close()).toContain('--style-filled')
    expect(close()).not.toContain('[--ui-btn-color:var(--b24ui-color)]')
    expect(close()).not.toContain('hover:bg-(--ui-color-base-white-fixed)/10')
  })

  renderEach(Alert, [
    // Props
    ['with title', { props }],
    ['with description', { props: { ...props, description: 'Description' } }],
    ['with icon', { props: { ...props, icon: SignIcon } }],
    ['with avatar', { props: { ...props, avatar: { src: 'https://github.com/bitrix24.png' } } }],
    ['with actions', { props: { ...props, actions: [{ label: 'Action' }] } }],
    ['with orientation vertical', { props: { ...props, icon: SignIcon, description: 'This is a description', actions: [{ label: 'Action' }], orientation: 'vertical' as const } }],
    ['with orientation horizontal', { props: { ...props, icon: SignIcon, description: 'This is a description', actions: [{ label: 'Action' }], orientation: 'horizontal' as const } }],
    ['with close', { props: { ...props, close: true } }],
    ['with close size override', { props: { ...props, close: { size: 'md' as const } } }],
    ['with closeIcon', { props: { ...props, close: true, closeIcon: Cross30Icon } }],
    [`with success`, { props: { ...props, color: 'air-primary-success' as const } }],
    ['with as', { props: { ...props, as: 'article' } }],
    ['with class', { props: { ...props, class: 'w-48' } }],
    ['with b24ui', { props: { ...props, b24ui: { title: 'font-bold' } } }],
    // Slots
    ['with leading slot', { props, slots: { title: () => 'Leading slot' } }],
    ['with title slot', { props, slots: { title: () => 'Title slot' } }],
    ['with description slot', { props, slots: { description: () => 'Description slot' } }],
    // `close: true`, without which the slot has no host element and the
    // snapshot was byte-identical to a sibling (#454). Upstream's case omits
    // it too.
    ['with close slot', { props: { ...props, close: true }, slots: { close: () => 'Close slot' } }]
  ])

  it('does not render a built-in close button by default', async () => {
    const wrapper = await mountSuspended(Alert, { props })
    expect(wrapper.find('[data-slot="close"]').exists()).toBe(false)
  })

  it('lets the parent hide and reopen the alert with a boolean flag', async () => {
    const visible = ref(true)
    const parent = defineComponent(() => () => visible.value
      ? h(Alert, {
          'title': 'Alert',
          'close': true,
          'onUpdate:open': (value: boolean) => {
            visible.value = value
          }
        })
      : null)
    const wrapper = await mountSuspended(parent)
    await wrapper.get('[data-slot="close"]').trigger('click')
    expect(visible.value).toBe(false)
    expect(wrapper.findComponent(Alert).exists()).toBe(false)
    visible.value = true
    await nextTick()
    expect(wrapper.getComponent(Alert).text()).toContain('Alert')
  })

  it('requests closing without hiding the alert itself', async () => {
    const wrapper = await mountSuspended(Alert, { props: { title: 'Alert', close: true } })
    await wrapper.get('[data-slot="close"]').trigger('click')
    expect(wrapper.emitted('update:open')).toEqual([[false]])
    expect(wrapper.text()).toContain('Alert')
    expect(wrapper.isVisible()).toBe(true)
  })

  it('passes accessibility tests', async () => {
    const wrapper = await mountSuspended(Alert, {
      props: {
        title: 'Alert',
        icon: SignIcon,
        description: 'This is a description',
        actions: [{ label: 'Action' }],
        close: true,
        avatar: {
          src: 'https://github.com/bitrix24.png',
          alt: 'Some User'
        }
      }
    })

    expect(await axe(wrapper.element)).toHaveNoViolations()
  })
})
