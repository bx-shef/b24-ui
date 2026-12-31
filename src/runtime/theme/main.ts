import { defineTheme } from '../utils/theme'
/**
 * Main
 * A main content element that expands to fill the full viewport height.
 * ---
 */
export default defineTheme({
  slots: { root: 'min-h-[calc(100vh-var(--b24ui-header-height))]' }
})
