import { defineTheme } from '../../utils/theme'
/**
 * Prose/Hr
 * Show hr
 */

export default defineTheme({
  slots: {
    base: [
      'my-4',
      'border-t border-(--ui-color-divider-default)'
    ].join(' ')
  }
})
