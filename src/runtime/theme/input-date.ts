/**
 * InputDate
 * A date selection input field.
 * ---
 */
import { defuFn } from 'defu'
import input from './input'
import { fieldGroupVariant } from './field-group'

export default () => {
  return defuFn({
    slots: {
      root: () => undefined,
      base: () => [
        'group',
        'relative',
        'inline-flex items-center',
        'has-[>[data-slot=leading]>button]:ps-0 has-[>[data-slot=trailing]>button]:pe-0',
        'select-none',
        // Slot actions may remain interactive when the date itself is disabled.
        'data-disabled:cursor-not-allowed',
        'data-disabled:[&>[data-slot=separatorIcon]]:opacity-[var(--b24ui-disabled-opacity,30%)]',
        'data-disabled:[&>[data-slot=leading]>[data-slot=leadingIcon]]:opacity-[var(--b24ui-disabled-opacity,30%)]',
        'data-disabled:[&>[data-slot=trailing]>[data-slot=trailingIcon]]:opacity-[var(--b24ui-disabled-opacity,30%)]',
        'transition-colors',
        'style-blurred-bg-input'
      ].join(' '),
      // Only buttons participate in the row. Icons keep their absolute position.
      leading: (prev: string) => [prev, 'has-[>button]:static has-[>button]:order-first has-[>button]:ps-0'].join(' '),
      trailing: (prev: string) => [prev, 'has-[>button]:static has-[>button]:ms-auto has-[>button]:pe-0'].join(' '),
      segment: [
        'rounded-2xs',
        'text-center',
        'outline-hidden',
        'text-(--ui-color-base-1)',
        'data-placeholder:text-(--ui-color-design-plain-na-content-secondary)',
        'hover:text-(--ui-color-base-1)',
        'focus:text-(--ui-color-base-1)',
        'active:text-(--ui-color-base-1)',
        'font-[family-name:var(--ui-font-family-primary)] font-(--ui-font-weight-regular)',
        'align-middle',
        'data-[segment=literal]:text-(--ui-color-base-6)',
        'data-invalid:text-(--ui-color-accent-main-alert)',
        'data-disabled:cursor-not-allowed',
        'data-disabled:pointer-events-auto',
        'data-disabled:select-none',
        'data-disabled:opacity-[var(--b24ui-disabled-opacity,30%)]',
        'transition-colors',
        'focus:bg-(--ui-color-bg-content-secondary)'
      ].join(' '),
      separatorIcon: 'shrink-0 size-4 text-(--ui-color-base-6)'
    },
    variants: {
      size: {
        xss: {
          base: (prev: string) => [prev, 'gap-0.20', 'px-[var(--ui-control-px-xss,--spacing(1))]'].join(' '),
          segment: 'data-[segment=day]:w-8 data-[segment=month]:w-8 data-[segment=year]:w-10'
        },
        xs: {
          base: (prev: string) => [prev, 'gap-0.25', 'px-[var(--ui-control-px-xs,--spacing(2))]'].join(' '),
          segment: 'data-[segment=day]:w-8 data-[segment=month]:w-8 data-[segment=year]:w-10'
        },
        sm: {
          base: (prev: string) => [prev, 'gap-0.5', 'px-[var(--ui-control-px-sm,--spacing(2))]'].join(' '),
          segment: 'data-[segment=day]:w-8 data-[segment=month]:w-8 data-[segment=year]:w-10'
        },
        md: {
          base: (prev: string) => [prev, 'gap-0.5', 'px-[var(--ui-control-px-md,--spacing(3))]'].join(' '),
          segment: 'data-[segment=day]:w-9 data-[segment=month]:w-9 data-[segment=year]:w-11'
        },
        lg: {
          base: (prev: string) => [prev, 'gap-0.75', 'px-[var(--ui-control-px-lg,--spacing(3))]'].join(' '),
          segment: 'data-[segment=day]:w-10 data-[segment=month]:w-10 data-[segment=year]:w-12'
        },
        xl: {
          base: (prev: string) => [prev, 'gap-0.75', 'px-[var(--ui-control-px-xl,--spacing(3))]'].join(' '),
          segment: 'data-[segment=day]:w-10 data-[segment=month]:w-10 data-[segment=year]:w-12'
        }
      }
    },
    compoundVariants: [
    ]
  }, { ...input, variants: { ...input.variants, ...fieldGroupVariant } })
}
