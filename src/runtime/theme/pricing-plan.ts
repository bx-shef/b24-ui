import { defineTheme } from '../utils/theme'
/**
 * PricingPlan
 * A pricing plan: title, badge, price, features, buy button and terms.
 * ---
 * Ported from nuxt/ui v4 `src/runtime/theme/pricing-plan.ts`: same slots, the same
 * `orientation`, `highlight` and `scale` variants. Upstream's `variant` values
 * (`solid` / `outline` / `soft` / `subtle`) are `theme.colors` surfaces; here
 * the plan takes the air design surfaces `PageCard`, `PageCTA` and `Card`
 * already use (`filled-*`, `tinted-*`, `outline-*`, `plain-*`, `selection`),
 * read from `page-card.ts` so they stay one palette. Each surface colours
 * the text slots the way upstream's `solid` does: the title, price and
 * tagline take the surface's main text, the rest its secondary text, the
 * feature icon its icon colour. The default is still `outline`.
 *
 * Upstream's two `compoundVariants` (`divide-accented` for `soft` / `subtle`
 * in the horizontal orientation) have no counterpart: the divider is
 * `--ui-color-divider-default` on every surface.
 *
 * Sizes: upstream's Tailwind sizes map to `--ui-font-size-*` where the scale
 * has them; the price (30/36px) takes the air Tailwind `text-5xl` / `text-6xl`
 * (28/36px), as in `page-cta.ts`.
 *
 * @see src/runtime/theme/page-card.ts
 */
import pageCard from './page-card'

type Surface = { root?: string, leadingIcon?: string, title?: string, description?: string }
type PlanSurface = Record<'root' | 'title' | 'description' | 'price' | 'discount' | 'billingPeriod' | 'billingCycle' | 'featureIcon' | 'featureTitle' | 'tagline' | 'terms', string | undefined>

const variant = Object.fromEntries(
  Object.entries(pageCard.variants.variant as Record<string, Surface>)
    .map(([name, { root, leadingIcon, title, description }]) => [name, {
      root,
      title,
      description,
      price: title,
      discount: description,
      billingPeriod: title,
      billingCycle: description,
      featureIcon: leadingIcon,
      featureTitle: description,
      tagline: title,
      terms: description
    }])
) as { [K in keyof typeof pageCard.variants.variant]: PlanSurface }

export default defineTheme({
  slots: {
    root: 'relative grid rounded-lg p-6 lg:p-8 xl:p-10 gap-6',
    header: '',
    body: 'flex flex-col min-w-0',
    footer: 'flex flex-col gap-6 items-center',
    titleWrapper: 'flex items-center gap-3',
    title: 'b24ui-heading truncate text-(length:--ui-font-size-4xl) sm:text-(length:--ui-font-size-5xl) text-pretty font-[number:var(--b24ui-font-weight-heading,var(--ui-font-weight-semi-bold))]',
    description: 'text-(length:--ui-font-size-xl) text-pretty mt-2',
    priceWrapper: 'flex items-center gap-1',
    price: 'text-5xl sm:text-6xl font-(--ui-font-weight-semi-bold)',
    discount: 'line-through text-(length:--ui-font-size-3xl) sm:text-(length:--ui-font-size-4xl)',
    billing: 'flex flex-col justify-between min-w-0',
    billingPeriod: 'truncate text-(length:--ui-font-size-xs) font-(--ui-font-weight-medium)',
    billingCycle: 'truncate text-(length:--ui-font-size-xs) font-(--ui-font-weight-medium)',
    features: 'flex flex-col gap-3 flex-1 mt-6 grow-0',
    feature: 'flex items-center gap-2 min-w-0',
    featureIcon: 'size-5 shrink-0',
    featureTitle: 'text-(length:--ui-font-size-md) truncate',
    badge: '',
    button: '',
    tagline: 'text-(length:--ui-font-size-xl) font-(--ui-font-weight-semi-bold)',
    terms: 'text-(length:--ui-font-size-xs)/5 text-center text-balance'
  },
  variants: {
    orientation: {
      horizontal: {
        root: 'grid-cols-1 lg:grid-cols-3 justify-between divide-y lg:divide-y-0 lg:divide-x divide-(--ui-color-divider-default)',
        body: 'lg:col-span-2 pb-6 lg:pb-0 lg:pe-6 justify-center',
        footer: 'lg:justify-center lg:items-center lg:p-6 lg:max-w-xs lg:w-full lg:mx-auto',
        features: 'lg:grid lg:grid-cols-2 lg:mt-12'
      },
      vertical: {
        footer: 'justify-end',
        priceWrapper: 'mt-6'
      }
    },
    variant,
    highlight: {
      true: {
        root: 'ring-2 ring-inset ring-(--ui-color-accent-main-primary)'
      }
    },
    scale: {
      true: {
        root: 'lg:scale-[1.1] lg:z-[1]'
      }
    }
  },
  defaultVariants: {
    variant: 'outline' as const
  }
})
