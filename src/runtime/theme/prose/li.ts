import { defineTheme } from '../../utils/theme'
/**
 * Prose/Li
 * Show li
 */

export default defineTheme({
  slots: {
    base: [
      'my-1.5 first:mt-0 last:mb-0 ps-1.5',
      'leading-relaxed',
      '[&>ul]:my-0 [&>ol]:my-0',
      'text-label'
    ].join(' ')
  }
})
