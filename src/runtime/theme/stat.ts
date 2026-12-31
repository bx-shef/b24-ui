import { defineTheme } from '../utils/theme'
/**
 * Stat
 * A tile with one metric: label, value, hint and trend.
 * ---
 */
export default defineTheme({
  slots: {
    root: [
      'relative flex min-w-0 flex-col gap-1',
      'rounded-(--ui-border-radius-md)',
      'bg-(--ui-color-design-outline-na-bg)',
      'border border-(--ui-color-design-outline-na-stroke) border-(length:--ui-design-outline-na-stroke-weight)',
      'text-(--ui-color-design-outline-na-content)'
    ].join(' '),
    label: 'truncate text-(--ui-color-design-outline-na-content-secondary)',
    body: 'flex min-w-0 items-baseline gap-2',
    value: [
      'min-w-0 truncate',
      'font-(--ui-font-weight-semi-bold)',
      'text-(--ui-color-design-outline-na-content)'
    ].join(' '),
    trend: 'inline-flex shrink-0 items-center',
    trendIcon: 'size-[16px] shrink-0',
    hint: 'truncate text-(--ui-color-design-outline-na-content-secondary)'
  },
  variants: {
    size: {
      sm: {
        root: 'p-3',
        label: 'text-(length:--ui-font-size-xs)',
        value: 'text-(length:--ui-font-size-xl)/(--ui-font-line-height-3xs)',
        hint: 'text-(length:--ui-font-size-xs)'
      },
      md: {
        root: 'p-4',
        label: 'text-(length:--ui-font-size-sm)',
        value: 'text-(length:--ui-font-size-3xl)/(--ui-font-line-height-3xs)',
        hint: 'text-(length:--ui-font-size-sm)'
      },
      lg: {
        root: 'p-5',
        label: 'text-(length:--ui-font-size-md)',
        value: 'text-(length:--ui-font-size-4xl)/(--ui-font-line-height-3xs)',
        hint: 'text-(length:--ui-font-size-md)'
      }
    },
    trend: {
      up: { trend: 'text-(--ui-color-design-tinted-success-content)' },
      down: { trend: 'text-(--ui-color-accent-main-alert)' }
    }
  },
  defaultVariants: {
    size: 'md'
  }
})
