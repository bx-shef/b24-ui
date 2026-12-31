import { defineTheme } from '../utils/theme'
/**
 * PricingTable
 * A responsive pricing table: tiers in the header, features by sections; a list of cards below `md`.
 * ---
 * Ported from nuxt/ui v4 `src/runtime/theme/pricing-table.ts`: same slots and the
 * `section`, `active` and `highlight` variants. Upstream's `theme.colors`
 * utilities map onto air tokens: `text-highlighted` / `text-default` —
 * `--ui-color-base-1`, `text-toned` — `--ui-color-design-plain-na-content`,
 * `text-muted` — `--ui-color-design-plain-na-content-secondary`,
 * `text-primary` — `--ui-color-accent-main-primary`, `border-default` —
 * `--ui-color-divider-default`, `bg-elevated/50` — `--ui-color-bg-content-secondary`.
 * Sizes: upstream's Tailwind sizes on `--ui-font-size-*`; the price (30/36px)
 * takes the air Tailwind `text-5xl` / `text-6xl` (28/36px), as in `pricing-plan.ts`.
 *
 * @see src/runtime/theme/pricing-plan.ts
 */
export default defineTheme({
  slots: {
    root: 'w-full relative',
    table: 'w-full table-fixed border-separate border-spacing-x-0 hidden md:table h-fit',
    list: 'md:hidden flex flex-col gap-6 w-full',
    item: 'p-6 flex flex-col border border-(--ui-color-divider-default) rounded-lg',
    caption: 'sr-only',
    thead: '',
    tbody: '',
    tr: '',
    th: 'py-4 font-(--ui-font-weight-normal) text-start border-b border-(--ui-color-divider-default)',
    td: 'px-6 py-4 text-center border-b border-(--ui-color-divider-default)',
    tier: 'p-6 text-start font-(--ui-font-weight-normal) align-top h-full',
    tierWrapper: 'flex flex-col md:h-full',
    tierTitleWrapper: 'flex items-center gap-3',
    tierTitle: 'b24ui-heading text-(length:--ui-font-size-2xl) font-[number:var(--b24ui-font-weight-heading,var(--ui-font-weight-semi-bold))] text-(--ui-color-base-1)',
    tierDescription: 'text-(length:--ui-font-size-md) font-(--ui-font-weight-normal) text-(--ui-color-design-plain-na-content-secondary) mt-1',
    tierBadge: 'truncate',
    tierPriceWrapper: 'flex items-center gap-1 mt-4',
    tierPrice: 'text-(--ui-color-base-1) text-5xl sm:text-6xl font-(--ui-font-weight-semi-bold)',
    tierDiscount: 'text-(--ui-color-design-plain-na-content-secondary) line-through text-(length:--ui-font-size-3xl) sm:text-(length:--ui-font-size-4xl)',
    tierBilling: 'flex flex-col justify-between min-w-0',
    tierBillingPeriod: 'text-(--ui-color-design-plain-na-content) truncate text-(length:--ui-font-size-xs) font-(--ui-font-weight-medium)',
    tierBillingCycle: 'text-(--ui-color-design-plain-na-content-secondary) truncate text-(length:--ui-font-size-xs) font-(--ui-font-weight-medium)',
    tierButton: 'mt-6 md:mt-auto md:pt-6',
    tierFeatureIcon: 'size-5 shrink-0',
    section: 'mt-6 flex flex-col gap-2',
    sectionTitle: 'font-(--ui-font-weight-semi-bold) text-(length:--ui-font-size-md) text-(--ui-color-base-1)',
    feature: 'flex items-center justify-between gap-1',
    featureTitle: 'text-(length:--ui-font-size-md) text-(--ui-color-base-1)',
    featureValue: 'text-(length:--ui-font-size-md) text-(--ui-color-design-plain-na-content-secondary) flex justify-center min-w-5'
  },
  variants: {
    section: {
      true: {
        tr: '*:pt-8'
      }
    },
    active: {
      true: {
        tierFeatureIcon: 'text-(--ui-color-accent-main-primary)'
      }
    },
    highlight: {
      true: {
        tier: 'bg-(--ui-color-bg-content-secondary) border-x border-t border-(--ui-color-divider-default) rounded-t-lg',
        td: 'bg-(--ui-color-bg-content-secondary) border-x border-(--ui-color-divider-default)',
        item: 'bg-(--ui-color-bg-content-secondary)'
      }
    }
  }
})
