import { describe, expect, test, vi } from 'vitest'
import { useAppConfig } from '#imports'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import type { ThemeProps, ThemeSlots } from '../../src/runtime/components/Theme.vue'
import App from '../../src/runtime/components/App.vue'
import Theme from '../../src/runtime/components/Theme.vue'
import { renderEach, componentRender } from '../component-render'
import { h, ref, nextTick } from 'vue'
import { TooltipProvider } from 'reka-ui'
import Container from '../../src/runtime/components/Container.vue'
import { B24Link as Link } from '#components'
import Button from '../../src/runtime/components/Button.vue'
import Badge from '../../src/runtime/components/Badge.vue'
import Alert from '../../src/runtime/components/Alert.vue'
import Input from '../../src/runtime/components/Input.vue'
import Checkbox from '../../src/runtime/components/Checkbox.vue'
import CheckboxGroup from '../../src/runtime/components/CheckboxGroup.vue'
import FileUpload from '../../src/runtime/components/FileUpload.vue'
import Tooltip from '../../src/runtime/components/Tooltip.vue'
import Form from '../../src/runtime/components/Form.vue'
import FormField from '../../src/runtime/components/FormField.vue'
import FieldGroup from '../../src/runtime/components/FieldGroup.vue'
import Avatar from '../../src/runtime/components/Avatar.vue'
import AvatarGroup from '../../src/runtime/components/AvatarGroup.vue'
import Popover from '../../src/runtime/components/Popover.vue'
import Modal from '../../src/runtime/components/Modal.vue'
import Slideover from '../../src/runtime/components/Slideover.vue'
import Drawer from '../../src/runtime/components/Drawer.vue'
import InputMenu from '../../src/runtime/components/InputMenu.vue'
import Collapsible from '../../src/runtime/components/Collapsible.vue'
import Accordion from '../../src/runtime/components/Accordion.vue'
import Pagination from '../../src/runtime/components/Pagination.vue'
import Switch from '../../src/runtime/components/Switch.vue'
import DashboardGroup from '../../src/runtime/components/DashboardGroup.vue'
import DashboardSearch from '../../src/runtime/components/DashboardSearch.vue'
import type { ButtonProps } from '../../src/runtime/types'

type CaseOptions = { props?: ThemeProps, slots?: ThemeSlots }

describe('Theme', () => {
  test('keeps theme defaults around App and respects explicit button sizes', async () => {
    const wrapper = await mountSuspended({
      components: { Theme, App, Button },
      template: `
        <Theme :props="{ button: { size: 'sm' } }">
          <App>
            <Button id="inherited" label="Default" />
            <Button id="explicit" label="Large" size="lg" />
          </App>
        </Theme>
      `
    })
    expect(wrapper.get('#inherited').classes()).toContain('ui-btn-sm')
    expect(wrapper.get('#explicit').classes()).toContain('ui-btn-lg')
  })

  test('scopes variant classes and safe Air icon overrides to descendants', async () => {
    const marker = () => h('svg', { 'data-test': 'scoped-icon' })
    const token = ref('nested-class')
    const wrapper = await mountSuspended({
      components: { Button, Theme },
      setup: () => ({ marker, token }),
      template: `<div>
        <Theme :variants="{ button: { size: { md: { base: 'outer-class' } } } }" :icons="{ chevronDown: marker }">
          <Button use-dropdown label="Outer" size="md" />
          <Theme :variants="{ button: { size: { md: { base: [token] } } } }">
            <Button use-dropdown label="Inner" size="md" />
          </Theme>
          <Theme :icons="{ chevronDown: 'script' }"><Button use-dropdown label="Safe" /></Theme>
        </Theme>
        <Button use-dropdown label="Outside" size="md" />
      </div>`
    })
    const buttons = wrapper.findAll('button')
    expect(buttons[0]!.classes()).toContain('outer-class')
    expect(buttons[1]!.classes()).toContain('nested-class')
    expect(buttons[1]!.classes()).toContain('outer-class')
    expect(buttons[3]!.classes()).not.toContain('outer-class')
    expect(wrapper.findAll('[data-test="scoped-icon"]')).toHaveLength(2)
    expect(wrapper.find('script').exists()).toBe(false)
    token.value = 'updated-class'
    await nextTick()
    expect(buttons[1]!.classes()).toContain('updated-class')
    wrapper.unmount()
  })

  test('applies each level in order and keeps separate slots when using shorthand', async () => {
    const wrapper = await mountSuspended({
      components: { Theme, Button },
      template: `<Theme :b24ui="{ button: { base: 'rounded-full shadow-lg' } }" :variants="{ button: { size: { md: { label: 'outer-label' } } } }">
        <Theme :variants="{ button: { size: { md: 'rounded-xl' } } }">
          <Button label="Nested" size="md" :b24ui="{ base: 'local-class' }" />
        </Theme>
      </Theme>`
    })
    const classes = wrapper.get('button').classes()
    expect(classes).toEqual(expect.arrayContaining(['shadow-lg', 'rounded-xl', 'local-class']))
    expect(classes).not.toContain('rounded-full')
    expect(wrapper.get('.outer-label').text()).toBe('Nested')
  })

  test('unstyled is inherited and nested false restores Air', async () => {
    const wrapper = await mountSuspended({
      components: { Theme, Container },
      template: `<div>
        <Theme unstyled>
          <Theme><Container id="bare" class="local" :b24ui="{ root: 'custom' }" /></Theme>
          <Theme :unstyled="false"><Container id="restored" /></Theme>
        </Theme>
        <Container id="outside" />
      </div>`
    })
    expect(wrapper.get('#bare').classes().sort()).toEqual(['custom', 'local'])
    expect(wrapper.get('#outside').classes()).toContain('mx-auto')
    expect(wrapper.get('#restored').classes()).toEqual(wrapper.get('#outside').classes())
  })

  test('app-wide unstyled retains configured slots', async () => {
    const config = useAppConfig().b24ui as Record<string, any>
    const previous = { unstyled: config.unstyled, container: config.container }
    try {
      config.unstyled = true
      config.container = { slots: { root: 'configured' } }
      const wrapper = await mountSuspended(Container)
      expect(wrapper.classes()).toEqual(['configured'])
      wrapper.unmount()
    } finally {
      for (const [key, value] of Object.entries(previous)) {
        if (value === undefined) Reflect.deleteProperty(config, key)
        else config[key] = value
      }
    }
  })

  test('wildcard defaults preserve the Button palette and explicit sizes', async () => {
    const wrapper = await mountSuspended({
      components: { Theme, Button, Checkbox },
      template: `
        <Theme :props="{ '*': { color: 'air-primary-alert', size: 'lg' } }">
          <Button label="Air" />
          <Checkbox label="Large" />
          <Checkbox label="Explicit" size="xs" />
        </Theme>
      `
    })
    expect(wrapper.get('button').classes()).not.toContain('--style-filled-alert')
    expect(wrapper.html()).toContain('style-filled-alert')
    expect(wrapper.findAll('[role="checkbox"]').map(el => el.classes().find(c => c.startsWith('size-')))).toEqual(['size-5', 'size-3'])
  })

  test('app defaults respect component, scope and explicit overrides', async () => {
    const config = useAppConfig().b24ui as Record<string, any>
    const saved = { defaults: config.defaultVariants, checkbox: config.checkbox }
    try {
      config.defaultVariants = { size: 'lg' }
      const render = () => mountSuspended({
        components: { Theme, Checkbox },
        template: `<div>
          <Checkbox label="App" />
          <Theme :props="{ '*': { size: 'sm' } }"><Checkbox label="Scoped" /></Theme>
          <Theme :props="{ '*': { size: '3xs' } }"><Checkbox label="Unsupported" /></Theme>
        </div>`
      })
      const first = await render()
      expect(first.findAll('[role="checkbox"]')[0]!.classes()).toContain('size-5')
      expect(first.findAll('[role="checkbox"]')[1]!.classes()).toContain('size-3.5')
      expect(first.findAll('[role="checkbox"]')[2]!.classes()).toContain('size-5')
      first.unmount()
      config.checkbox = { defaultVariants: { size: 'xs' } }
      const second = await render()
      expect(second.findAll('[role="checkbox"]')).toHaveLength(3)
      for (const el of second.findAll('[role="checkbox"]')) expect(el.classes()).toContain('size-3')
      second.unmount()
    } finally {
      if (saved.defaults === undefined) delete config.defaultVariants
      else config.defaultVariants = saved.defaults
      if (saved.checkbox === undefined) delete config.checkbox
      else config.checkbox = saved.checkbox
    }
  })

  test.each([false, true])('local and inner layout overrides beat outer defaults (array=%s)', async (array) => {
    const classes = (value: string) => array ? [value] : value
    const wrapper = await mountSuspended(Theme, {
      props: { b24ui: { container: { root: classes('p-2') } } },
      slots: { default: () => [
        h(Container, { id: 'local-base', b24ui: { base: classes('p-8') } }),
        h(Theme, { props: { container: { b24ui: { base: classes('p-4') } } } }, {
          default: () => h(Container, { id: 'inner-base' })
        })
      ] }
    })
    expect(wrapper.get('#local-base').classes()).toContain('p-8')
    expect(wrapper.get('#inner-base').classes()).toContain('p-4')
  })

  test('Link uses scoped styles, respects local overrides and leaves raw links alone', async () => {
    const wrapper = await mountSuspended(Theme, {
      props: { b24ui: { link: { base: 'scoped-link' } } },
      slots: { default: () => [
        h(Link, { id: 'scoped' }),
        h(Link, { id: 'local', b24ui: { base: 'local-link' } }),
        h(Link, { id: 'raw', raw: true })
      ] }
    })
    expect(wrapper.get('#scoped').classes()).toContain('scoped-link')
    expect(wrapper.get('#local').classes()).toContain('local-link')
    expect(wrapper.get('#local').classes()).toContain('scoped-link')
    expect(wrapper.get('#raw').classes()).not.toContain('scoped-link')
  })

  renderEach(
    Theme,
    [
    // Props
      [
        'with empty b24ui',
      {
        props: { b24ui: {} },
        slots: { default: () => [h(Button, { label: 'Button' })] }
      } satisfies CaseOptions,
      []
      ],
      [
        'with theme applied to button base slot',
      {
        props: { b24ui: { button: { label: 'text-[#ff0]', base: 'px-[1.234rem]' } } },
        slots: { default: () => [h(Button, { label: 'Button' })] }
      } satisfies CaseOptions,
      ['px-[1.234rem]', 'text-[#ff0]']
      ],
      [
        'with b24ui prop taking priority over theme',
      {
        props: { b24ui: { button: { label: 'text-[#ff0]', base: 'px-[1.234rem]' } } },
        slots: { default: () => [h(Button, { label: 'Button', b24ui: { base: 'px-[2.234rem]' } })] }
      } satisfies CaseOptions,
      ['px-[2.234rem]']
      ],
      [
        'with nested theme overriding outer theme',
      {
        props: { b24ui: { button: { label: 'text-[#ff0]', base: 'px-[1.234rem]' } } },
        slots: { default: () => [h(Theme, { b24ui: { button: { label: 'text-[#000]', base: 'px-[2.234rem]' } } }, () => [h(Button, { label: 'Button' })])] }
      } satisfies CaseOptions,
      ['px-[2.234rem]', 'text-[#000]']
      ],
      [
        'with theme applied to badge',
      {
        props: { b24ui: { badge: { base: 'rounded-[1.234rem]' } } },
        slots: { default: () => [h(Badge, { label: 'Badge' })] }
      } satisfies CaseOptions,
      ['rounded-[1.234rem]']
      ],
      [
        'with theme applied to alert',
      {
        props: { b24ui: { alert: { root: 'border-[3px]' } } },
        slots: { default: () => [h(Alert, { title: 'Alert' })] }
      } satisfies CaseOptions,
      ['border-[3px]']
      ],
      [
        'with theme applied to multiple component types',
      {
        props: { b24ui: { button: { base: 'px-[1.234rem]' }, badge: { base: 'rounded-[1.234rem]' } } },
        slots: {
          default: () => [
            h(Button, { label: 'Button' }),
            h(Badge, { label: 'Badge' })
          ]
        }
      } satisfies CaseOptions,
      ['px-[1.234rem]', 'rounded-[1.234rem]']
      ],
      [
        'with theme not affecting unrelated component',
      {
        props: { b24ui: { badge: { base: 'rounded-[1.234rem]' } } },
        slots: { default: () => [h(Button, { label: 'Button' })] }
      } satisfies CaseOptions,
      []
      ]
    ],
    async (nameOrHtml, options, contains) => {
      const html = await componentRender(nameOrHtml, options, Theme)
      expect(html).toMatchSnapshot()
      contains.forEach((c) => {
        expect(html).toContain(c)
      })
    }
  )

  test('applies theme classes to child component', async () => {
    const wrapper = await mountSuspended({
      components: { Theme, Button },
      template: `
        <Theme :b24ui="{ button: { base: 'test-theme-class' } }">
          <Button label="Themed" />
        </Theme>
      `
    })

    expect(wrapper.find('button').classes()).toContain('test-theme-class')
  })

  test('child b24ui prop takes priority over theme', async () => {
    const wrapper = await mountSuspended({
      components: { Theme, Button },
      template: `
        <Theme :b24ui="{ button: { base: 'theme-class' } }">
          <Button label="Themed" :b24ui="{ base: 'b24ui-prop-class' }" />
        </Theme>
      `
    })

    expect(wrapper.find('button').classes()).toContain('b24ui-prop-class')
    expect(wrapper.find('button').classes()).toContain('theme-class')
  })

  test('nested theme overrides outer theme', async () => {
    const wrapper = await mountSuspended({
      components: { Theme, Button },
      template: `
        <Theme :b24ui="{ button: { base: 'outer-theme-class' } }">
          <Theme :b24ui="{ button: { base: 'inner-theme-class' } }">
            <Button label="Themed" />
          </Theme>
        </Theme>
      `
    })

    expect(wrapper.find('button').classes()).toContain('inner-theme-class')
    expect(wrapper.find('button').classes()).toContain('outer-theme-class')
  })

  test('deeply nested themes (3 levels)', async () => {
    const wrapper = await mountSuspended({
      components: { Theme, Button },
      template: `
        <Theme :b24ui="{ button: { base: 'level-1-class' } }">
          <Theme :b24ui="{ button: { base: 'level-2-class' } }">
            <Theme :b24ui="{ button: { base: 'level-3-class' } }">
              <Button label="Themed" />
            </Theme>
          </Theme>
        </Theme>
      `
    })

    expect(wrapper.find('button').classes()).toContain('level-3-class')
    expect(wrapper.find('button').classes()).toContain('level-2-class')
    expect(wrapper.find('button').classes()).toContain('level-1-class')
  })

  test('applies theme to multiple children of same type', async () => {
    const wrapper = await mountSuspended({
      components: { Theme, Button },
      template: `
        <Theme :b24ui="{ button: { base: 'shared-theme-class' } }">
          <Button label="First" />
          <Button label="Second" />
        </Theme>
      `
    })

    const buttons = wrapper.findAll('button')
    expect(buttons).toHaveLength(2)
    buttons.forEach((button) => {
      expect(button.classes()).toContain('shared-theme-class')
    })
  })

  test('applies theme to different component types simultaneously', async () => {
    const wrapper = await mountSuspended({
      components: { Theme, Button, Badge },
      template: `
        <Theme :b24ui="{ button: { base: 'button-theme-class' }, badge: { base: 'badge-theme-class' } }">
          <Button label="Themed Button" />
          <Badge label="Themed Badge" />
        </Theme>
      `
    })

    expect(wrapper.find('button').classes()).toContain('button-theme-class')
    expect(wrapper.find('span').classes()).toContain('badge-theme-class')
  })

  test('theme does not leak outside its scope', async () => {
    const wrapper = await mountSuspended({
      components: { Theme, Button },
      template: `
        <div>
          <Theme :b24ui="{ button: { base: 'inside-theme-class' } }">
            <Button label="Inside" class="inside-btn" />
          </Theme>
          <Button label="Outside" class="outside-btn" />
        </div>
      `
    })

    expect(wrapper.find('.inside-btn').classes()).toContain('inside-theme-class')
    expect(wrapper.find('.outside-btn').classes()).not.toContain('inside-theme-class')
  })

  test('reacts to theme prop changes', async () => {
    const b24ui = ref<any>({ button: { base: 'initial-class' } })

    const wrapper = await mountSuspended({
      components: { Theme, Button },
      setup: () => ({ b24ui }),
      template: `
        <Theme :b24ui="b24ui">
          <Button label="Themed" />
        </Theme>
      `
    })

    expect(wrapper.find('button').classes()).toContain('initial-class')

    b24ui.value = { button: { base: 'updated-class' } }
    await nextTick()

    expect(wrapper.find('button').classes()).toContain('updated-class')
    expect(wrapper.find('button').classes()).not.toContain('initial-class')
  })

  test('applies theme to input component', async () => {
    const wrapper = await mountSuspended({
      components: { Theme, Input },
      template: `
        <Theme :b24ui="{ input: { root: 'input-theme-class' } }">
          <Input placeholder="Themed input" />
        </Theme>
      `
    })

    expect(wrapper.find('[data-slot="root"]').classes()).toContain('input-theme-class')
  })

  test(':props applies prop defaults to child', async () => {
    const wrapper = await mountSuspended({
      components: { Theme, Button },
      template: `
        <Theme :props="{ button: { color: 'air-primary-alert' } }">
          <Button label="Themed" />
        </Theme>
      `
    })

    expect(wrapper.find('button').classes()).toContain('--style-filled-alert')
    expect(wrapper.find('button').classes()).not.toContain('--style-filled')
  })

  test('explicit prop wins over :props (other theme props still flow through)', async () => {
    const wrapper = await mountSuspended({
      components: { Theme, Button },
      template: `
        <Theme :props="{ button: { color: 'air-primary-alert' } }">
          <Button label="Override" color="air-primary" />
        </Theme>
      `
    })

    expect(wrapper.find('button').classes()).toContain('--style-filled')
    expect(wrapper.find('button').classes()).not.toContain('--style-filled-alert')
  })

  test(':props applies to multiple component types simultaneously', async () => {
    const wrapper = await mountSuspended({
      components: { Theme, Button, Checkbox },
      template: `
        <Theme :props="{ button: { color: 'air-primary-alert' }, checkbox: { color: 'air-primary-success' } }">
          <Button label="Themed Button" />
          <Checkbox model-value label="Themed Checkbox" />
        </Theme>
      `
    })

    expect(wrapper.find('button').classes()).toContain('--style-filled-alert')
    expect(wrapper.html()).toContain('style-filled-success')
  })

  test(':props does not leak outside scope', async () => {
    const wrapper = await mountSuspended({
      components: { Theme, Button },
      template: `
        <div>
          <Theme :props="{ button: { color: 'air-primary-alert' } }">
            <Button label="Inside" class="inside-btn" />
          </Theme>
          <Button label="Outside" class="outside-btn" />
        </div>
      `
    })

    expect(wrapper.find('.inside-btn').classes()).toContain('--style-filled-alert')
    expect(wrapper.find('.outside-btn').classes()).not.toContain('--style-filled-alert')
  })

  test('nested :props inherits non-overridden keys from outer', async () => {
    const wrapper = await mountSuspended({
      components: { Theme, Button },
      template: `
        <Theme :props="{ button: { color: 'air-primary-alert' } }">
          <Button label="Outer" class="outer-btn" />
          <Theme :props="{ button: { color: 'air-primary-success' } }">
            <Button label="Inner" class="inner-btn" />
          </Theme>
        </Theme>
      `
    })

    expect(wrapper.find('.outer-btn').classes()).toContain('--style-filled-alert')
    expect(wrapper.find('.inner-btn').classes()).toContain('--style-filled-success')
    expect(wrapper.find('.inner-btn').classes()).not.toContain('--style-filled-alert')
  })

  // Real-world layout: an outer `<B24Theme :props>` set near the root configures
  // a "global" component (e.g. tooltip), and an inner `<B24Theme :props>` further
  // down the tree only overrides a different component (e.g. button). Both
  // should compose: tooltips below the inner theme still inherit the outer's
  // tooltip defaults, and the inner's button override applies only locally.
  test('nested :props inherits across different components', async () => {
    const wrapper = await mountSuspended({
      components: { Theme, TooltipProvider, Tooltip, Button },
      template: `
        <Theme :props="{ tooltip: { arrow: true }, button: { color: 'air-primary-alert' } }">
          <TooltipProvider>
            <Theme :props="{ button: { color: 'air-primary-success' } }">
              <Tooltip text="Inner tooltip" :open="true" :portal="false">
                <Button label="Inner" class="inner-btn" />
              </Tooltip>
            </Theme>
          </TooltipProvider>
        </Theme>
      `
    })

    // Inner button picks up the inner theme's color override, but inherits
    // `variant: 'soft'` from the outer theme (proven by `--style-filled-success` —
    // the soft variant of success).
    expect(wrapper.find('.inner-btn').classes()).toContain('--style-filled-success')
    expect(wrapper.find('.inner-btn').classes()).not.toContain('--style-filled-alert')

    // Tooltip below the inner theme inherits the outer theme's `arrow: true`
    // because the inner theme didn't touch the `tooltip` key.
    expect(wrapper.find('[data-slot="arrow"]').exists()).toBe(true)
  })

  test('reacts to :props changes', async () => {
    const themeProps = ref<{ button: Partial<ButtonProps> }>({ button: { color: 'air-primary-alert' } })

    const wrapper = await mountSuspended({
      components: { Theme, Button },
      setup: () => ({ themeProps }),
      template: `
        <Theme :props="themeProps">
          <Button label="Themed" />
        </Theme>
      `
    })

    expect(wrapper.find('button').classes()).toContain('--style-filled-alert')

    themeProps.value = { button: { color: 'air-primary-success' } }
    await nextTick()

    expect(wrapper.find('button').classes()).toContain('--style-filled-success')
    expect(wrapper.find('button').classes()).not.toContain('--style-filled-alert')
  })

  test(':props and :b24ui work together', async () => {
    const wrapper = await mountSuspended({
      components: { Theme, Button },
      template: `
        <Theme
          :props="{ button: { color: 'air-primary-alert' } }"
          :b24ui="{ button: { base: 'rounded-full' } }"
        >
          <Button label="Both" />
        </Theme>
      `
    })

    expect(wrapper.find('button').classes()).toContain('--style-filled-alert')
    expect(wrapper.find('button').classes()).toContain('rounded-full')
  })

  // A `class` inside `:props` is merged with the component's own `class` instead
  // of being replaced by it, otherwise any component setting a class would lose
  // the theme class entirely.
  test(':props class merges with an explicit class on the component', async () => {
    const wrapper = await mountSuspended({
      components: { Theme, Button },
      template: `
        <Theme :props="{ button: { class: 'rounded-full' } }">
          <Button label="Themed" class="hidden lg:inline-flex" />
        </Theme>
      `
    })

    const classes = wrapper.find('button').classes()
    expect(classes).toContain('rounded-full')
    expect(classes).toContain('hidden')
    expect(classes).toContain('lg:inline-flex')
  })

  test(':props class is overridden by a conflicting explicit class', async () => {
    const wrapper = await mountSuspended({
      components: { Theme, Button },
      template: `
        <Theme :props="{ button: { class: 'rounded-full' } }">
          <Button label="Themed" class="rounded-none" />
        </Theme>
      `
    })

    const classes = wrapper.find('button').classes()
    expect(classes).toContain('rounded-none')
    expect(classes).not.toContain('rounded-full')
  })

  // Boolean values supplied via `:props` must reach a Reka primitive root through
  // `useForwardProps`. This is the path where Vue's auto-casting of unset Boolean
  // props would otherwise turn the proxy result into `false` and silently swallow
  // the theme value — the test pins down that the proxy + forwarder cooperate.
  test(':props forwards a boolean to a reka primitive root (tooltip arrow)', async () => {
    const wrapper = await mountSuspended({
      components: { Theme, TooltipProvider, Tooltip },
      template: `
        <Theme :props="{ tooltip: { arrow: true } }">
          <TooltipProvider>
            <Tooltip text="Themed" :open="true" :portal="false" />
          </TooltipProvider>
        </Theme>
      `
    })

    expect(wrapper.find('[data-slot="arrow"]').exists()).toBe(true)
  })

  // Without a `<B24Theme :props>` ancestor the component falls back to its own
  // `withDefaults` value. Tooltip declares `arrow: true`, so the arrow renders
  // even without a wrapping `<B24Theme>`. The proxy must not swallow that default
  // — Vue's auto-cast `false` for unset Boolean props is gated by the
  // `withDefaults` presence check inside the proxy.
  test('bare component uses withDefaults value for boolean prop', async () => {
    const wrapper = await mountSuspended({
      components: { TooltipProvider, Tooltip },
      template: `
        <TooltipProvider>
          <Tooltip text="Bare" :open="true" :portal="false" />
        </TooltipProvider>
      `
    })

    expect(wrapper.find('[data-slot="arrow"]').exists()).toBe(true)
  })

  // `useFormField` must receive the raw `_props` rather than the
  // `useComponentProps` proxy, otherwise `<B24Theme :props>` defaults would shadow
  // values injected by `<B24FormField>` (size, name, disabled, error...). This test
  // locks down the precedence: explicit FormField context > `<B24Theme :props>`.
  test(':props on a child of <B24FormField> still honors field injection', async () => {
    const wrapper = await mountSuspended({
      components: { Theme, FormField, Checkbox },
      template: `
        <Theme :props="{ checkbox: { color: 'air-primary-success', size: 'xs' } }">
          <FormField label="Accept" size="lg">
            <Checkbox model-value />
          </FormField>
        </Theme>
      `
    })

    // theme `color` flows through the proxy onto the checkbox
    expect(wrapper.html()).toContain('style-filled-success')
    // FormField label is wired up
    expect(wrapper.text()).toContain('Accept')
    // FormField-injected `size` (lg) wins over `<B24Theme :props>` size (xs).
    // `useFormField` reads `_props.size` (raw, undefined here) so it falls back
    // to the FormField context — proving the proxy isn't shadowing field injection.
    expect(wrapper.find('button[role="checkbox"]').classes()).toContain('size-5')
    expect(wrapper.find('button[role="checkbox"]').classes()).not.toContain('size-3')
  })

  // FormField validation errors must always win over `<B24Theme :props>` color.
  // `useFormField` reads raw `_props` and short-circuits to `'air-primary-alert'`
  // when a validation message is present, so the proxy fallback in
  // `color: color.value ?? props.color` never runs.
  test('FormField validation error overrides :props color', async () => {
    const wrapper = await mountSuspended({
      components: { Theme, FormField, Checkbox },
      template: `
        <Theme :props="{ checkbox: { color: 'air-primary-success' } }">
          <FormField label="Required" error="This field is required">
            <Checkbox model-value />
          </FormField>
        </Theme>
      `
    })

    expect(wrapper.html()).toContain('style-filled-alert')
    expect(wrapper.html()).not.toContain('style-filled-success')
  })

  // `highlight` and `disabled` are Boolean props, which Vue auto-casts to
  // `false` when unset. `useFormField` normalizes them back to `undefined` so
  // the `highlight.value ?? props.highlight` fallback isn't short-circuited on
  // `false` — otherwise `<B24Theme :props>` never reaches any form control.
  test(':props highlight reaches a form control', async () => {
    const wrapper = await mountSuspended({
      components: { Theme, Checkbox },
      template: `
        <Theme :props="{ checkbox: { highlight: true } }">
          <Checkbox label="Accept" />
        </Theme>
      `
    })

    // `highlight` swaps the ring colour from the resting base to the variant's.
    expect(wrapper.find('button[role="checkbox"]').classes()).toContain('ring-(--b24ui-border-color)')
    expect(wrapper.find('button[role="checkbox"]').classes()).not.toContain('ring-(--ui-color-base-5)')
  })

  // A theme-provided `disabled` must disable the control, not only paint it as
  // disabled. Regressed when only the `tv()` call read the resolved value while
  // the template kept binding the raw `useFormField` ref.
  test(':props disabled disables a control instead of only styling it', async () => {
    const wrapper = await mountSuspended({
      components: { Theme, FileUpload },
      template: `
        <Theme :props="{ fileUpload: { disabled: true } }">
          <FileUpload />
        </Theme>
      `
    })

    expect(wrapper.html()).toContain('cursor-not-allowed')
    expect(wrapper.find('[data-slot="base"]').attributes('aria-disabled')).toBe('true')
    expect(wrapper.find('[data-slot="base"]').attributes('tabindex')).toBe('-1')
  })

  // `<B24Form disabled>` is the closer context and must keep winning over an
  // explicit `:disabled="false"` resolved through the proxy.
  test('Form disabled wins over :props disabled', async () => {
    const wrapper = await mountSuspended({
      components: { Theme, Form, Checkbox },
      template: `
        <Theme :props="{ checkbox: { disabled: false } }">
          <Form :state="{}" disabled>
            <Checkbox label="Accept" />
          </Form>
        </Theme>
      `
    })

    expect(wrapper.find('button[role="checkbox"]').attributes('disabled')).toBeDefined()
  })

  // CheckboxGroup resolves `color`/`size`/`highlight` once and forwards them to
  // every child Checkbox, so a theme set on the group has to reach the items.
  //
  // This is also why the group no longer carries a `withDefaults` colour: a
  // non-`undefined` default on the raw props short-circuits the
  // `formFieldColor.value ?? props.color` chain before the proxy is ever read,
  // so `<B24Theme :props>` could not win. `src/runtime/theme/checkbox.ts` supplies the
  // same `air-primary` through `defaultVariants`, which is the layer the
  // documented precedence puts it in.
  test(':props color on a checkbox group reaches its items', async () => {
    const wrapper = await mountSuspended({
      components: { Theme, CheckboxGroup },
      template: `
        <Theme :props="{ checkboxGroup: { color: 'air-primary-success' } }">
          <CheckboxGroup :items="[{ label: 'A', value: 'a' }]" :model-value="['a']" />
        </Theme>
      `
    })

    expect(wrapper.html()).toContain('style-filled-success')
    expect(wrapper.html()).not.toContain('style-filled ')
  })

  // The group resolves `color` once and hands it to every child, so a FormField
  // validation error has to beat `<B24Theme :props>` on the items too, not just
  // on the group root.
  test('FormField error overrides :props color on a checkbox group', async () => {
    const wrapper = await mountSuspended({
      components: { Theme, FormField, CheckboxGroup },
      template: `
        <Theme :props="{ checkboxGroup: { color: 'air-primary-success' } }">
          <FormField label="Pick one" error="This field is required">
            <CheckboxGroup :items="[{ label: 'A', value: 'a' }]" :model-value="['a']" />
          </FormField>
        </Theme>
      `
    })

    expect(wrapper.html()).toContain('style-filled-alert')
    expect(wrapper.html()).not.toContain('style-filled-success')
  })

  // `useFieldGroup` shares the same closer-context-wins fallback as
  // `useFormField` (`_props.size ?? fieldGroup.size`). A child Button inside
  // `<B24FieldGroup>` must take its size from the wrapping group, not from
  // `<B24Theme :props="{ button: { size } }">`. Regressed once when components
  // were passing the proxy `props` to `useFieldGroup` instead of `_props`.
  test('FieldGroup size wins over :props button size', async () => {
    const wrapper = await mountSuspended({
      components: { Theme, FieldGroup, Button },
      template: `
        <Theme :props="{ button: { size: 'xs' } }">
          <FieldGroup size="xl">
            <Button label="Save" />
          </FieldGroup>
        </Theme>
      `
    })

    const btn = wrapper.find('button')
    expect(btn.classes()).toContain('ui-btn-xl')
    expect(btn.classes()).not.toContain('ui-btn-xs')
  })

  // `useAvatarGroup` follows the same pattern: `<B24AvatarGroup size>` is the
  // closer context and must beat `<B24Theme :props="{ avatar: { size } }">`.
  test('AvatarGroup size wins over :props avatar size', async () => {
    const wrapper = await mountSuspended({
      components: { Theme, AvatarGroup, Avatar },
      template: `
        <Theme :props="{ avatar: { size: 'xs' } }">
          <AvatarGroup size="xl">
            <Avatar src="https://example.com/a.png" />
            <Avatar src="https://example.com/b.png" />
          </AvatarGroup>
        </Theme>
      `
    })

    const avatars = wrapper.findAll('span[data-slot="root"]')
    expect(avatars.length).toBeGreaterThan(0)
    avatars.forEach((avatar) => {
      expect(avatar.classes()).toContain('size-12')
      expect(avatar.classes()).not.toContain('size-6')
    })
  })

  test('reactivity: toggling a boolean in :props re-renders the reka primitive', async () => {
    const themeProps = ref<{ tooltip: { arrow?: boolean } }>({ tooltip: { arrow: false } })

    const wrapper = await mountSuspended({
      components: { Theme, TooltipProvider, Tooltip },
      setup: () => ({ themeProps }),
      template: `
        <Theme :props="themeProps">
          <TooltipProvider>
            <Tooltip text="Themed" :open="true" :portal="false" />
          </TooltipProvider>
        </Theme>
      `
    })

    expect(wrapper.find('[data-slot="arrow"]').exists()).toBe(false)

    themeProps.value = { tooltip: { arrow: true } }
    await nextTick()

    expect(wrapper.find('[data-slot="arrow"]').exists()).toBe(true)
  })

  // `<B24Theme :props>` must reach the Reka root of every component that forwards
  // props through `useForwardProps(props, …)`. Passing the raw `_props` there
  // instead of the `useComponentProps` proxy drops the theme value silently, so
  // each case checks an effect that only the themed value can produce.
  describe(':props reaches the reka root', () => {
    test('popover (click): open', async () => {
      const wrapper = await mountSuspended({
        components: { Theme, Popover, Button },
        template: `
          <Theme :props="{ popover: { open: true, portal: false } }">
            <Popover><Button label="Trigger" /><template #content>Themed popover</template></Popover>
          </Theme>
        `
      })

      expect(wrapper.text()).toContain('Themed popover')
    })

    test('popover (hover): open', async () => {
      const wrapper = await mountSuspended({
        components: { Theme, Popover, Button },
        template: `
          <Theme :props="{ popover: { mode: 'hover', open: true, portal: false } }">
            <Popover><Button label="Trigger" /><template #content>Themed hover popover</template></Popover>
          </Theme>
        `
      })

      expect(wrapper.text()).toContain('Themed hover popover')
    })

    test('modal: open', async () => {
      const wrapper = await mountSuspended({
        components: { Theme, Modal },
        template: `
          <Theme :props="{ modal: { open: true, portal: false } }">
            <Modal title="Themed modal" />
          </Theme>
        `
      })

      // `open` is a Boolean prop without a default: Vue casts it to `false` on the raw
      // `_props`, and `useForwardProps` would forward that `false` over the theme value.
      expect(wrapper.text()).toContain('Themed modal')
      expect(wrapper.find('[role="dialog"]').attributes('data-state')).toBe('open')
    })

    test('slideover: open', async () => {
      const wrapper = await mountSuspended({
        components: { Theme, Slideover },
        template: `
          <Theme :props="{ slideover: { open: true, portal: false } }">
            <Slideover title="Themed slideover" />
          </Theme>
        `
      })

      expect(wrapper.text()).toContain('Themed slideover')
      expect(wrapper.find('[role="dialog"]').attributes('data-state')).toBe('open')
    })

    test('drawer: open', async () => {
      const wrapper = await mountSuspended({
        components: { Theme, Drawer },
        template: `
          <Theme :props="{ drawer: { open: true, portal: false } }">
            <Drawer title="Themed drawer" />
          </Theme>
        `
      })

      expect(wrapper.text()).toContain('Themed drawer')
    })

    test('inputMenu: open', async () => {
      const wrapper = await mountSuspended({
        components: { Theme, InputMenu },
        template: `
          <Theme :props="{ inputMenu: { open: true, portal: false } }">
            <InputMenu :items="['Themed item']" />
          </Theme>
        `
      })

      expect(wrapper.text()).toContain('Themed item')
    })

    test('collapsible: defaultOpen', async () => {
      const wrapper = await mountSuspended({
        components: { Theme, Collapsible, Button },
        template: `
          <Theme :props="{ collapsible: { defaultOpen: true } }">
            <Collapsible><Button label="Toggle" /><template #content>Themed content</template></Collapsible>
          </Theme>
        `
      })

      expect(wrapper.text()).toContain('Themed content')
    })

    test('accordion: defaultValue', async () => {
      const wrapper = await mountSuspended({
        components: { Theme, Accordion },
        template: `
          <Theme :props="{ accordion: { defaultValue: '1' } }">
            <Accordion :items="[{ label: 'First', content: 'First body' }, { label: 'Second', content: 'Second body' }]" />
          </Theme>
        `
      })

      expect(wrapper.text()).toContain('Second body')
      expect(wrapper.text()).not.toContain('First body')
    })

    test('pagination: defaultPage', async () => {
      const wrapper = await mountSuspended({
        components: { Theme, Pagination },
        template: `
          <Theme :props="{ pagination: { defaultPage: 3, total: 50, itemsPerPage: 10 } }">
            <Pagination />
          </Theme>
        `
      })

      expect(wrapper.find('[data-selected="true"]').text()).toBe('3')
    })

    test('switch: defaultValue', async () => {
      const wrapper = await mountSuspended({
        components: { Theme, Switch },
        template: `
          <Theme :props="{ switch: { defaultValue: true } }">
            <Switch />
          </Theme>
        `
      })

      expect(wrapper.find('[role="switch"]').attributes('aria-checked')).toBe('true')
    })

    test('dashboardSearch: placeholder (command palette) and portal (modal)', async () => {
      const wrapper = await mountSuspended({
        components: { Theme, DashboardGroup, DashboardSearch },
        template: `
          <Theme :props="{ dashboardSearch: { placeholder: 'Themed placeholder', portal: false, overlay: true } }">
            <DashboardGroup><DashboardSearch :open="true" :groups="[{ id: 'g', label: 'Go to', items: [{ label: 'Home', to: '/' }] }]" /></DashboardGroup>
          </Theme>
        `
      })

      await vi.waitFor(() => expect(wrapper.find('input[placeholder="Themed placeholder"]').exists()).toBe(true))
      // `portal: false` from the theme keeps the modal inside the wrapper
      expect(wrapper.find('[role="dialog"]').exists()).toBe(true)
      // `overlay` is a Boolean prop: a raw `_props` would forward Vue's cast `false` over the theme value
      expect(wrapper.find('[data-slot="overlay"]').exists()).toBe(true)
    })
  })
})
