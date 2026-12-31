import { defineTheme } from '../utils/theme'
/**
 * PricingPlans
 * A responsive grid of `PricingPlan`.
 * ---
 * Ported from nuxt/ui v4 `src/runtime/theme/pricing-plans.ts` as is: layout only, no colours.
 */
export default defineTheme({
  slots: { root: 'flex flex-col gap-y-8' },
  variants: {
    orientation: {
      horizontal: { root: 'lg:grid lg:grid-cols-[repeat(var(--count),minmax(0,1fr))]' },
      vertical: { root: '' }
    },
    compact: {
      false: { root: 'gap-x-8' }
    },
    scale: {
      true: { root: '' }
    }
  },
  compoundVariants: [{
    compact: false,
    scale: true,
    class: { root: 'lg:gap-x-13' }
  }]
})
