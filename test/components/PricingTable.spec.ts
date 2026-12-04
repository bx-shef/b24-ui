import { describe, it, expect } from 'vitest'
import { axe } from 'vitest-axe'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { renderEach } from '../component-render'
import PricingTable from '../../src/runtime/components/PricingTable.vue'
import type { PricingTableTier, PricingTableSection } from '../../src/runtime/components/PricingTable.vue'

describe('PricingTable', () => {
  const tiers = [{
    id: 'free' as const,
    title: 'Free',
    description: 'For personal and small teams',
    price: '0 BYN',
    button: {
      label: 'Get started',
      color: 'air-secondary-accent'
    }
  }, {
    id: 'pro' as const,
    title: 'Pro',
    description: 'For medium and large teams',
    price: '9 BYN',
    billingCycle: '/month',
    billingPeriod: 'billed annually',
    highlight: true,
    badge: 'Most popular',
    button: {
      label: 'Get started'
    }
  }, {
    id: 'enterprise' as const,
    title: 'Enterprise',
    description: 'For large enterprises',
    price: 'Custom',
    button: {
      label: 'Contact us',
      color: 'air-secondary-accent'
    }
  }] satisfies PricingTableTier[]

  const sections = [{
    title: 'Features',
    features: [{
      title: 'Unlimited projects',
      tiers: { free: true, pro: true, enterprise: true }
    }, {
      title: 'Unlimited members',
      tiers: { free: 4, pro: true, enterprise: true }
    }, {
      title: 'Unlimited integrations',
      tiers: { free: 1, pro: 10, enterprise: true }
    }]
  }, {
    title: 'Support',
    features: [{
      title: 'Email support',
      tiers: { free: true, pro: true, enterprise: true }
    }, {
      title: '24/7 support',
      tiers: { free: false, pro: true, enterprise: 'Enterprise' }
    }]
  }] satisfies PricingTableSection<typeof tiers[number]>[]

  const props = { tiers, sections }

  renderEach(PricingTable, [
    // Props
    ['with tiers and sections', { props }],
    ['with caption', { props: { ...props, caption: 'Caption' } }],
    ['with as', { props: { ...props, as: 'section' } }],
    ['with class', { props: { ...props, class: 'max-w-sm' } }],
    ['with b24ui', { props: { ...props, b24ui: { table: 'table-auto' } } }],
    // Slots
    ['with caption slot', { props, slots: { caption: () => 'Caption slot' } }],
    ['with tier slot', { props, slots: { tier: () => 'Tier slot' } }],
    ['with tier-title slot', { props, slots: { 'tier-title': () => 'Tier title slot' } }],
    ['with tier-description slot', { props, slots: { 'tier-description': () => 'Tier description slot' } }],
    ['with tier-badge slot', { props, slots: { 'tier-badge': () => 'Tier badge slot' } }],
    ['with tier-button slot', { props, slots: { 'tier-button': () => 'Tier button slot' } }],
    ['with tier-billing slot', { props, slots: { 'tier-billing': () => 'Tier billing slot' } }],
    ['with tier-discount slot', { props, slots: { 'tier-discount': () => 'Tier discount slot' } }],
    ['with tier-price slot', { props, slots: { 'tier-price': () => 'Tier price slot' } }]
  ])

  it('passes accessibility tests', async () => {
    const wrapper = await mountSuspended(PricingTable, {
      props: {
        ...props,
        captions: 'Caption'
      }
    })
    expect(await axe(wrapper.element)).toHaveNoViolations()
  })
  // Upstream reads `appConfig.ui.icons.success` / `minus`; here both come from the
  // icon dictionary, as components (§2 icons invariant).
  it('marks an included feature with the success icon and a missing one with minus', async () => {
    const wrapper = await mountSuspended(PricingTable, { props })
    const icons = wrapper.findAll('table [data-slot="tierFeatureIcon"]')

    // 15 cells: three numbers, one string → 11 icons, of which one (`free` 24/7 support) is `false`
    expect(icons).toHaveLength(11)
    expect(icons.filter(icon => icon.classes().includes('text-(--ui-color-accent-main-primary)'))).toHaveLength(10)
  })
})
