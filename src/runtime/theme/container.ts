import { defineTheme } from '../utils/theme'
/**
 * Container
 * A container lets you center and constrain the width of your content.
 * ---
 */

export default defineTheme({
  slots: { root: 'w-full max-w-(--b24ui-container-width) mx-auto px-[var(--b24ui-gutter,calc(var(--spacing)*4))] sm:px-[var(--b24ui-gutter,calc(var(--spacing)*6))] lg:px-[var(--b24ui-gutter,calc(var(--spacing)*8))]' }
})
