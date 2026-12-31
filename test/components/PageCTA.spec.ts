import { describe, it, expect } from 'vitest'
import { h } from 'vue'
import { axe } from 'vitest-axe'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { renderEach } from '../component-render'
import { registerBuiltInIcons } from '../utils/registerBuiltInIcons'
import Button, { type ButtonProps } from '../../src/runtime/components/Button.vue'
import PageCTA from '../../src/runtime/components/PageCTA.vue'
import theme from '#build/b24ui/page-cta'

registerBuiltInIcons('i-bx24-outline-arrow-right-l')

describe('PageCTA', () => {
  const variants = Object.keys(theme.variants.variant) as any

  it('outlines secondary actions only on matching tinted surfaces', async () => {
    const wrapper = await mountSuspended(PageCTA, {
      props: { links: [{ label: 'Secondary', color: 'air-secondary' }] }
    })
    const links = () => wrapper.get('[data-slot="links"]')
    expect(links().classes()).not.toContain('[&>.--style-tinted]:ring')
    for (const variant of ['tinted', 'tinted-alt'] as const) {
      await wrapper.setProps({ variant })
      expect(links().find(':scope > .--style-tinted').exists()).toBe(true)
      expect(links().classes()).toContain('[&>.--style-tinted]:ring-inset')
      expect(links().classes()).toContain('[&>.--style-tinted]:ring')
      expect(links().classes()).toContain('[&>.--style-tinted]:ring-current')
    }
  })

  it('also outlines the secondary button in the links slot', async () => {
    const wrapper = await mountSuspended(PageCTA, {
      props: { variant: 'tinted-alt' },
      slots: { links: () => h(Button, { color: 'air-secondary', label: 'Secondary' }) }
    })
    const links = wrapper.get('[data-slot="links"]')
    expect(links.find(':scope > .--style-tinted').exists()).toBe(true)
    expect(links.classes()).toContain('[&>.--style-tinted]:ring')
  })

  renderEach(PageCTA, [
    // Props
    ['with as', { props: { as: 'section' } }],
    ['with as object', { props: { title: 'Title', as: { root: 'section', title: 'h3' } } }],
    ['with title', { props: { title: 'Title' } }],
    ['with description', { props: { description: 'Description' } }],
    ['with links', { props: { links: [{ label: 'Get started' }] } }],
    // `reverse` orders the wrapper, so without one it renders the default (#454)
    ['with reverse', { props: { reverse: true, title: 'Title' } }],
    ['with orientation horizontal', { props: { orientation: 'horizontal' } }],
    ['with orientation horizontal links', { props: { orientation: 'horizontal', links: [{ label: 'Get started' }] } }],
    ['with orientation horizontal reverse', { props: { orientation: 'horizontal', reverse: true, title: 'Title' } }],
    ...variants.map((variant: string) => [`with variant ${variant}`, { props: { variant } }]),
    ['with class', { props: { class: 'rounded-none' } }],
    ['with b24ui', { props: { b24ui: { container: 'max-w-5xl' } } }],
    // Slots
    ['with top slot', { slots: { top: () => 'Top slot' } }],
    ['with header slot', { slots: { header: () => 'Header slot' } }],
    ['with title slot', { slots: { title: () => 'Title slot' } }],
    ['with description slot', { slots: { description: () => 'Description slot' } }],
    ['with body slot', { slots: { body: () => 'Body slot' } }],
    ['with footer slot', { slots: { footer: () => 'Footer slot' } }],
    ['with links slot', { slots: { links: () => 'Links slot' } }],
    ['with default slot', { slots: { default: () => 'Default slot' } }],
    ['with bottom slot', { slots: { bottom: () => 'Bottom slot' } }]
  ])

  it('renders a typed link with its arrow after the label', async () => {
    const links = [{ label: 'Start', to: '/start', trailingIcon: 'i-bx24-outline-arrow-right-l' }] satisfies ButtonProps[]
    const wrapper = await mountSuspended(PageCTA, { props: { links } })
    const line = wrapper.get('[data-slot="links"] [data-slot="baseLine"]')
    expect(line.get('[data-slot="label"] + [data-slot="trailingIcon"]').attributes('aria-hidden')).toBe('true')
    expect(line.find('[data-slot="leadingIcon"]').exists()).toBe(false)
  })

  it('passes accessibility tests', async () => {
    const wrapper = await mountSuspended(PageCTA, {
      props: {
        title: 'Title',
        description: 'Description',
        links: [{ label: 'Get Started', to: 'https://example.com/start' }, { label: 'Learn More', to: 'https://example.com/learn' }]
      }
    })

    expect(await axe(wrapper.element)).toHaveNoViolations()
  })

  // The surfaces are PageCard's (air design tokens), not upstream's
  // `theme.colors` ones: the same names on both, one palette to keep.
  it('takes its surfaces from PageCard', async () => {
    const { default: pageCard } = await import('../../src/runtime/theme/page-card')

    expect(Object.keys(theme.variants.variant)).toEqual(Object.keys(pageCard.variants.variant))
    expect(theme.defaultVariants.variant).toBe('outline')

    const wrapper = await mountSuspended(PageCTA, { props: { title: 'Title', description: 'Description' } })

    expect(wrapper.classes()).toContain('bg-(--ui-color-design-outline-bg)')
    expect(wrapper.get('h2').text()).toBe('Title')
    expect(wrapper.get('[data-slot="description"]').classes()).toContain('text-(--ui-color-design-outline-content-secondary)')
  })
})
