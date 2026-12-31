import { defineTheme } from '../../utils/theme'
/**
 * Prose/Ul
 * Show <ul>
 */

export default defineTheme({
  slots: {
    base: [
      'list-disc',
      'ps-2 mb-2 last:mb-0 ms-3',
      'marker:text-label',
      'text-label'
    ].join(' ')
  }
})
