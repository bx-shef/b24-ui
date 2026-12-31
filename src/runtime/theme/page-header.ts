import { defineTheme } from '../utils/theme'
/**
 * PageHeader
 * A responsive page header.
 * ---
 */
export default defineTheme({
  slots: {
    root: 'relative border-b border-(--ui-color-divider-default) py-8',
    container: '',
    wrapper: 'flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4',
    headline: 'mb-2.5 text-(length:--ui-font-size-sm) font-(--ui-font-weight-semi-bold) text-(--ui-color-accent-main-primary) flex items-center gap-1.5',
    title: 'b24ui-heading text-(length:--ui-font-size-4xl) sm:text-(length:--ui-font-size-5xl) text-pretty font-[number:var(--b24ui-font-weight-heading,var(--ui-font-weight-bold))] text-label',
    description: 'text-(length:--ui-font-size-lg) text-pretty text-description',
    links: 'flex flex-wrap items-center gap-1.5'
  },
  variants: {
    title: {
      true: {
        description: 'mt-4'
      }
    }
  }
})
