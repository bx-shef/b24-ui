import { defineTheme } from '../../utils/theme'
/**
 * Prose/H1
 * Show h1
 * @memo {B24SidebarLayout + ContentToc + PageHeader} | lg:{B24SidebarLayout + PageHeader}
 */

export default defineTheme({
  slots: {
    base: [
      'b24ui-heading relative mb-2 last:mb-0 wrap-anywhere',
      'scroll-mt-[calc(45px+24px+var(--topbar-height))] lg:scroll-mt-[calc(22px+15px+var(--topbar-height))]',
      'text-(length:--ui-font-size-5xl)',
      '[&>code]:text-(length:--ui-font-size-4xl)/7'
    ].join(' '),
    link: 'inline-flex items-center gap-2'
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
