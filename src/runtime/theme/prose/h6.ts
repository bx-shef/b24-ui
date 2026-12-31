import { defineTheme } from '../../utils/theme'
/**
 * Prose/H6
 * Show h6
 * ---
 * @memo not support hash
 */

export default defineTheme({
  slots: {
    base: [
      'relative mb-2',
      'scroll-mt-[calc(24px+45px+24px+var(--topbar-height))] lg:scroll-mt-[calc(24px+22px+15px+var(--topbar-height))]',
      'text-(length:--ui-font-size-md)'
    ].join(' ')
  },
  variants: {
    accent: {
      'default': { base: 'text-label' },
      'accent': { base: 'text-(--ui-color-accent-brand-blue)' },
      'accent-more': { base: 'text-(--ui-color-accent-soft-element-blue)' },
      'less': { base: 'text-description' },
      'less-more': { base: 'text-(--ui-color-design-plain-na-content-secondary)' }
    }
  },
  defaultVariants: {
    accent: 'default'
  }
})
