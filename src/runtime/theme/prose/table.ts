import { defineTheme } from '../../utils/theme'
/**
 * Prose/Table
 * Show table
 *
 * @see src/runtime/theme/content/table-wrapper.ts
 */

export default defineTheme({
  slots: {
    root: [
      'my-4 first:mt-0 last:mb-0',
      'overflow-x-auto',
      'focus-visible:outline-[length:var(--b24ui-focus-width,2px)] focus-visible:-outline-offset-[var(--b24ui-focus-width,2px)] focus-visible:outline-(--ui-color-design-outline-focused-stroke)'
    ].join(' '),
    base: ''
  }
})
