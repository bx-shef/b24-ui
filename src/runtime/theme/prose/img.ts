import { defineTheme } from '../../utils/theme'
/**
 * Prose/Img
 * Show img
 * ---
 * @see src/runtime/theme/modal.ts
 */

export default defineTheme({
  slots: {
    base: 'rounded-md',
    overlay: 'fixed inset-0 bg-[#003366]/20 motion-safe:backdrop-blur-sm',
    content: 'fixed inset-0 flex items-center justify-center cursor-zoom-out focus:outline-none p-4 sm:p-8',
    zoomedImage: 'w-full h-auto max-w-[95vw] max-h-[95vh] object-contain rounded-md'
  },
  variants: {
    zoom: {
      true: { base: 'will-change-transform' }
    },
    open: {
      true: { base: '' }
    },
    width: {
      false: { base: 'w-full' }
    }
  },
  compoundVariants: [{
    zoom: true,
    open: false,
    class: { base: 'cursor-zoom-in' }
  }]
})
