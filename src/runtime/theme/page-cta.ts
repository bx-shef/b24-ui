import { defineTheme } from '../utils/theme'
/**
 * PageCTA
 * A call to action block: title, description, buttons and an optional illustration.
 * ---
 * Ported from nuxt/ui v4 `src/runtime/theme/page-cta.ts`: same slots, the same
 * `orientation`, `reverse` and `title` variants. Upstream's `variant` values
 * (`solid` / `outline` / `soft` / `subtle` / `naked`) are `theme.colors`
 * surfaces; here the block takes the air design surfaces `PageCard` and `Card`
 * already use (`filled-*`, `tinted-*`, `outline-*`, `plain-*`, `selection`),
 * read from `page-card.ts` so the two stay one palette. The default is still
 * `outline`.
 *
 * Sizes: upstream's title is `text-3xl sm:text-4xl` (30/36px). The
 * `--ui-font-size-*` scale stops at 28px, so the title takes the air Tailwind
 * scale (`air-design-tokens/tw-style/font-size.css`), where `text-5xl` is
 * 28px and `text-6xl` 36px. The description is upstream's 16/18px —
 * `--ui-font-size-xl` / `--ui-font-size-2xl`.
 *
 * @see src/runtime/theme/page-card.ts
 */
import pageCard from './page-card'

type Surface = { root?: string, title?: string, description?: string }

const variant = Object.fromEntries(
  Object.entries(pageCard.variants.variant as Record<string, Surface>)
    .map(([name, { root, title, description }]) => [name, { root, title, description }])
) as { [K in keyof typeof pageCard.variants.variant]: Surface }

export default defineTheme({
  slots: {
    root: 'relative isolate rounded-(--ui-border-radius-xl) overflow-hidden',
    container: 'flex flex-col lg:grid px-6 py-8 sm:px-12 sm:py-10 lg:px-16 lg:py-12 gap-8 sm:gap-16',
    wrapper: '',
    header: '',
    title: 'b24ui-heading text-5xl sm:text-6xl text-pretty wrap-anywhere tracking-tight font-[number:var(--b24ui-font-weight-heading,var(--ui-font-weight-bold))]',
    description: 'text-(length:--ui-font-size-xl) sm:text-(length:--ui-font-size-2xl)',
    body: 'mt-8',
    footer: 'mt-8',
    links: 'flex flex-wrap gap-x-6 gap-y-3'
  },
  variants: {
    orientation: {
      horizontal: {
        container: 'lg:grid-cols-2 lg:items-center',
        description: 'text-pretty'
      },
      vertical: {
        container: '',
        title: 'text-center',
        description: 'text-center text-balance',
        links: 'justify-center'
      }
    },
    reverse: {
      true: {
        wrapper: 'order-last'
      }
    },
    variant,
    title: {
      true: {
        description: 'mt-6'
      }
    }
  },
  // air-secondary shares its fill with these surfaces. Keep the button's state
  // colors and dimensions, including when the caller supplies the links slot.
  compoundVariants: [{
    variant: ['tinted', 'tinted-alt'],
    class: {
      links: '[&>.--style-tinted]:ring [&>.--style-tinted]:ring-inset [&>.--style-tinted]:ring-current'
    }
  }],
  defaultVariants: {
    variant: 'outline' as const
  }
})
