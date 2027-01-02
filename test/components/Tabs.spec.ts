import { describe, it, expect } from 'vitest'
import { axe } from 'vitest-axe'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { renderEach } from '../component-render'
import Tabs from '../../src/runtime/components/Tabs.vue'
import theme from '#build/b24ui/tabs'
import SignIcon from '@bitrix24/b24icons-vue/main/SignIcon'

describe('Tabs', () => {
  it.each(['horizontal', 'vertical'] as const)('themes the %s indicator before measurement', async (orientation) => {
    const wrapper = await mountSuspended(Tabs, {
      props: { orientation, items: [{ label: 'One' }, { label: 'Two' }], b24ui: { indicator: 'custom-marker' } }
    })
    const marker = wrapper.get('[role="tablist"] > [data-b24-tabs-anchor]')
    expect(marker.attributes('aria-hidden')).toBe('true')
    expect(marker.classes()).toContain('custom-marker')
    expect(wrapper.findAll('[role="tab"]')).toHaveLength(2)
  })

  it.each(['xss', 'xs', 'sm'] as const)('sizes compact badges and preserves overrides at %s', async (size) => {
    const wrapper = await mountSuspended(Tabs, {
      props: { size, items: [
        { label: 'Zero', badge: 0 },
        { label: 'Override', badge: { label: '1', size: 'md' as const } },
        { label: 'Slot', badge: 2, b24ui: { trailingBadgeSize: 'sm' } }
      ] }
    })
    const badges = wrapper.findAll('[data-slot="trailingBadge"]')
    expect(badges[0]?.text()).toBe('0')
    expect(badges[0]?.classes()).toContain('ui-label-xs')
    expect(badges[1]?.classes()).toContain('ui-label-md')
    expect(badges[2]?.classes()).toContain('ui-label-sm')
  })

  it('keeps adjacent actions outside the tablist', async () => {
    const wrapper = await mountSuspended(Tabs, {
      attrs: { id: 'settings' },
      props: { items: [{ label: 'One' }, { label: 'Two' }] },
      slots: { 'list-leading': '<button>Before</button>', 'list-trailing': '<button>After</button>' }
    })
    expect(wrapper.get('[data-slot="root"]').attributes('id')).toBe('settings')
    const list = wrapper.get('[role="tablist"]')
    expect(list.findAll('button')).toHaveLength(2)
    expect(list.element.previousElementSibling?.textContent).toBe('Before')
    expect(list.element.nextElementSibling?.textContent).toBe('After')
  })

  const variants = Object.keys(theme.variants.variant) as any
  const sizes = Object.keys(theme.variants.size) as any

  const items = [{
    label: 'Tab1',
    avatar: {
      src: 'https://github.com/bitrix24.png',
      alt: 'Some User'
    },
    content: 'This is the content shown for Tab1'
  }, {
    label: 'Tab2',
    icon: SignIcon,
    content: 'And, this is the content for Tab2'
  }, {
    label: 'Tab3',
    icon: SignIcon,
    content: 'Finally, this is the content for Tab3',
    slot: 'custom',
    badge: 'badge'
  }]

  const props = { items }

  renderEach(Tabs, [
    // Props
    ['with items', { props }],
    ['with modelValue', { props: { ...props, modelValue: '1' } }],
    ['with defaultValue', { props: { ...props, defaultValue: '1' } }],
    ['with valueKey', { props: { ...props, valueKey: 'label', defaultValue: 'Tab1' } }],
    ['with labelKey', { props: { ...props, labelKey: 'icon' } }],
    ['with orientation vertical', { props: { ...props, orientation: 'vertical' } }],
    ...sizes.map((size: string) => [`with size ${size}`, { props: { ...props, size } }]),
    ...variants.map((variant: string) => [`with default variant ${variant}`, { props: { ...props, variant } }]),
    ['without content', { props: { ...props, content: false } }],
    ['with unmountOnHide', { props: { ...props, unmountOnHide: false } }],
    ['with as', { props: { ...props, as: 'section' } }],
    ['with class', { props: { ...props, class: 'w-96' } }],
    ['with b24ui', { props: { ...props, b24ui: { content: 'w-full ring ring-red-500' } } }],
    // Slots
    ['with leading slot', { props, slots: { leading: () => 'Leading slot' } }],
    ['with default slot', { props, slots: { default: () => 'Default slot' } }],
    ['with trailing slot', { props, slots: { trailing: () => 'Trailing slot' } }],
    ['with content slot', { props, slots: { content: () => 'Content slot' } }],
    // `defaultValue: '2'` selects the item carrying `slot: 'custom'`. Without
    // it the first tab is active, the custom item's panel is never rendered,
    // and the case was byte-identical to a sibling (#454).
    ['with custom slot', { props: { ...props, defaultValue: '2' }, slots: { custom: () => 'Custom slot' } }]
  ])

  it('passes accessibility tests', async () => {
    const wrapper = await mountSuspended(Tabs, {
      props: {
        items,
        modelValue: '0'
      }
    })

    expect(await axe(wrapper.element)).toHaveNoViolations()
  })
})
