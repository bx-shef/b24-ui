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
    // Reka uses string keys for expansion. Items without IDs here fall back to their labels.
    ['with expanded', { props: { ...props, expanded: ['app'] } }],
    ['with defaultExpanded', { props: { ...props, defaultExpanded: ['app', 'composables'] } }],
    // Key mapping
    ['with labelKey', { props: { ...props, labelKey: 'id' } }],
    ['with valueKey', { props: { ...props, valueKey: 'id', expanded: ['root'], modelValue: items[1] } }],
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
    expect(wrapper.findAll('[data-slot="link"]')[1]?.attributes('style')).toContain(`--ui-control-px-${size}, calc(var(--b24ui-tree-spacing, var(--spacing, 0.25rem)) * ${base})`)
    expect(wrapper.findAll('[data-slot="link"]')[1]?.attributes('style')).toContain(`--ui-control-icon-size-${size}`)
    expect(wrapper.findAll('[data-slot="link"]')[1]?.attributes('style')).not.toContain('var(--ui-control-px,')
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

  it('uses a custom valueKey to keep duplicate labels independent', async () => {
    const wrapper = await mountSuspended(Tree, {
      props: {
        valueKey: 'path',
        modelValue: { label: 'references', path: 'module/references' },
        items: [
          {
            label: 'references',
            path: 'root-references',
            defaultExpanded: true,
            children: [{ label: 'nuxt.md', path: 'root-references/nuxt.md' }]
          },
          {
            label: 'module',
            path: 'module',
            defaultExpanded: true,
            children: [
              {
                label: 'references',
                path: 'module/references',
                defaultExpanded: true,
                children: [{ label: 'querying.md', path: 'module/references/querying.md' }]
              }
            ]
          }
        ]
      }
    })

    const foundItems = wrapper.findAll('[role="treeitem"]')
    const initialRootReferences = foundItems.find(item => item.text() === 'references' && item.attributes('aria-level') === '1')
    const nestedReferences = foundItems.find(item => item.text() === 'references' && item.attributes('aria-level') === '2')

    expect(nestedReferences).toBeDefined()
    expect(initialRootReferences?.attributes('aria-selected')).toBe('false')
    expect(nestedReferences?.attributes('aria-selected')).toBe('true')

    await nestedReferences!.trigger('click')

    const updatedFoundItems = wrapper.findAll('[role="treeitem"]')
    const rootReferences = updatedFoundItems.find(item => item.text() === 'references' && item.attributes('aria-level') === '1')
    const reopenedNestedReferences = updatedFoundItems.find(item => item.text() === 'references' && item.attributes('aria-level') === '2')

    expect(rootReferences?.attributes('aria-expanded')).toBe('true')
    expect(reopenedNestedReferences?.attributes('aria-expanded')).toBe('false')
  })

  it('uses value as the default item key', async () => {
    const wrapper = await mountSuspended(Tree, {
      props: {
        expanded: ['root-references'],
        items: [
          {
            label: 'references',
            value: 'root-references',
            children: [{ label: 'nuxt.md', value: 'root-references/nuxt.md' }]
          }
        ]
      }
    })

    expect(wrapper.get('[role="treeitem"]').attributes('aria-expanded')).toBe('true')
  })

  it('keeps an empty string value as the item key', async () => {
    const wrapper = await mountSuspended(Tree, {
      props: {
        expanded: [''],
        items: [
          {
            label: 'references',
            value: '',
            children: [{ label: 'nuxt.md', value: 'nuxt.md' }]
          }
        ]
      }
    })

    expect(wrapper.get('[role="treeitem"]').attributes('aria-expanded')).toBe('true')
  })

  it('expands an item with an empty string value by default', async () => {
    const wrapper = await mountSuspended(Tree, {
      props: {
        items: [
          {
            label: 'references',
            value: '',
            defaultExpanded: true,
            children: [{ label: 'nuxt.md', value: 'nuxt.md' }]
          }
        ]
      }
    })

    expect(wrapper.get('[role="treeitem"]').attributes('aria-expanded')).toBe('true')
  })

  it('falls back to label when value is not provided', async () => {
    const wrapper = await mountSuspended(Tree, {
      props: {
        expanded: ['references'],
        items: [
          {
            label: 'references',
            children: [{ label: 'nuxt.md' }]
          }
        ]
      }
    })

    expect(wrapper.get('[role="treeitem"]').attributes('aria-expanded')).toBe('true')
  })

  it('emits getKey values for expanded state', async () => {
    const wrapper = await mountSuspended(Tree, {
      props: {
        valueKey: 'path',
        getKey: item => item.id,
        items: [
          {
            id: 'custom-key',
            label: 'label-key',
            path: 'path-key',
            children: [{ id: 'child-key', label: 'child-label', path: 'child-path' }]
          }
        ]
      }
    })

    await wrapper.get('[role="treeitem"]').trigger('click')

    expect(wrapper.emitted('update:expanded')).toEqual([[['custom-key']]])
  })

  it('keeps an empty string getKey result as the item key', async () => {
    const wrapper = await mountSuspended(Tree, {
      props: {
        getKey: () => '',
        items: [
          {
            label: 'references',
            value: 'references',
            children: [{ label: 'nuxt.md' }]
          }
        ]
      }
    })

    await wrapper.get('[role="treeitem"]').trigger('click')

    expect(wrapper.emitted('update:expanded')).toEqual([[['']]])
  })

  it('uses the label for existing object payloads', async () => {
    const wrapper = await mountSuspended(Tree, {
      props: { expanded: ['Root'], items: [{ value: { id: 1 }, label: 'Root', children: [{ label: 'Child' }] }] }
    })
    expect(wrapper.get('[role="treeitem"]').attributes('aria-expanded')).toBe('true')
  })

  it('keeps a numeric zero key when expanding by default', async () => {
    const wrapper = await mountSuspended(Tree, {
      props: { items: [{ value: 0, label: 'Root', defaultExpanded: true, children: [{ label: 'Child' }] }] }
    })
    expect(wrapper.get('[role="treeitem"]').attributes('aria-expanded')).toBe('true')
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
