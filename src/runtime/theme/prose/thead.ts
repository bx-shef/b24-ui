import { defineTheme } from '../../utils/theme'
/**
 * Prose/Thead
 * Show thead
 */

export default defineTheme({
  slots: {
    base: [
      'bg-(--ui-color-design-tinted-na-bg)',
      'text-(--ui-color-design-tinted-na-content)'
    ].join(' ')
  }
})
