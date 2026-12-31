/**
 * Prose/Th
 * Show th
 *
 * @see src/theme/table-wrapper.ts
 */

export default {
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
}
