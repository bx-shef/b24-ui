import { defineTheme } from '../utils/theme'
/**
 * Navbar
 * ---
 */

export default defineTheme({
  slots: {
    root: [
      'h-full flex-1',
      'flex items-center gap-4'
    ].join(' ')
  }
})
