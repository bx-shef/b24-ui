import { h } from 'vue'
import { describe, it, expect, test, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { renderEach } from '../component-render'
import type { AppConfig } from '@nuxt/schema'
import DropdownMenu from '../../src/runtime/components/DropdownMenu.vue'
import type { DropdownMenuItem } from '../../src/runtime/components/DropdownMenu.vue'
import type { ComponentConfig } from '../../src/runtime/types/tv'
import { expectSlotProps } from '../utils/types'
import theme from '#build/b24ui/dropdown-menu'
import SignIcon from '@bitrix24/b24icons-vue/main/SignIcon'
import GitHubIcon from '@bitrix24/b24icons-vue/social/GitHubIcon'

type DropdownMenu = ComponentConfig<typeof theme, AppConfig, 'dropdownMenu'>

describe('DropdownMenu', () => {
  it.each([true, false])('preserves the item icon with externalIcon=%s', async (externalIcon) => {
    const wrapper = await mountSuspended(DropdownMenu, {
      props: { open: true, portal: false, externalIcon, items: [{ label: 'API', icon: SignIcon, target: '_blank', to: 'https://example.org' }] }
    })
    const item = wrapper.get('[data-slot="item"]')
    expect(wrapper.findAllComponents(SignIcon)).toHaveLength(1)
    expect(item.find('[data-slot="itemLabelExternalIcon"]').exists()).toBe(externalIcon)
    expect(item.element.firstElementChild === wrapper.getComponent(SignIcon).element).toBe(externalIcon)
  })

  const colors = Object.keys(theme.variants.color) as any

  const items: DropdownMenuItem[][] = [
    [{
      label: 'My account',
      avatar: {
        src: 'https://github.com/bitrix24.png',
        alt: 'Some User'
      },
      type: 'label'
    }],
    [{
      label: 'Profile',
      icon: SignIcon,
      slot: 'custom'
    }, {
      label: 'Billing',
      icon: SignIcon,
      kbds: ['meta', 'b']
    }, {
      label: 'Settings',
      icon: SignIcon,
      kbds: ['?']
    }], [{
      label: 'Team',
      icon: SignIcon
    }, {
      label: 'Invite users',
      icon: SignIcon,
      children: [[{
        label: 'Invite by email',
        icon: SignIcon
      }, {
        label: 'Invite by link',
        icon: SignIcon,
        kbds: ['meta', 'i']
      }], [{
        label: 'More',
        icon: SignIcon,
        children: [{
          label: 'Import from Slack',
          to: 'https://slack.com',
          target: '_blank'
        }, {
          label: 'Import from Trello'
        }, {
          label: 'Import from Asana'
        }]
      }]]
    }, {
      label: 'New team',
      icon: SignIcon,
      kbds: ['meta', 'n']
    }], [{
      label: 'GitHub',
      icon: GitHubIcon,
      to: 'https://github.com/bitrix24/b24ui',
      target: '_blank'
    }, {
      label: 'Support',
      icon: SignIcon,
      to: '/components/dropdown-menu.html'
    }, {
      type: 'separator'
    }, {
      label: 'Keyboard Shortcuts',
      icon: SignIcon
    }, {
      label: 'API',
      icon: SignIcon,
      disabled: true
    }], [{
      label: 'Logout',
      color: 'air-primary-alert',
      icon: SignIcon,
      kbds: ['shift', 'meta', 'q']
    }]
  ]

  const itemsWithDescription: DropdownMenuItem[][] = [
    [{
      label: 'My account',
      description: 'Account settings',
      avatar: {
        src: 'https://github.com/bitrix24.png'
      },
      type: 'label'
    }],
    [{
      label: 'Profile',
      description: 'View your profile',
      icon: SignIcon,
      slot: 'custom'
    }, {
      label: 'Billing',
      description: 'Manage billing',
      icon: SignIcon,
      kbds: ['meta', 'b']
    }]
  ]

  const props = { open: true, portal: false, items }

  renderEach(DropdownMenu, [
    // Props
    ['with items', { props }],
    ['with items with description', { props: { ...props, items: itemsWithDescription } }],
    ['with labelKey', { props: { ...props, labelKey: 'icon' } }],
    // Inherited from upstream, not a porting slip: `descriptionKey: 'description'`
    // sets the prop to the value it already has, on items carrying no such
    // field — byte-identical to `with items` (#454). Reading the description out
    // of `label` proves the *key* is what the component looks up.
    ['with descriptionKey', { props: { ...props, items: itemsWithDescription, descriptionKey: 'label' } }],
    ['with disabled', { props: { ...props, disabled: true } }],
    ['with arrow', { props: { ...props, arrow: true } }],
    ['with unmountOnHide', { props: { ...props, open: false, unmountOnHide: false } }],
    // The object form takes a different branch of `arrowProps` than the boolean one;
    // it is here because that branch was the only way `arrow` reached the DOM as
    // `arrow="[object Object]"`, and nothing exercised it.
    ['with arrow object', { props: { ...props, arrow: { width: 12, height: 8 } } }],
    ...colors.map((color: string) => [`with color ${color}`, { props: { ...props, color } }]),
    ['with externalIcon', { props: { ...props, externalIcon: SignIcon } }],
    ['without externalIcon', { props: { ...props, externalIcon: false } }],
    ['with filter', { props: { ...props, filter: true } }],
    ['with filter and searchTerm', { props: { ...props, filter: true, searchTerm: 'No match value' } }],
    ['with class', { props: { ...props, class: 'min-w-96' } }],
    ['with b24ui', { props: { ...props, b24ui: { itemLeadingIcon: 'size-4' } } }],
    // Slots
    ['with default slot', { props, slots: { default: () => 'Default slot' } }],
    ['with item slot', { props, slots: { item: () => 'Item slot' } }],
    ['with item-leading slot', { props, slots: { 'item-leading': () => 'Item leading slot' } }],
    ['with item-label slot', { props, slots: { 'item-label': () => 'Item label slot' } }],
    ['with item-description slot', { props: { ...props, items: itemsWithDescription }, slots: { 'item-description': () => 'Item description slot' } }],
    ['with item-trailing slot', { props, slots: { 'item-trailing': () => 'Item trailing slot' } }],
    ['with custom slot', { props, slots: { custom: () => 'Custom slot' } }]
  ])

  it.each([
    [true, false],
    [false, true]
  ])('with unmountOnHide %s keeps the content mounted after closing: %s', async (unmountOnHide, kept) => {
    const wrapper = await mountSuspended(DropdownMenu, {
      props: { ...props, unmountOnHide }
    })

    expect(wrapper.find('[data-slot="content"]').attributes('data-state')).toBe('open')

    await wrapper.setProps({ open: false })

    await vi.waitFor(() => {
      const content = wrapper.find('[data-slot="content"]')
      expect(content.exists()).toBe(kept)
      if (kept) {
        expect(content.attributes('data-state')).toBe('closed')
        // `v-show` hides the popper wrapper around the content
        expect((content.element.parentElement as HTMLElement).style.display).toBe('none')
      }
    })
  })

  it('focuses the filter input on reopen with unmountOnHide false', async () => {
    const wrapper = await mountSuspended(DropdownMenu, {
      props: { open: false, portal: false, filter: true, unmountOnHide: false, items: [{ label: 'Apple' }, { label: 'Banana' }] },
      slots: { default: () => h('button', 'Open') },
      attachTo: document.body
    })
    const input = wrapper.find('input').element

    for (let i = 0; i < 2; i++) {
      await wrapper.setProps({ open: true })
      await vi.waitFor(() => expect(document.activeElement).toBe(input))

      await wrapper.setProps({ open: false })
      await vi.waitFor(() => expect(document.activeElement).not.toBe(input))
    }

    wrapper.unmount()
  })

  it('keeps a prevented content openAutoFocus on reopen with unmountOnHide false', async () => {
    const wrapper = await mountSuspended(DropdownMenu, {
      props: { open: false, portal: false, filter: true, unmountOnHide: false, items: [{ label: 'Apple' }], content: { onOpenAutoFocus: (e: Event) => e.preventDefault() } },
      slots: { default: () => h('button', 'Open') },
      attachTo: document.body
    })
    const input = wrapper.find('input').element
    // Let the input's own mount `autofocus` run first
    await new Promise(resolve => setTimeout(resolve, 20))

    await wrapper.setProps({ open: true })
    await wrapper.setProps({ open: false })
    await vi.waitFor(() => expect(document.activeElement).not.toBe(input))

    await wrapper.setProps({ open: true })
    await new Promise(resolve => setTimeout(resolve, 20))

    expect(document.activeElement).not.toBe(input)

    wrapper.unmount()
  })

  it.each([true, false])('keeps the root search on reopen with unmountOnHide %s', async (unmountOnHide) => {
    const wrapper = await mountSuspended(DropdownMenu, {
      props: { open: true, portal: false, filter: true, unmountOnHide, items: [{ label: 'Apple' }, { label: 'Banana' }] },
      slots: { default: () => h('button', 'Open') },
      attachTo: document.body
    })

    await wrapper.find('input').setValue('App')

    await wrapper.setProps({ open: false })
    await vi.waitFor(() => expect(wrapper.find('[data-slot="content"]').exists()).toBe(!unmountOnHide))
    await wrapper.setProps({ open: true })

    await vi.waitFor(() => expect((wrapper.find('input').element as HTMLInputElement).value).toBe('App'))
    expect(wrapper.findAll('[role="menuitem"]')).toHaveLength(1)

    wrapper.unmount()
  })

  it.each([true, false])('resets a sub menu search on reopen with unmountOnHide %s', async (unmountOnHide) => {
    const wrapper = await mountSuspended(DropdownMenu, {
      props: { open: true, portal: false, unmountOnHide, items: [{ label: 'More', open: true, filter: true, children: [{ label: 'Apple' }, { label: 'Banana' }] }] },
      slots: { default: () => h('button', 'Open') },
      attachTo: document.body
    })

    await wrapper.find('input').setValue('App')
    expect(wrapper.findAll('[role="menuitem"]')).toHaveLength(2)

    await wrapper.setProps({ open: false })
    await vi.waitFor(() => expect(wrapper.find('[data-slot="content"]').exists()).toBe(!unmountOnHide))
    await wrapper.setProps({ open: true })

    await vi.waitFor(() => expect((wrapper.find('input').element as HTMLInputElement).value).toBe(''))
    expect(wrapper.findAll('[role="menuitem"]')).toHaveLength(3)

    wrapper.unmount()
  })

  it('keeps the branch search when only the submenu is reopened', async () => {
    const wrapper = await mountSuspended(DropdownMenu, {
      props: { open: true, portal: false, items: [{ label: 'More', filter: true, children: [{ label: 'Apple' }, { label: 'Banana' }] }] },
      slots: { default: () => h('button', 'Open') },
      attachTo: document.body
    })

    const trigger = wrapper.get('[role=menuitem]')
    await trigger.trigger('keydown', { key: 'ArrowRight' })
    await vi.waitFor(() => expect(wrapper.find('input').exists()).toBe(true))
    await wrapper.get('input').setValue('App')
    await wrapper.findAll('[role=menu]')[1]!.trigger('keydown', { key: 'ArrowLeft' })
    await vi.waitFor(() => expect(wrapper.find('input').exists()).toBe(false))
    await trigger.trigger('keydown', { key: 'ArrowRight' })
    await vi.waitFor(() => expect(wrapper.get('input').element.value).toBe('App'))
    wrapper.unmount()
  })

  it('opens a submenu with ArrowRight', async () => {
    const wrapper = await mountSuspended(DropdownMenu, {
      props: { open: true, portal: false, items: [{ label: 'More', children: [{ label: 'Leaf' }] }] },
      slots: { default: () => h('button', 'Open') },
      attachTo: document.body
    })

    const trigger = wrapper.get('[role=menuitem]')
    await trigger.trigger('keydown', { key: 'ArrowRight' })
    await vi.waitFor(() => expect(wrapper.text()).toContain('Leaf'))
    wrapper.unmount()
  })

  it('keeps item and boundary slots through two nested levels', async () => {
    const content = { class: 'custom-branch', as: 'section', title: 'unexpected' }
    const items = [{ label: 'First', open: true, content, children: [{ label: 'Second', open: true, children: [[{ label: 'Leaf' }]] }] }]
    const wrapper = await mountSuspended({
      components: { DropdownMenu },
      setup: () => ({ items }),
      template: `<DropdownMenu open :portal="false" :items="items">
        <template #content-top="{ sub }"><strong>{{ sub ? 'nested' : 'root' }}</strong></template>
        <template #item-label="{ item }"><em>{{ item.label }}</em></template>
      </DropdownMenu>`
    })

    expect(wrapper.get('.custom-branch').element.tagName).not.toBe('SECTION')
    expect(wrapper.get('.custom-branch').attributes('title')).toBeUndefined()
    expect(wrapper.findAll('strong').map(el => el.text())).toEqual(['root', 'nested', 'nested'])
    expect(wrapper.findAll('em').map(el => el.text())).toEqual(['First', 'Second', 'Leaf'])
    wrapper.unmount()
  })

  it('passes accessibility tests', async () => {
    const wrapper = await mountSuspended(DropdownMenu, {
      props
    })

    expect(await axe(wrapper.element, {
      rules: {
        // "Certain ARIA roles must contain particular children (aria-required-children)"
        //
        // Fix any of the following:
        //  Element has children which are not allowed: img[tabindex]
        'aria-required-children': { enabled: false }
      }
    })).toHaveNoViolations()
  })

  test('should have the correct types', () => {
    // normal
    expectSlotProps('item', () => DropdownMenu({
      items: [{ label: 'foo', value: 'bar' }]
    })).toEqualTypeOf<{ item: { label: string, value: string }, index: number, active: boolean, b24ui: DropdownMenu['b24ui'] }>()

    // groups
    expectSlotProps('item', () => DropdownMenu({
      items: [[{ label: 'foo', value: 'bar' }]]
    })).toEqualTypeOf<{ item: { label: string, value: string }, index: number, active: boolean, b24ui: DropdownMenu['b24ui'] }>()

    // custom
    expectSlotProps('item', () => DropdownMenu({
      items: [{ label: 'foo', value: 'bar', custom: 'nice' }]
    })).toEqualTypeOf<{ item: { label: string, value: string, custom: string }, index: number, active: boolean, b24ui: DropdownMenu['b24ui'] }>()

    // custom + groups
    expectSlotProps('item', () => DropdownMenu({
      items: [[{ label: 'foo', value: 'bar', custom: 'nice' }]]
    })).toEqualTypeOf<{ item: { label: string, value: string, custom: string }, index: number, active: boolean, b24ui: DropdownMenu['b24ui'] }>()
  })
})
