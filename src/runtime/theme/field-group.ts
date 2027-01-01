import { defineTheme } from '../utils/theme'
/**
 * FieldGroup
 * ---
 * @todo fix docs
 */
export const fieldGroupVariant = {
  fieldGroup: {
    horizontal: { base: [
      'focus-visible:outline-none',
      'ring ring-inset ring-0 focus-visible:ring-[length:var(--b24ui-focus-width,2px)]',
      'group-[.is-field-group]/items:not-only:first:rounded-e-none group-[.is-field-group]/items:not-only:last:rounded-s-none group-[.is-field-group]/items:not-last:not-first:rounded-none',
      'group-[.is-field-group]/items:not-only:first:border-e-0 group-[.is-field-group]/items:not-only:not-first:border-s-0',
      'focus-visible:z-[1]'
    ].join(' ') },
    vertical: { base: [
      'focus-visible:outline-none',
      'ring ring-inset ring-0 focus-visible:ring-[length:var(--b24ui-focus-width,2px)]',
      'not-only:first:rounded-b-none not-only:last:rounded-t-none not-last:not-first:rounded-none',
      'focus-visible:z-[1]'
    ].join(' ') }
  },
  noSplit: {
    false: { base: [
      `group-[.is-field-group]/items:not-only:not-first:after:content-[''] group-[.is-field-group]/items:not-only:not-first:after:absolute`,
      'group-[.is-field-group]/items:not-only:not-first:after:top-[7px] group-[.is-field-group]/items:not-only:not-first:after:bottom-[6px] group-[.is-field-group]/items:not-only:not-first:after:left-0 group-[.is-field-group]/items:not-only:not-first:after:w-px',
      'group-[.is-field-group]/items:not-only:not-first:after:bg-current/30'
    ].join(' ') }
  }
}

export const fieldGroupVariantWithRoot = {
  fieldGroup: {
    horizontal: {
      root: 'group leading-none has-focus-visible:z-[1]',
      base: [
        'focus-visible:outline-none',
        'ring ring-inset ring-1 focus-visible:ring-[length:var(--b24ui-focus-width,2px)]',
        'group-not-only:group-first:rounded-e-3xl group-not-only:group-last:rounded-s-none group-not-last:group-not-first:rounded-none',
        'group-not-only:group-first:rounded-e-none group-not-only:group-last:rounded-s-none group-not-last:group-not-first:rounded-none',
        'group-not-only:group-first:border-e-0 group-not-only:group-not-first:border-s-0'
      ].join(' ')
    },
    vertical: {
      root: 'group has-focus-visible:z-[1]',
      base: [
        'focus-visible:outline-none',
        'ring ring-inset ring-1 focus-visible:ring-[length:var(--b24ui-focus-width,2px)]',
        'group-not-only:group-first:rounded-b-none group-not-only:group-last:rounded-t-none group-not-last:group-not-first:rounded-none'
      ].join(' ')
    }
  },
  noSplit: {
    false: { base: [
      `group-not-only:not-first:after:content-[''] group-not-only:not-first:after:absolute`,
      'group-not-only:not-first:after:top-[7px] group-not-only:not-first:after:bottom-[6px] group-not-only:not-first:after:left-0 group-not-only:not-first:after:w-px',
      'group-not-only:not-first:after:bg-current/30'
    ].join(' ') }
  }
}

export default defineTheme({
  slots: { root: 'relative' },
  variants: {
    size: {
      xss: { root: '' },
      xs: { root: '' },
      sm: { root: '' },
      md: { root: '' },
      lg: { root: '' },
      xl: { root: '' }
    },
    orientation: {
      horizontal: { root: 'flex flex-row -space-x-px' },
      vertical: { root: 'flex flex-col -space-y-px' }
    }
  },
  defaultVariants: {
    size: 'md'
  }
})
