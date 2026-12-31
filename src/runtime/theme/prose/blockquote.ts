import { defineTheme } from '../../utils/theme'
/**
 * Prose/Blockquote
 * Show Blockquote
 */

export default defineTheme({
  slots: {
    base: 'mb-2 last:mb-0 border-s-4 border-(--ui-color-accent-soft-element-blue) ps-4 text-label italic'
  }
})
