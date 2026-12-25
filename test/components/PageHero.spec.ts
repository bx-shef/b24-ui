import { describe, it, expect } from 'vitest'
import { axe } from 'vitest-axe'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { renderEach } from '../component-render'
import { registerBuiltInIcons } from '../utils/registerBuiltInIcons'
import type { ButtonProps } from '../../src/runtime/components/Button.vue'
import PageHero from '../../src/runtime/components/PageHero.vue'

registerBuiltInIcons('i-bx24-outline-arrow-right-l')

describe('PageHero', () => {
  renderEach(PageHero, [
    // Props
    ['with as', { props: { as: 'section' } }],
    ['with as object', { props: { title: 'Title', as: { root: 'section', title: 'h2' } } }],
    ['with headline', { props: { headline: 'Headline' } }],
    ['with title', { props: { title: 'Title' } }],
    ['with description', { props: { description: 'Description' } }],
    ['with links', { props: { links: [{ label: 'Get started' }] } }],
    ['with reverse', { props: { reverse: true } }],
    ['with orientation horizontal', { props: { orientation: 'horizontal' } }],
    ['with orientation horizontal links', { props: { orientation: 'horizontal', links: [{ label: 'Get started' }] } }],
    ['with orientation horizontal reverse', { props: { orientation: 'horizontal', reverse: true, title: 'Title' } }],
    ['with class', { props: { class: 'absolute' } }],
    ['with b24ui', { props: { b24ui: { container: 'max-w-5xl' } } }],
    // Slots
    ['with top slot', { slots: { top: () => 'Top slot' } }],
    ['with header slot', { slots: { header: () => 'Header slot' } }],
    ['with headline slot', { slots: { headline: () => 'Headline slot' } }],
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
    const wrapper = await mountSuspended(PageHero, { props: { links } })
    const line = wrapper.get('[data-slot="links"] [data-slot="baseLine"]')
    expect(line.get('[data-slot="label"] + [data-slot="trailingIcon"]').attributes('aria-hidden')).toBe('true')
    expect(line.find('[data-slot="leadingIcon"]').exists()).toBe(false)
  })

  it('passes accessibility tests', async () => {
    const wrapper = await mountSuspended(PageHero, {
      props: {
        title: 'Title',
        description: 'Description',
        links: [{ label: 'Get Started', to: 'https://example.com/start' }, { label: 'Learn More', to: 'https://example.com/learn' }]
      }
    })

    expect(await axe(wrapper.element)).toHaveNoViolations()
  })

  // Nuxt Starter (#116): the first screen is the default vertical hero —
  // an h1, the text centered, xl buttons centered under the description.
  it('renders the starter first screen by default', async () => {
    const wrapper = await mountSuspended(PageHero, {
      props: {
        title: 'Guide',
        description: 'Getting started',
        links: [{ label: 'Read', to: 'https://example.com/docs' }]
      }
    })

    expect(wrapper.attributes('data-orientation')).toBe('vertical')
    expect(wrapper.get('h1').text()).toBe('Guide')
    expect(wrapper.get('[data-slot="wrapper"]').classes()).toContain('text-center')
    expect(wrapper.get('[data-slot="description"]').text()).toBe('Getting started')
    expect(wrapper.get('[data-slot="links"]').classes()).toContain('justify-center')
    expect(wrapper.get('[data-slot="links"] a').attributes('href')).toBe('https://example.com/docs')
    expect(wrapper.get('[data-slot="links"] a').classes()).toContain('ui-btn-xl')
  })
})
