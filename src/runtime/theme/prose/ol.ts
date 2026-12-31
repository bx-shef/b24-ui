import { defineTheme } from '../../utils/theme'
/**
 * Prose/Ol
 * Show ol
 */

export default defineTheme({
  slots: {
    base: [
      'list-decimal',
      'ps-2 mb-2 last:mb-0 ms-3',
      'marker:text-label',
      'text-label'
    ].join(' ')
  }
})
