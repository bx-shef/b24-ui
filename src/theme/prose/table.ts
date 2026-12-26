/**
 * Prose/Table
 * Show table
 *
 * @see src/theme/content/table-wrapper.ts
 */

export default {
  slots: {
    root: [
      'my-4',
      'overflow-x-auto',
      'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--ui-color-design-outline-focused-stroke)'
    ].join(' '),
    base: ''
  }
}
