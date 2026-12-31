/**
 * PricingPlans
 * A responsive grid of `PricingPlan`.
 * ---
 * Ported from nuxt/ui v4 `src/theme/pricing-plans.ts` as is: layout only, no colours.
 */
export default {
  slots: { base: 'flex flex-col gap-y-8' },
  variants: {
    orientation: {
      horizontal: { base: 'lg:grid lg:grid-cols-[repeat(var(--count),minmax(0,1fr))]' },
      vertical: { base: '' }
    },
    compact: {
      false: { base: 'gap-x-8' }
    },
    scale: {
      true: { base: '' }
    }
  },
  compoundVariants: [{
    compact: false,
    scale: true,
    class: { base: 'lg:gap-x-13' }
  }]
}
