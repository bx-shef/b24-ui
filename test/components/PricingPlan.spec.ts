import { describe, it, expect } from 'vitest'
import { axe } from 'vitest-axe'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { renderEach } from '../component-render'
import PricingPlan from '../../src/runtime/components/PricingPlan.vue'
import theme from '#build/b24ui/pricing-plan'
import SignIcon from '@bitrix24/b24icons-vue/main/SignIcon'

describe('PricingPlan', () => {
  const variants = Object.keys(theme.variants.variant) as any
  // `vertical` is the default and renders what `with variant outline` renders (#454)
  const orientations = Object.keys(theme.variants.orientation).filter(orientation => orientation !== 'vertical') as any

  const props = {
    title: 'Title',
    description: 'Description',
    badge: 'Badge',
    price: '249 BYN',
    discount: '199 BYN',
    billingCycle: '/month',
    billingPeriod: 'billed annually',
    features: [
      'Feature 1',
      'Feature 2',
      'Feature 3'
    ],
    button: {
      label: 'Buy now'
    },
    tagline: 'Tagline',
    terms: 'Terms'
  }

  renderEach(PricingPlan, [
    // Props
    ['with title', { props: { title: 'Title' } }],
    ['with description', { props: { description: 'Description' } }],
    ['with badge', { props: { title: 'Title', badge: 'Badge' } }],
    ['with badge object', { props: { title: 'Title', badge: { label: 'Badge', color: 'air-primary' } } }],
    ['with price', { props: { price: '249 BYN' } }],
    ['with discount', { props: { discount: '199 BYN', price: '249 BYN' } }],
    ['with billing cycle', { props: { discount: '199 BYN', price: '249 BYN', billingCycle: '/month' } }],
    ['with billing period', { props: { discount: '199 BYN', price: '249 BYN', billingPeriod: 'billed annually' } }],
    ['with features', { props: { features: ['Feature 1', 'Feature 2', 'Feature 3'] } }],
    ['with features object', { props: { features: [{ title: 'Feature 1', icon: 'i-bx24-outline-info-circle' }, { title: 'Feature 2', icon: 'i-bx24-outline-check-l' }, { title: 'Feature 3', icon: SignIcon }] } }],
    ['with button', { props: { button: { label: 'Buy now' } } }],
    ['with tagline', { props: { tagline: 'Tagline' } }],
    ['with terms', { props: { terms: 'Terms' } }],
    ['with scale', { props: { ...props, scale: true } }],
    ['with highlight', { props: { ...props, highlight: true } }],
    ...variants.map((variant: string) => [`with variant ${variant}`, { props: { ...props, variant } }]),
    ...orientations.map((orientation: string) => [`with orientation ${orientation}`, { props: { ...props, orientation } }]),
    ['with as', { props: { ...props, as: 'section' } }],
    ['with as object', { props: { ...props, title: 'Title', as: { root: 'section', title: 'h3' } } }],
    ['with class', { props: { ...props, class: 'rounded-xl' } }],
    ['with b24ui', { props: { ...props, b24ui: { footer: 'gap-12' } } }],
    // Slots
    ['with badge slot', { props, slots: { badge: () => 'Badge slot' } }],
    ['with title slot', { props, slots: { title: () => 'Title slot' } }],
    ['with description slot', { props, slots: { description: () => 'Description slot' } }],
    ['with price slot', { props, slots: { price: () => 'Price slot' } }],
    ['with discount slot', { props, slots: { discount: () => 'Discount slot' } }],
    ['with billing slot', { props, slots: { billing: () => 'Billing slot' } }],
    ['with features slot', { props, slots: { features: () => 'Features slot' } }],
    ['with button slot', { props, slots: { button: () => 'Button slot' } }],
    ['with tagline slot', { props, slots: { tagline: () => 'Tagline slot' } }],
    ['with terms slot', { props, slots: { terms: () => 'Terms slot' } }],
    ['with header slot', { props, slots: { header: () => 'Header slot' } }],
    ['with body slot', { props, slots: { body: () => 'Body slot' } }],
    ['with footer slot', { props, slots: { footer: () => 'Footer slot' } }]
  ])

  it('passes accessibility tests', async () => {
    const wrapper = await mountSuspended(PricingPlan, {
      props: {
        title: 'Title',
        description: 'Description',
        price: '99 BYN',
        features: ['Feature 1', 'Feature 2'],
        badge: 'Badge',
        discount: '30 BYN'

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

    const wrapper = await mountSuspended(PricingPlan, { props: { title: 'Title', price: '99 BYN', features: ['Feature 1'] } })

    expect(wrapper.get('[data-slot="root"]').classes()).toContain('bg-(--ui-color-design-outline-bg)')
    expect(wrapper.get('[data-slot="price"]').classes()).toContain('text-(--ui-color-design-outline-content)')
    expect(wrapper.get('[data-slot="featureTitle"]').classes()).toContain('text-(--ui-color-design-outline-content-secondary)')
    expect(wrapper.get('[data-slot="featureIcon"]').classes()).toContain('text-(--ui-color-design-outline-content-icon)')
  })

  it('renders a string feature icon as a component and drops an unsafe one', async () => {
    const wrapper = await mountSuspended(PricingPlan, { props: { features: [{ title: 'Safe', icon: 'i-bx24-outline-check-l' }, { title: 'Unsafe', icon: { template: '<b id="x" />' } as any }] } })

    expect(wrapper.findAll('[data-slot="featureIcon"]')).toHaveLength(2)
    expect(wrapper.find('#x').exists()).toBe(false)
  })
})
