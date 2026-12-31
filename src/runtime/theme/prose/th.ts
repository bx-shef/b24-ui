import { defineTheme } from '../../utils/theme'
/**
 * Prose/Th
 * Show th
 *
 * @see src/runtime/theme/table-wrapper.ts
 */

export default defineTheme({
  slots: {
    base: ''
  },
  variants: {
    align: {
      left: { base: 'text-start' },
      center: { base: 'text-center' },
      right: { base: 'text-end' }
    }
  },
  defaultVariants: {
    align: 'left'
  }
})
