import { describe, it, expect, test } from 'vitest'
import { axe } from 'vitest-axe'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { renderEach } from '../component-render'
import Tree from '../../src/runtime/components/Tree.vue'
import type { TreeItem } from '../../src/runtime/components/Tree.vue'
import theme from '#build/b24ui/tree'
import { expectEmitPayloadType } from '../utils/types'
import SignIcon from '@bitrix24/b24icons-vue/main/SignIcon'
import Cross30Icon from '@bitrix24/b24icons-vue/actions/Cross30Icon'

describe('Tree', () => {
  const sizes = Object.keys(theme.variants.size) as any
  const colors = Object.keys(theme.variants.color) as any

  const items: TreeItem[] = [
    {
      id: 'root',
      label: 'app',
      slot: 'app',
      children: [{
        label: 'composables',
        icon: 'i-bx24-outline-folder',
        children: [
          { label: 'useAuth.ts', icon: 'bx24:outline-file' },
          { label: 'useUser.ts', icon: 'bx24:outline-file' }
        ]
      }]
    },
    { id: 'app-vue', label: 'app.vue', icon: 'i-bx24-outline-file' },
    { id: 'nuxt-config-ts', label: 'nuxt.config.ts', icon: 'i-bx24-outline-tag' }
  ]

  const props = { items }

  renderEach(Tree, [
    // Props
    ['with items', { props }],
    ['with modelValue', { props: { ...props, modelValue: items[0] } }],
    ['with defaultValue', { props: { ...props, defaultValue: items[1] } }],
    // Expanded
    // Reka takes keys here, not items: the key is the label without `getKey` (#454 — an item matched nothing)
    ['with expanded', { props: { ...props, expanded: ['app'] } }],
    ['with defaultExpanded', { props: { ...props, defaultExpanded: ['app', 'composables'] } }],
    // Key mapping
    ['with labelKey', { props: { ...props, labelKey: 'id' } }],
    ['with getKey', { props: { ...props, getKey: (item: TreeItem) => item.id, defaultExpanded: ['root'], modelValue: items[2] } }],
    // Multiple
    ['with multiple', { props: { ...props, multiple: true } }],
    ['with multiple and modelValue', { props: { ...props, multiple: true, modelValue: [items[0], items[1]] } }],
    ['with multiple and defaultValue', { props: { ...props, multiple: true, defaultValue: [items[1], items[2]] } }],
    // Disabled
    ['with disabled', { props: { ...props, disabled: true } }],
    // Nested
    ['without nested', { props: { ...props, nested: false, defaultExpanded: ['app'] } }],
    // Virtualize
    ['with virtualize', { props: { ...props, virtualize: true } }],
    // Item properties
    ['with defautExpanded item', { props: { items: [{ label: 'Default Expanded', defaultExpanded: true, children: items }] } }],
    ['with disabled item', { props: { items: [{ label: 'Disabled item', disabled: true, children: items }] } }],
    // Icons
    ['with trailingIcon', { props: { ...props, trailingIcon: SignIcon } }],
    ['with expandedIcon', { props: { items: [{ label: 'Default Expanded', defaultExpanded: true, children: items }], expandedIcon: SignIcon } }],
    ['with collapsedIcon', { props: { items: [{ label: 'Default Collapsed', defaultExpanded: false, children: items }], collapsedIcon: Cross30Icon } }],
    // Style variants
    ...sizes.filter((size: string) => size !== theme.defaultVariants.size).map((size: string) => [`with size ${size}`, { props: { ...props, size } }]),
    ...colors.filter((color: string) => color !== theme.defaultVariants.color).map((color: string) => [`with color ${color}`, { props: { ...props, color, modelValue: items[1] } }]),
    ['with as', { props: { ...props, as: 'div' } }],
    ['with as object', { props: { ...props, as: { root: 'div', link: 'a' } } }],
    ['with class', { props: { ...props, class: 'absolute' } }],
    ['with b24ui', { props: { ...props, b24ui: { link: 'font-bold' } } }],
    // Slots
    ['with item-wrapper slot', { props, slots: { 'item-wrapper': () => 'wrapper slot' } }],
    ['with item slot', { props, slots: { item: () => 'item slot' } }],
    ['with item-leading slot', { props, slots: { 'item-leading': () => 'leading slot' } }],
    ['with item-trailing slot', { props, slots: { 'item-trailing': () => 'trailing slot' } }],
    ['with dynamic slot', { props, slots: { app: () => 'dynamic slot' } }]
  ])

  it.each([['xs', 2], ['xl', 3]] as const)('keeps the %s fallback for flattened rows with replaced classes', async (size, base) => {
    const wrapper = await mountSuspended(Tree, {
      props: {
        items: [{ label: 'app', defaultExpanded: true, children: [{ label: 'child' }] }],
        nested: false,
        size,
        b24ui: { link: () => 'custom' }
      }
    })
    expect(wrapper.findAll('[data-slot="link"]')[1]?.attributes('style')).toContain(`--ui-control-px-${size}, calc(var(--spacing) * ${base})`)
  })

  it('does not throw when flattened with a custom theme size', async () => {
    const wrapper = await mountSuspended(Tree, {
      props: {
        items: [{ label: 'app', defaultExpanded: true, children: items }],
        nested: false,
        size: 'xxs' as any
      }
    })
    expect(wrapper.exists()).toBe(true)
  })

  // §2 «Icons pass `isUnsafeIcon`»: a string from data reaches `:is` only as an Iconify name.
  it('drops an item icon that is not an icon name', async () => {
    const wrapper = await mountSuspended(Tree, {
      props: {
        items: [{ label: 'unsafe', icon: 'img src=x onerror=alert(1)' }, { label: 'safe', icon: 'i-bx24-outline-file' }]
      }
    })
    const links = wrapper.findAll('[data-slot="link"]')
    expect(links[0]!.find('[data-slot="linkLeadingIcon"]').exists()).toBe(false)
    expect(links[0]!.html()).not.toContain('onerror')
    expect(links[1]!.find('[data-slot="linkLeadingIcon"]').exists()).toBe(true)
  })

  it('marks a parent with the folder icons of the dictionary', async () => {
    const { default: dictionary } = await import('../../src/runtime/dictionary/icons')
    expect(dictionary.folder).toBe('i-bx24-outline-folder')
    expect(dictionary.folderOpen).toBe('i-bx24-solid-folder')

    const wrapper = await mountSuspended(Tree, {
      props: { items: [{ label: 'parent', defaultExpanded: true, children: [{ label: 'child' }] }] }
    })
    const parent = wrapper.findAll('[data-slot="link"]')[0]!
    expect(parent.find('[data-slot="linkLeadingIcon"]').exists()).toBe(true)
    expect(parent.find('[data-slot="linkTrailingIcon"]').exists()).toBe(true)
    expect(wrapper.findAll('[data-slot="link"]')[1]!.find('[data-slot="linkLeadingIcon"]').exists()).toBe(false)
  })

  it('passes accessibility tests', async () => {
    const wrapper = await mountSuspended(Tree, {
      props: {
        ...props,
        modelValue: items[0],
        expanded: [items[0] as any]
      }
    })
    expect(await axe(wrapper.element)).toHaveNoViolations()
  })

  test('should have the correct types', () => {
    expectEmitPayloadType('update:modelValue', () => Tree({
      items: [{ label: 'foo' }, { label: 'baz' }]
    })).toEqualTypeOf<[{ label: string }]>()

    expectEmitPayloadType('update:modelValue', () => Tree({
      items: [{ label: 'foo', id: 'one' }, { label: 'baz', id: 'two' }],
      getKey: i => i.id
    })).toEqualTypeOf<[{ label: string, id: string }]>()
  })
})
