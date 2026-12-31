import { defineTheme } from '../utils/theme'
/**
 * Skeleton
 * A placeholder to show while content is loading.
 * ---
 * @see bitrix/images/intranet/slider/task-add.svg
 */

export default defineTheme({
  slots: {
    base: 'animate-pulse rounded-(--ui-border-radius-md) '
  },
  variants: {
    accent: {
      default: { base: 'bg-(--ui-color-g-glass-grey-bg-1) edge-dark:bg-(--ui-color-g-glass-grey-bg-3)' },
      accent: { base: 'bg-(--ui-color-g-glass-grey-bg-3) light:bg-(--ui-color-g-glass-grey-bg-2) edge-dark:bg-(--ui-color-g-glass-grey-bg-1)' },
      less: { base: 'bg-(--ui-color-tech-push) dark:bg-(--ui-color-g-content-grey-3)' }
    }
  },
  defaultVariants: {
    accent: 'default'
  }
})
