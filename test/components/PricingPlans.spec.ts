import { describe, it, expect } from 'vitest'
import { axe } from 'vitest-axe'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { renderEach } from '../component-render'
import PricingPlans from '../../src/runtime/components/PricingPlans.vue'

describe('PricingPlans', () => {
  const plans = [{
    title: 'Basic',
    price: '10 BYN',
    features: ['Feature 1', 'Feature 2', 'Feature 3']
  }, {
    title: 'Pro',
    price: '20 BYN',
    features: ['Feature 1', 'Feature 2', 'Feature 3']
  }, {
    title: 'Enterprise',
    price: '30 BYN',
    features: ['Feature 1', 'Feature 2', 'Feature 3']
  }]

  const props = { plans }

  renderEach(PricingPlans, [
    // Props
    ['with one plan', { props: { ...props, plans: [plans[0]!] } }],
    ['with two plans', { props: { ...props, plans: [plans[0]!, plans[1]!] } }],
    ['with three plans', { props }],
    ['with orientation vertical', { props: { ...props, orientation: 'vertical' } }],
    ['with compact', { props: { ...props, compact: true } }],
    ['with scale', { props: { ...props, scale: true } }],
    ['with as', { props: { ...props, as: 'section' } }],
    ['with class', { props: { ...props, class: 'gap-y-12' } }],
    // Slots
    ['with default slot', { props, slots: { default: () => 'Default slot' } }]
  ])

  it('passes accessibility tests', async () => {
    const wrapper = await mountSuspended(PricingPlans, {
      props
    })
    expect(await axe(wrapper.element)).toHaveNoViolations()
  })
  // `scale` widens the gap only without `compact` (the docs say so); as a
  // snapshot this case would equal `with compact` (#454), so it is asserted here.
  it('ignores scale when compact', async () => {
    const compact = await mountSuspended(PricingPlans, { props: { ...props, compact: true } })
    const both = await mountSuspended(PricingPlans, { props: { ...props, compact: true, scale: true } })

    expect(both.classes()).toEqual(compact.classes())
    expect(both.classes()).not.toContain('lg:gap-x-13')
  })
})
