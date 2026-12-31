import { defineTheme } from '../utils/theme'
/**
 * PageHero
 * A responsive hero for the first screen of a page.
 * ---
 * Ported from nuxt/ui v4 `src/runtime/theme/page-hero.ts`: same slots and variants,
 * colors, weights and text sizes from the air tokens. The `--ui-font-size-*`
 * scale stops at 28px, so the title takes the air Tailwind scale
 * (`air-design-tokens/tw-style/font-size.css`): `text-7xl` is 48px and
 * `text-9xl` 72px there — the 48/72px of upstream's `text-5xl sm:text-7xl`,
 * which in the air scale would be 28/48px.
 */
export default defineTheme({
  slots: {
    root: 'relative isolate',
    container: 'flex flex-col lg:grid py-6 sm:py-8 lg:py-10 gap-8 sm:gap-16',
    wrapper: '',
    header: '',
    headline: 'mb-4',
    title: 'b24ui-heading text-7xl sm:text-9xl text-pretty wrap-anywhere tracking-tight font-[number:var(--b24ui-font-weight-heading,var(--ui-font-weight-bold))] text-label',
    description: 'text-(length:--ui-font-size-2xl) sm:text-(length:--ui-font-size-3xl)/8 text-description',
    body: 'mt-10',
    footer: 'mt-10',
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
        headline: 'justify-center',
        wrapper: 'text-center',
        description: 'text-balance',
        links: 'justify-center'
      }
    },
    reverse: {
      true: {
        wrapper: 'order-last'
      }
    },
    headline: {
      true: {
        headline: 'font-(--ui-font-weight-semi-bold) text-(--ui-color-accent-main-primary) flex items-center gap-1.5'
      }
    },
    title: {
      true: {
        description: 'mt-6'
      }
    }
  }
})
