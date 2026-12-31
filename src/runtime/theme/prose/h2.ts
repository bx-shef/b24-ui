import { defineTheme } from '../../utils/theme'
/**
 * Prose/H2
 * Show h2
 * @memo use Chip theme (air-secondary) for show hash
 * @memo use ProseA for >code
 */

export default defineTheme({
  slots: {
    base: [
      'relative mt-6 mb-2 first:mt-0 last:mb-0 wrap-anywhere',
      'scroll-mt-[calc(48px+45px+24px+var(--topbar-height))] lg:scroll-mt-[calc(48px+22px+15px+var(--topbar-height))]',
      'text-(length:--ui-font-size-3xl) font-[number:var(--b24ui-font-weight-heading,var(--ui-font-weight-semi-bold))]',
      '[&_code]:text-(length:--ui-font-size-2xl)/7',
      '[&>a]:focus-visible:outline-(--ui-color-accent-main-primary)',
      'hover:[&>a>code]:text-(--ui-color-accent-main-primary-alt-2)',
      'hover:[&>a>code]:bg-(--ui-color-design-selection-bg)',
      'hover:[&>a>code]:ring-(--ui-color-design-selection-stroke)'
    ].join(' '),
    leading: [
      'absolute',
      'style-tinted-no-accent-1',
      '-ms-4.5 top-[12px]',
      'opacity-0',
      'group-hover:opacity-100',
      'group-focus:opacity-100',
      'p-[1px]',
      'bg-(--b24ui-background)',
      'ring-(length:--b24ui-border-width) ring-(--b24ui-border-color)',
      'text-(--b24ui-color)',
      'hover:text-(--ui-color-accent-main-primary-alt-2)',
      'rounded-(--ui-border-radius-2xs)',
      'hidden lg:flex',
      'transition'
    ].join(' '),
    leadingIcon: 'size-[14px] shrink-0',
    link: 'group lg:ps-2 lg:-ms-2'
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
