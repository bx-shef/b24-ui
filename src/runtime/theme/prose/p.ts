import { defineTheme } from '../../utils/theme'
/**
 * Prose/P
 * Show p
 * ---
 * @todo playground
 */

export default defineTheme({
  slots: {
    base: [
      'mb-2 last:mb-0',
      'leading-relaxed',
      'text-pretty'
    ].join(' ')
  },
  variants: {
    small: {
      true: { base: 'text-(length:--ui-font-size-3xs) leading-(--ui-font-line-height-2xs)' },
      false: { base: 'text-(length:--ui-font-size-xl) leading-(--ui-font-line-height-lg)' }
    },
    accent: {
      'default': { base: 'text-label' },
      'accent': { base: 'text-(--ui-color-accent-brand-blue)' },
      'accent-more': { base: 'text-(--ui-color-accent-soft-element-blue)' },
      'less': { base: 'text-description' },
      'less-more': { base: 'text-(--ui-color-design-plain-na-content-secondary)' }
    }
  },
  defaultVariants: {
    small: false,
    accent: 'default'
  }
})
